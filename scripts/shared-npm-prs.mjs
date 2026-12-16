import { execFileSync } from 'node:child_process'
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { pin, prepare, validateCatalog } from './shared-npm.mjs'

const projects = ['trovara', 'trovara-shop', 'trovara-os']
const sha = /^[a-f0-9]{40}$/
const rootFiles = ['package.json', 'package-lock.json', pin]
const files = repo => repo === 'trovara-os' ? [...rootFiles, 'api/package.json', 'app/package.json'] : rootFiles

// Do not forward API response bodies, npm diagnostics or private paths to a public job log.
export function api(repo, endpoint, payload) {
  const args = ['api', 'repos/Trovaraa/' + repo + '/' + endpoint]
  if (payload) args.push('--method', 'POST', '--input', '-')
  try {
    return JSON.parse(execFileSync('gh', args, {
      encoding: 'utf8', stdio: 'pipe', maxBuffer: 8 * 1024 * 1024,
      input: payload ? JSON.stringify(payload) : undefined,
    }))
  } catch {
    throw new Error('GitHub API request failed for ' + endpoint.split('/')[0])
  }
}

function report(line) {
  console.log(line)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '- ' + line + '\n')
}

function snapshot(repo, request, root) {
  const base = request(repo, 'git/ref/heads/main').object.sha
  const baseTree = request(repo, 'git/commits/' + base).tree.sha
  const tree = request(repo, 'git/trees/' + baseTree + '?recursive=1')
  if (tree.truncated) throw new Error('Incomplete file listing')
  for (const path of files(repo)) {
    const blob = tree.tree.find(entry => entry.path === path && entry.mode === '100644' && entry.type === 'blob')
    if (!blob) throw new Error('Missing regular input file')
    const data = request(repo, 'git/blobs/' + blob.sha)
    if (data.encoding !== 'base64') throw new Error('Unexpected encoding')
    const dest = join(root, path)
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, Buffer.from(data.content, 'base64'))
  }
  return { base, baseTree }
}

export function propose(repo, revision, versions, request = api) {
  if (!projects.includes(repo) || !sha.test(revision)) throw new Error('Unexpected sync target')
  const root = mkdtempSync(join(tmpdir(), 'shared-project-'))
  try {
    const { base, baseTree } = snapshot(repo, request, root)
    const { updates } = prepare(root, true, revision, versions, () => {})
    const tree = Array.from(updates, ([file, content]) => {
      const path = relative(root, file)
      if (!files(repo).includes(path)) throw new Error('Unexpected file in sync plan')
      return { path, content, mode: '100644', type: 'blob' }
    })
    if (!tree.length) return { repo, status: 'already current' }
    const branch = 'automation/shared-npm-' + revision
    const pulls = request(repo, 'pulls?state=all&head=Trovaraa:' + branch + '&base=main')
    if (pulls.length) {
      if (pulls.some(pr => pr.state === 'open')) return { repo, status: 'PR already open' }
      throw new Error('Existing PR closed with outstanding changes')
    }
    const ref = 'refs/heads/' + branch
    const existing = request(repo, 'git/matching-refs/heads/' + branch).find(item => item.ref === ref)
    return { repo, branch, ref, existing, base, baseTree, tree }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

// A ref is created once. Never force-push, update a human branch or reopen a declined PR.
function publish(plan, revision, request) {
  const { repo, base, baseTree, branch, ref, existing, tree } = plan
  if (request(repo, 'git/ref/heads/main').object.sha !== base) throw new Error('Main moved during preparation')
  const next = request(repo, 'git/trees', { base_tree: baseTree, tree }).sha
  const title = 'Sync shared npm versions at ' + revision.slice(0, 12)
  if (existing) {
    // Resume only if the previous attempt stopped between creating the branch and its PR.
    const tip = request(repo, 'git/commits/' + existing.object.sha)
    if (tip.tree.sha !== next || tip.parents.length !== 1 || tip.parents[0].sha !== base || tip.message !== title) {
      throw new Error('Branch collision')
    }
  } else {
    const commit = request(repo, 'git/commits', { message: title, tree: next, parents: [base] })
    request(repo, 'git/refs', { ref, sha: commit.sha })
  }
  const body = [
    'Applies the [approved shared catalog](https://github.com/Trovaraa/trovara/blob/' + revision + '/shared-npm.json).',
    'Review the dependency and lockfile changes and wait for this repository’s checks before merging.',
    'A revision-only change means this project already uses the requested versions.',
  ].join('\n\n')
  request(repo, 'pulls', { base: 'main', head: branch, title, body })
}

export function coordinate(revision, versions, write, request = api, log = report) {
  validateCatalog({}, versions)
  const plans = projects.map(repo => {
    try {
      return propose(repo, revision, versions, request)
    } catch (error) {
      if (repo === 'trovara-os') throw new Error('Private project preflight failed. Check access, catalog pin, existing PRs and lock resolution privately.')
      throw error
    }
  })
  for (const plan of plans) {
    const label = plan.repo === 'trovara-os' ? 'Private project' : plan.repo
    if (plan.status || !write) {
      log(label + ' — ' + (plan.status || 'would open a PR'))
      continue
    }
    try {
      publish(plan, revision, request)
      log(label + ' — opened a PR')
    } catch {
      throw new Error(label + ' publication failed. Check branch state and app access, then rerun the workflow.')
    }
  }
}

function main() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  const revision = git('log', '-1', '--format=%H', 'HEAD', '--', 'shared-npm.json')
  const versions = JSON.parse(readFileSync('shared-npm.json', 'utf8'))
  const write = process.env.PUBLISH === 'true'
  if (write && (process.env.GITHUB_REPOSITORY !== 'Trovaraa/trovara' || process.env.GITHUB_REF !== 'refs/heads/main' ||
    !['push', 'workflow_dispatch'].includes(process.env.GITHUB_EVENT_NAME) || process.env.GITHUB_SHA !== git('rev-parse', 'HEAD'))) {
    throw new Error('Publication is limited to the main workflow')
  }
  if (api('trovara', 'contents/shared-npm.json?ref=main').sha !== git('rev-parse', 'HEAD:shared-npm.json')) {
    throw new Error('A newer catalog is available. Run again from main.')
  }
  const previous = git('log', '-2', '--format=%H', 'HEAD', '--', 'shared-npm.json').split('\n')[1]
  if (previous) validateCatalog(JSON.parse(git('show', previous + ':shared-npm.json')), versions)
  coordinate(revision, versions, write)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main()

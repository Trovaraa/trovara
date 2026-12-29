import { execFileSync } from 'node:child_process'
import { randomBytes, createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { actionsUser, api, app, identity, projects, receipt } from './dependency-guard.mjs'
import { allowed, approved, candidate, compatible, inspect, ready, signed } from './dependency-policy.mjs'

const marketing = 'trovara'
const catalog = 'shared-npm.json'
const pin = '.github/shared-npm.sha'
const ref = 'git/ref/heads/main'
const catalogPrefix = 'automation/shared-npm-catalog-'
const revisionPattern = /^[a-f0-9]{40}$/
const list = async (repo, path, request) => {
  const values = await request(repo, path + (path.includes('?') ? '&' : '?') + 'per_page=100')
  if (values.length >= 100) throw new Error('Review large result set manually')
  return values
}

function decode(file) {
  if (file.type !== 'file' || file.encoding !== 'base64') throw new Error('Invalid input')
  return Buffer.from(file.content, 'base64').toString('utf8')
}

async function analyze(repo, pr, kind, versions, revision, base, request) {
  const commit = await request(repo, 'commits/' + pr.head.sha)
  if (!signed(pr, commit) || !allowed(repo, kind, commit.files)) return
  if (commit.parents[0].sha !== base || pr.base.sha !== base) return { stale: true }
  if (kind === 'sync' && pr.head.ref !== 'automation/shared-npm-' + revision) return
  const tree = await request(repo, 'git/trees/' + commit.commit.tree.sha + '?recursive=1')
  if (tree.truncated) throw new Error('Incomplete file list')
  const before = {}
  const after = {}
  for (const { filename, sha } of commit.files) {
    if (!tree.tree.some(f => f.path === filename && f.sha === sha && f.type === 'blob' && f.mode === '100644')) return
    for (const [result, hash] of [[before, pr.base.sha], [after, pr.head.sha]]) {
      const file = decode(await request(repo, 'contents/' + filename + '?ref=' + hash))
      result[filename] = filename === pin ? file : JSON.parse(file)
    }
  }
  return inspect(kind, before, after, versions, revision)
}

export async function publishCatalog(base, versions, request) {
  const content = JSON.stringify(versions, null, 2) + '\n'
  const branch = catalogPrefix + createHash('sha256').update(content).digest('hex').slice(0, 40)
  const existing = await list(marketing, 'pulls?state=all&head=Trovaraa:' + branch, request)
  if (existing.length) return console.log('Catalog already proposed. Closed proposals require review.')
  const previous = await request(marketing, 'git/commits/' + base)
  const tree = await request(marketing, 'git/trees', { base_tree: previous.tree.sha,
    tree: [{ path: catalog, content, mode: '100644', type: 'blob' }] })
  const title = 'Coordinate compatible shared npm updates'
  const commit = await request(marketing, 'git/commits', { message: title, tree: tree.sha, parents: [base] })
  if ((await request(marketing, ref)).object.sha !== base) throw new Error('Marketing main moved')
  await request(marketing, 'git/refs', { ref: 'refs/heads/' + branch, sha: commit.sha })
  await request(marketing, 'pulls', { base: 'main', head: branch, title,
    body: 'Proposed from verified Dependabot updates to packages already in the public catalog. After this passes, the shared npm workflow opens application PRs. Add the hold label to stop automation.' })
}

export async function mergeBatch(batch, request = api, sleep = wait) {
  // A fresh challenge per repo. No stale green comment can authorize another merge.
  const checks = batch.map(({ repo, pr, kind }) => ({ repo, kind, data: {
    number: pr.number, head: pr.head.sha, base: pr.base.sha, nonce: randomBytes(16).toString('hex'),
  } }))
  for (const { repo, data, kind } of checks) {
    const pr = await request(repo, 'pulls/' + data.number)
    if (!ready(repo, pr, data, kind, [])) {
      console.log('Waiting for merge readiness.')
      return 'waiting'
    }
  }
  for (const { repo, data } of checks) {
    await request(repo, 'dispatches', { event_type: 'trovara-dependency-check', client_payload: data })
  }
  const pending = new Set(checks)
  for (let attempt = 0; attempt < 30 && pending.size; attempt++) {
    await sleep(6000)
    for (const check of pending) {
      const { repo, data } = check
      const comments = await list(repo, 'issues/' + data.number + '/comments', request)
      if (approved(comments, data)) pending.delete(check)
      if (comments.some(c => actionsUser(c.user) && c.body?.startsWith(receipt(data, 'hold')))) {
        console.log('Waiting for successful PR and production checks.')
        return 'waiting'
      }
    }
  }
  if (pending.size) throw new Error('Verifier did not answer in time')
  // Recheck the whole group before the first merge. GitHub enforces the head SHA on each PUT.
  async function current({ repo, kind, data }) {
    const path = 'pulls/' + data.number
    const reviews = await list(repo, path + '/reviews', request)
    const pr = await request(repo, path)
    return ready(repo, pr, data, kind, reviews) && (await request(repo, ref)).object.sha === data.base
  }
  for (const check of checks) if (!await current(check)) return console.log('PR changed or blocked. Waiting.')
  for (const check of checks) {
    const { repo, data } = check
    if (!await current(check)) throw new Error('Release changed during batch')
    const result = await request(repo, 'pulls/' + data.number + '/merge', { sha: data.head, merge_method: 'merge' }, 'PUT')
    if (!result.merged) throw new Error('GitHub declined merge')
    console.log('Verified PR merged. The normal push workflow handles deployment.')
  }
}

export async function coordinate({ versions, revision, main, mode }, request = api, merge = mergeBatch) {
  if (!revisionPattern.test(revision) || !revisionPattern.test(main)) throw new Error('Invalid revision')
  const write = mode === 'apply'
  const state = []
  for (const repo of projects) {
    const base = (await request(repo, ref)).object.sha
    if (repo === marketing && base !== main) return console.log('Marketing advanced. Waiting for the next run.')
    const applied = decode(await request(repo, 'contents/' + pin + '?ref=' + base)).trim()
    const pulls = await list(repo, 'pulls?state=open&base=main', request)
    state.push({ repo, base, applied, pulls })
    if (mode === 'probe') await request(repo, 'dispatches', {
      event_type: 'trovara-dependency-check', client_payload: { probe: true },
    })
  }
  console.log('Verified access to all three default branches, version pins and PR lists.')
  if (mode === 'probe') return
  const pending = state.filter(s => s.applied !== revision)
  const syncs = []
  const npm = []
  const next = { ...versions }
  let proposal
  for (const { repo, pulls, base, applied } of state) {
    for (const pr of pulls) {
      const kind = candidate(repo, pr)
      if (!kind) continue
      if (pending.length && (kind !== 'sync' || applied === revision)) continue
      if (!pending.length && kind === 'sync') continue
      const result = await analyze(repo, pr, kind, versions, revision, base, request)
      if (!result) {
        console.log('A dependency change requires manual review.')
        continue
      }
      if (result.stale) {
        if (kind !== 'npm') throw new Error('Stale shared PR. Review the current batch.')
        // Dependabot rejects commands posted by installation accounts. Never
        // rewrite its branch or reuse checks against the previous base.
        console.log('::warning::Stale npm PR held for a Dependabot refresh. Check the next version update run.')
        continue
      }
      const item = { repo, pr, kind }
      if (kind === 'sync') syncs.push(item)
      if (kind === 'catalog') proposal = { item, versions: result.next }
      if (kind === 'npm') {
        for (const [name, spec] of Object.entries(result.shared)) {
          if (compatible(next[name], spec)) next[name] = spec
        }
        if (!Object.keys(result.shared).length && !npm.some(p => p.repo === repo)) npm.push(item)
      }
    }
  }
  let batch
  if (pending.length) {
    if (syncs.length !== pending.length || !pending.every(s => syncs.some(c => c.repo === s.repo))) {
      return console.log('Waiting for the complete current set of shared PRs.')
    }
    batch = syncs
  } else if (state[0].pulls.some(p => p.head.ref.startsWith(catalogPrefix) && p.user.login === app)) {
    if (!proposal || JSON.stringify(proposal.versions) !== JSON.stringify(next)) {
      return console.log('Catalog proposal changed or on hold. Review before continuing.')
    }
    batch = [proposal.item]
  } else if (JSON.stringify(versions) !== JSON.stringify(next)) {
    // Let independent PRs finish their checks before a catalog merge changes
    // their base. A stalled PR must not block shared updates indefinitely.
    const fresh = npm.filter(({ pr }) => Date.now() - Date.parse(pr.created_at) < 10 * 60_000)
    if (fresh.length) {
      console.log('Checking fresh independent updates before proposing shared changes.')
      for (const item of fresh) if (write) await merge([item], request)
      return 'waiting'
    }
    console.log('Shared changes need a catalog PR first.')
    if (write) await publishCatalog(main, next, request)
    return
  } else {
    batch = npm
  }
  if (!batch.length) return console.log('No eligible PRs.')
  if (!write) return console.log('Preview complete. No writes.')
  // Only a shared batch depends on other repos passing together.
  if (pending.length) return merge(batch, request)
  let outcome
  for (const item of batch) {
    if (await merge([item], request) === 'waiting') outcome = 'waiting'
  }
  return outcome
}

// Marketing checks can finish several minutes before OS CI. Always rediscover
// the PRs and their bases before requesting new, single-use verification.
export async function scan(event, check, sleep = wait) {
  const retries = ['workflow_run', 'repository_dispatch'].includes(event) ? 2 : 0
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt) await sleep(120_000)
    if (await check() !== 'waiting') break
  }
}

export function validTrigger(name, event) {
  if (name !== 'repository_dispatch') return ['schedule', 'workflow_run', 'workflow_dispatch'].includes(name)
  return event?.action === 'trovara-dependency-ready' && identity(event.sender) && event.sender.login === app
}

async function run() {
  const env = process.env
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  const event = env.GITHUB_EVENT_NAME === 'repository_dispatch' ? JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')) : null
  if (env.GITHUB_REPOSITORY !== 'Trovaraa/trovara' || env.GITHUB_REF !== 'refs/heads/main' ||
    !validTrigger(env.GITHUB_EVENT_NAME, event) || env.GITHUB_SHA !== git('rev-parse', 'HEAD')) {
    throw new Error('Expected main in the coordinating repository')
  }
  const mode = env.MODE
  if (!['apply', 'preview', 'probe'].includes(mode)) throw new Error('Invalid mode')
  if (mode === 'apply' && env.ENABLED !== 'true') throw new Error('Automatic merge is paused')
  const revision = git('log', '-1', '--format=%H', 'HEAD', '--', catalog)
  const versions = JSON.parse(readFileSync(catalog, 'utf8'))
  await scan(env.GITHUB_EVENT_NAME, () => coordinate({ main: env.GITHUB_SHA, versions, revision, mode }))
}

// Never print repository data from exceptions in a public log.
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    await run()
  } catch (error) {
    const safe = /^(GitHub (GET|POST|PATCH|PUT) [a-z-]+ failed \(\d+\)|Verifier did not answer in time|Stale shared PR\. Review the current batch\.|GitHub declined merge|Release changed during batch|Automatic merge is paused)$/
    console.error(safe.test(error.message) ? error.message : 'Dependency automation stopped. Check App access and PR state privately.')
    process.exitCode = 1
  }
}

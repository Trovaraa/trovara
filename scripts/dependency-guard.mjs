// Runs only from the trusted default branch. No PR checkout, artifacts or install.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const app = 'trovaraa-shared-npm[bot]'
export const bot = 'dependabot[bot]'
export const projects = ['trovara', 'trovara-shop', 'trovara-os']
export const marker = '<!-- trovara-dependency-checks:1 '
const owner = 'adefemi171'
const hex = /^[a-f0-9]{40}$/
const baseUrl = 'https://github.com/Trovaraa/'

export function identity(user) {
  return user?.type === 'Bot' && ((user.login === app && user.id === 369691740) ||
    (user.login === bot && user.id === 49699333))
}

export async function api(repo, path, body, method = body ? 'POST' : 'GET') {
  if (!projects.includes(repo)) throw new Error('Unrecognized project')
  const response = await fetch('https://api.github.com/repos/Trovaraa/' + repo + '/' + path, {
    method, redirect: 'error', signal: AbortSignal.timeout(25000),
    headers: { authorization: 'Bearer ' + process.env.GH_TOKEN, accept: 'application/vnd.github+json',
      'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  // No response bodies or private paths in public logs.
  if (!response.ok) throw new Error('GitHub ' + method + ' ' + path.split('/')[0] + ' failed (' + response.status + ')')
  if (response.status !== 204) return response.json()
}

function jobs(repo, event) {
  const marketing = repo === 'trovara'
  const required = {
    'security.yml': ['Secret scan (gitleaks)', 'Vulnerability scan (OSV)', 'ESLint'],
  }
  if (repo !== 'trovara-os') required['security.yml'].push('CodeQL')
  if (marketing) required['deploy-to-netlify.yml'] = ['deploy']
  else required['ci.yml'] = repo === 'trovara-os' ? ['test', 'migration-upgrade'] : ['test']
  if (event === 'pull_request') {
    required['shared-npm.yml'] = [marketing ? 'compare' : 'check / compare']
    if (marketing) required['lighthouse.yml'] = ['lighthouse']
  } else if (!marketing) required['production.yml'] = ['Publish production']
  return required
}

export function green(repo, sha, event, runs, checks, status) {
  if (runs.total_count !== runs.workflow_runs.length || checks.total_count !== checks.check_runs.length) return false
  if (status.total_count && status.state !== 'success') return false
  const pr = event === 'pull_request'
  const matching = runs.workflow_runs.filter(r => r.head_sha === sha && r.event === event && (pr || r.head_branch === 'main'))
  for (const [file, names] of Object.entries(jobs(repo, event))) {
    const run = matching.filter(r => r.path === '.github/workflows/' + file).sort((a, b) => b.id - a.id)[0]
    if (run?.status !== 'completed' || run.conclusion !== 'success') return false
    const prefix = baseUrl + repo + '/actions/runs/' + run.id + '/job/'
    if (!names.every(name => checks.check_runs.some(c => c.name === name && c.app.slug === 'github-actions' &&
      c.details_url?.startsWith(prefix) && c.status === 'completed' && c.conclusion === 'success'))) return false
  }
  // The verifier runs on main too. Only evaluate the push suite on the base.
  if (!pr) return true
  return checks.check_runs.every(c => c.status === 'completed' && (c.conclusion === 'success' ||
    (repo === 'trovara' && c.app.slug === 'netlify' && c.name === 'Pages changed - trovara' && c.conclusion === 'neutral')))
}

async function suite(repo, sha, event, request) {
  const [runs, checks, status] = await Promise.all([
    request(repo, 'actions/runs?event=' + event + '&head_sha=' + sha + '&per_page=100'),
    request(repo, 'commits/' + sha + '/check-runs?filter=latest&per_page=100'),
    request(repo, 'commits/' + sha + '/status?per_page=100'),
  ])
  return green(repo, sha, event, runs, checks, status)
}

export function receipt({ nonce, number, base, head }, decision) {
  return marker + [nonce, number, base, head, decision].join(' ') + ' -->'
}

export function actionsUser(user) {
  return user?.id === 41898282 && user.login === 'github-actions[bot]' && user.type === 'Bot'
}

async function report(repo, data, decision, request) {
  const path = 'issues/' + data.number + '/comments'
  const comments = await request(repo, path + '?per_page=100')
  if (comments.length >= 100) throw new Error('Review this discussion manually')
  const previous = comments.find(c => actionsUser(c.user) && c.body?.startsWith(marker))
  const message = decision === 'pass' ? 'Dependency and production checks passed.' :
    'Automatic merge is on hold. Check this pull request and the current production run.'
  const body = receipt(data, decision) + '\n' + message + ' [Verification run](' +
    baseUrl + repo + '/actions/runs/' + process.env.GITHUB_RUN_ID + ').'
  if (previous) await request(repo, 'issues/comments/' + previous.id, { body }, 'PATCH')
  else await request(repo, path, { body })
}

export async function verify(repo, event, request = api) {
  const { sender, client_payload: data } = event
  if (!identity(sender) || sender.login !== app || !/^[a-f0-9]{32}$/.test(data?.nonce) ||
    !hex.test(data.base) || !hex.test(data.head) || !Number.isSafeInteger(data.number) || data.number < 1) {
    throw new Error('Unexpected verification request')
  }
  const pr = await request(repo, 'pulls/' + data.number)
  if (pr.state !== 'open' || pr.draft || !identity(pr.user) || pr.head.repo?.full_name !== 'Trovaraa/' + repo ||
    pr.base.ref !== 'main' || pr.head.sha !== data.head || pr.base.sha !== data.base) return
  const pass = await suite(repo, data.head, 'pull_request', request) && await suite(repo, data.base, 'push', request)
  const current = (await request(repo, 'git/ref/heads/main')).object.sha
  await report(repo, data, pass && current === data.base ? 'pass' : 'hold', request)
}

export async function notify(repo, run, request = api) {
  if (!['failure', 'timed_out', 'action_required', 'startup_failure', 'stale', 'cancelled'].includes(run.conclusion)) return
  // A newer completion event can replace a pending scan in the concurrency group.
  if (run.name === 'Dependency automation' && run.conclusion === 'cancelled' &&
    ['workflow_run', 'repository_dispatch'].includes(run.event)) return
  const automatic = run.event === 'workflow_run' && ['Dependency automation', 'Dependency scan request'].includes(run.name)
  const main = run.head_branch === 'main' &&
    (automatic || ['push', 'schedule', 'workflow_dispatch', 'repository_dispatch'].includes(run.event))
  const pull = run.event === 'pull_request' && run.head_repository?.full_name === 'Trovaraa/' + repo &&
    /^(dependabot\/|automation\/shared-npm-)/.test(run.head_branch)
  if (!main && !pull) return
  if (main && run.conclusion === 'cancelled' && (await request(repo, 'git/ref/heads/main')).object.sha !== run.head_sha) return
  // Ignore superseded PR runs. Never interpolate a PR title, branch, log or payload into an issue.
  if (pull) {
    const open = await request(repo, 'pulls?state=open&base=main&per_page=100')
    if (!open.some(p => identity(p.user) && p.head.sha === run.head_sha)) return
  }
  const key = '<!-- dependency-alert:' + run.workflow_id + ':' + run.head_sha + ' -->'
  const issues = await request(repo, 'issues?state=all&creator=github-actions%5Bbot%5D&per_page=100')
  if (issues.some(i => actionsUser(i.user) && i.body?.startsWith(key))) return
  const url = baseUrl + repo + '/actions/runs/' + run.id
  const label = pull ? 'Dependency PR checks' : 'Production or dependency automation'
  await request(repo, 'issues', { title: label + ' failed on ' + run.head_sha.slice(0, 10), assignees: [owner],
    body: key + '\n@' + owner + ' The [GitHub Actions run](' + url + ') ended with ' + run.conclusion +
      '. Review the failed job and retry after correcting it. Verify the live release before closing this issue.' })
}

export async function main() {
  const repo = process.env.GITHUB_REPOSITORY?.split('/')[1]
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
  if (!projects.includes(repo) || process.env.GITHUB_REPOSITORY !== 'Trovaraa/' + repo ||
    process.env.GITHUB_REF !== 'refs/heads/main') throw new Error('Run from main only')
  switch (process.env.GITHUB_EVENT_NAME) {
    case 'workflow_run': return notify(repo, event.workflow_run)
    case 'repository_dispatch':
      if (!event.client_payload?.probe) return verify(repo, event)
      if (!identity(event.sender) || event.sender.login !== app) throw new Error('Untrusted probe')
      return probe(repo)
    case 'workflow_dispatch': {
      return probe(repo)
    }
    default: throw new Error('Unexpected event')
  }
}

async function probe(repo) {
  const current = (await api(repo, 'git/ref/heads/main')).object.sha
  if (!await suite(repo, current, 'push', api)) throw new Error('Current production checks are incomplete')
  await api(repo, 'assignees/' + owner)
  console.log('Production workflow, required jobs and alert assignee verified.')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main()

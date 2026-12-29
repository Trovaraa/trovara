import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { app, bot, green, notify, verify } from '../scripts/dependency-guard.mjs'

const sender = { type: 'Bot', login: app, id: 369691740 }
const user = { type: 'Bot', login: bot, id: 49699333 }
const data = { base: 'a'.repeat(40), head: 'b'.repeat(40), nonce: '0'.repeat(32), number: 42 }
const event = { sender, client_payload: data }

test('PR receipt permissions are isolated from the alert listener', () => {
  const workflow = name => readFileSync(new URL('../.github/workflows/' + name + '.yml', import.meta.url), 'utf8')
  const verify = workflow('dependency-receipt')
  assert.match(verify, /repository_dispatch:\s+types: \[trovara-dependency-check\]/)
  assert.match(verify, /pull-requests: write/)
  assert.match(verify, /github\.event\.sender\.id == 369691740/)
  assert.match(verify, /github\.ref == 'refs\/heads\/main'/)
  assert.doesNotMatch(verify, /workflow_run:|pull_request:|pull_request_target:|issues: write|contents: write|secrets\./)
  const alerts = workflow('dependency-events')
  assert.match(alerts, /issues: write/)
  assert.match(alerts, /pull-requests: read/)
  assert.doesNotMatch(alerts, /repository_dispatch:|pull-requests: write/)
})
const repo = 'trovara-os'
const pull = { state: 'open', user, base: { ref: 'main', sha: data.base },
  head: { repo: { full_name: 'Trovaraa/' + repo }, sha: data.head } }

function fixture(pr, project = repo) {
  const sha = pr ? data.head : data.base
  const workflows = {
    'security.yml': ['Secret scan (gitleaks)', 'Vulnerability scan (OSV)', 'ESLint'],
  }
  if (project !== repo) workflows['security.yml'].push('CodeQL')
  if (project === 'trovara') {
    workflows['deploy-to-netlify.yml'] = ['deploy']
    if (pr) workflows['lighthouse.yml'] = ['lighthouse']
  } else {
    workflows['ci.yml'] = project === repo ? ['test', 'migration-upgrade'] : ['test']
    if (!pr) workflows['production.yml'] = ['Publish production']
  }
  if (pr) workflows['shared-npm.yml'] = [project === 'trovara' ? 'compare' : 'check / compare']
  const checks = []
  const runs = Object.entries(workflows).map(([file, names], id) => {
    for (const name of names) checks.push({ app: { slug: 'github-actions' }, name,
      details_url: 'https://github.com/Trovaraa/' + project + '/actions/runs/' + id + '/job/1',
      status: 'completed', conclusion: 'success' })
    return { id, event: pr ? 'pull_request' : 'push', head_sha: sha, head_branch: pr ? 'x' : 'main',
      path: '.github/workflows/' + file, status: 'completed', conclusion: 'success' }
  })
  return [{ total_count: runs.length, workflow_runs: runs }, { total_count: checks.length, check_runs: checks },
    { total_count: 0, state: 'pending' }]
}

test('all three projects require the actual PR and production jobs from the correct Actions run', () => {
  for (const project of [repo, 'trovara', 'trovara-shop']) {
    for (const pr of [true, false]) {
      const suite = fixture(pr, project)
      const ok = () => green(project, pr ? data.head : data.base, pr ? 'pull_request' : 'push', ...suite)
      assert.ok(ok())
      for (const job of suite[1].check_runs) {
        job.conclusion = 'skipped'
        assert.ok(!ok())
        job.conclusion = 'success'
      }
      suite[1].check_runs[0].details_url = 'https://example.org'
      assert.ok(!ok())
    }
  }
})

test('incomplete lists, red statuses, missing checks and failed reruns block the merge', () => {
  for (const change of [
    ([runs]) => runs.total_count++,
    ([, checks]) => checks.total_count++,
    ([runs]) => runs.workflow_runs[0].conclusion = 'failure',
    ([, checks]) => checks.check_runs[1].status = 'in_progress',
    ([,, status]) => Object.assign(status, { total_count: 1, state: 'failure' }),
  ]) {
    const suite = fixture(true)
    change(suite)
    assert.equal(green(repo, data.head, 'pull_request', ...suite), false)
  }
})

test('receiver binds its report to a unique request, both revisions and the installed app', async () => {
  const writes = []
  let current = data.base
  const mock = async (_, path, body) => {
    const suite = fixture(path.includes(data.head))
    if (body) return writes.push(body.body)
    if (path === 'pulls/42') return pull
    if (path.startsWith('actions/')) return suite[0]
    if (path.includes('/status')) return suite[2]
    if (path.includes('/check-runs')) return suite[1]
    if (path.startsWith('git/ref/')) return { object: { sha: current } }
    if (path.startsWith('issues/')) return []
    throw new Error(path)
  }
  await assert.rejects(verify(repo, { ...event, sender: user }, mock))
  await verify(repo, event, mock)
  current = data.head
  await verify(repo, event, mock)
  assert.ok(writes[0].includes(data.nonce + ' 42 ' + data.base + ' ' + data.head + ' pass -->'))
  assert.ok(writes[1].includes(' hold -->'))
})

test('alerts go to the owner once, contain a run link, and ignore successful and unrelated runs', async () => {
  const issues = []
  const request = async (_, path, body) => {
    if (body) issues.push({ ...body, user: { login: 'github-actions[bot]', type: 'Bot', id: 41898282 } })
    return issues
  }
  const run = { workflow_id: 1, id: 42, event: 'push', head_branch: 'main', head_sha: data.base, conclusion: 'failure' }
  await notify(repo, { ...run, conclusion: 'success' }, request)
  await notify(repo, { ...run, head_branch: 'feature' }, request)
  assert.equal(issues.length, 0)
  await notify(repo, run, request)
  await notify(repo, run, request)
  assert.equal(issues.length, 1)
  assert.deepEqual(issues[0].assignees, ['adefemi171'])
  assert.match(issues[0].body, /trovara-os\/actions\/runs\/42/)
})

test('alerts include failed automatic scans and ignore replaced pending scans', async () => {
  const writes = []
  const request = async (_, path, body) => {
    if (body) writes.push(body)
    return []
  }
  const run = { workflow_id: 1, id: 42, event: 'workflow_run', head_branch: 'main', head_sha: data.base,
    conclusion: 'failure', name: 'Dependency automation' }
  await notify('trovara', { ...run, conclusion: 'cancelled' }, request)
  await notify('trovara', { ...run, name: 'Other workflow' }, request)
  assert.equal(writes.length, 0)
  await notify('trovara', run, request)
  assert.equal(writes.length, 1)
})

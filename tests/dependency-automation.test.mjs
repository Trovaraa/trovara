import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { app, bot, projects, receipt } from '../scripts/dependency-guard.mjs'
import { allowed, approved, candidate, compatible, inspect, ready, signed } from '../scripts/dependency-policy.mjs'
import { coordinate, mergeBatch, publishCatalog, scan } from '../scripts/dependency-automation.mjs'

const main = 'a'.repeat(40)
const head = 'b'.repeat(40)
const revision = 'c'.repeat(40)
const author = { id: 49699333, login: bot, type: 'Bot' }
const appUser = { id: 369691740, login: app, type: 'Bot' }
const actions = { id: 41898282, login: 'github-actions[bot]', type: 'Bot' }
const versions = { vue: '^3.5.0' }
const data = { head, base: main, nonce: '0'.repeat(32), number: 42 }
const file = filename => ({ filename, status: 'modified', sha: head })
const pr = (repo, user = author) => ({
  user, number: 42, state: 'open', draft: false, mergeable: true, mergeable_state: 'clean', labels: [],
  base: { sha: main, ref: 'main', repo: { full_name: 'Trovaraa/' + repo } },
  head: { sha: head, ref: user === author ? 'dependabot/npm_and_yarn/group' : 'automation/shared-npm-' + revision,
    repo: { full_name: 'Trovaraa/' + repo } },
})
const commit = { author, sha: head, parents: [{ sha: main }], committer: { login: 'web-flow' },
  commit: { verification: { verified: true }, message: 'update', tree: { sha: head } },
  files: [file('package.json'), file('package-lock.json')] }
const lock = 'package-lock.json'
const pin = '.github/shared-npm.sha'
const catalog = 'shared-npm.json'
function snapshot(version, name = 'vue') {
  const manifest = { scripts: { test: 'node --test' }, dependencies: { [name]: '^' + version } }
  return { 'package.json': manifest, [lock]: { lockfileVersion: 3, packages: {
    '': { dependencies: { ...manifest.dependencies } },
    ['node_modules/' + name]: { version, integrity: 'sha512-fixture', resolved: 'https://registry.npmjs.org/' + name },
  } } }
}

test('rejects spoofing, forks, human edits, changed PRs, holds, workflows and extra paths', () => {
  const valid = pr('trovara')
  assert.equal(candidate('trovara', valid), 'npm')
  assert.ok(signed(valid, commit))
  for (const change of [{ draft: true }, { labels: [{ name: 'hold' }] }, { user: { ...author, id: 1 } },
    { head: { ...valid.head, repo: { full_name: 'another/repo' } } },
    { head: { ...valid.head, ref: 'dependabot/github_actions/one' } }]) {
    assert.equal(candidate('trovara', { ...valid, ...change }), undefined)
  }
  for (const change of [{ author: appUser }, { parents: [] }, { commit: { verification: {} } },
    { commit: { ...commit.commit, message: 'version-update:semver-major' } }]) {
    assert.ok(!signed(valid, { ...commit, ...change }))
  }
  assert.ok(!ready('trovara', valid, { ...data, head: revision }, 'npm', []))
  assert.ok(!ready('trovara', valid, data, 'npm', [{ state: 'CHANGES_REQUESTED' }]))
  for (const path of ['.github/workflows/ci.yml', 'api/migrations/a.sql', 'Dockerfile', '.nvmrc', pin]) {
    assert.ok(!allowed('trovara-os', 'npm', [...commit.files, file(path)]))
  }
})

test('permits stable version-only changes and refuses unsafe manifest or lockfile modifications', () => {
  const before = snapshot('3.5.0')
  const after = snapshot('3.5.1')
  const check = next => inspect('npm', before, next, versions, revision)
  assert.deepEqual(check(after).shared, { vue: '^3.5.1' })
  for (const v of ['4.0.0', '3.5.5-rc.1', '3.4.0', '3.5.0']) assert.ok(!check(snapshot(v)))
  assert.ok(!compatible('1.0.0', '^1.1.0'))
  assert.ok(compatible('^1.0.0', '^1.1.0'))
  for (const change of [
    obj => obj['package.json'].scripts.test = 'bad',
    obj => obj[lock].packages['node_modules/vue'].resolved = 'https://example.org/a',
    obj => obj[lock].packages['node_modules/vue'].version = '4.0.0',
    obj => obj['package.json'].engines = { node: '10' },
    obj => obj[lock].packages[''].dependencies.vue = '3',
  ]) {
    const next = structuredClone(after)
    change(next)
    assert.ok(!check(next))
  }
  const lockOnly = structuredClone(after[lock])
  lockOnly.packages[''] = before[lock].packages['']
  assert.ok(inspect('npm', { [lock]: before[lock] }, { [lock]: lockOnly }, {}, revision))
  assert.ok(!inspect('sync', {}, { [pin]: main }, versions, revision))
  assert.ok(inspect('sync', {}, { [pin]: revision }, versions, revision))
  assert.ok(!inspect('catalog', { [catalog]: versions }, { [catalog]: { ...versions, extra: '5.0.0' } }, versions))
})

test('only an exact, fresh Actions reply can authorize the merge', () => {
  const response = { user: actions, body: receipt(data, 'pass') + '\nVerified' }
  assert.ok(approved([response], data))
  assert.ok(!approved([{ ...response, user: author }], data))
  for (const change of [{ head: main }, { nonce: 'old' }, { base: head }, { number: 12 }]) {
    assert.ok(!approved([response], { ...data, ...change }))
  }
})

async function simulate(fail, change, expectTimeout = false) {
  const receipts = new Map()
  const merged = []
  const batch = projects.map(repo => ({ repo, pr: pr(repo, appUser), kind: 'sync' }))
  const request = async (repo, path, body, method) => {
    if (path === 'dispatches') return receipts.set(repo, body.client_payload)
    if (path.startsWith('issues/')) {
      if (expectTimeout) return []
      return [{ user: actions, body: receipt(receipts.get(repo), repo === fail ? 'hold' : 'pass') + '\nVerified' }]
    }
    if (path.includes('/reviews')) return []
    if (path === 'pulls/42') return { ...pr(repo, appUser), draft: repo === change }
    if (path === 'git/ref/heads/main') return { object: { sha: main } }
    if (method === 'PUT' && path === 'pulls/42/merge') {
      assert.deepEqual(body, { sha: head, merge_method: 'merge' })
      merged.push(repo)
      return { merged: true }
    }
    throw new Error(path)
  }
  await mergeBatch(batch, request, async () => {})
  return merged
}

test('waits for the entire batch and checks all PRs again before any merge', async () => {
  assert.deepEqual(await simulate(), projects)
  assert.deepEqual(await simulate('trovara-os'), [])
  assert.deepEqual(await simulate(null, 'trovara-shop'), [])
  await assert.rejects(simulate(null, null, true), /did not answer/)
})

function mockApi(dependency, writes, pending = false) {
  return async (repo, path, body) => {
    if (body) {
      writes.push({ path, body })
      return { sha: head }
    }
    if (path === 'git/ref/heads/main') return { object: { sha: main } }
    if (path.startsWith('pulls?state=open')) return [pr(repo)]
    if (path.startsWith('pulls?state=all')) return []
    if (path.startsWith('commits/')) return commit
    if (path.startsWith('git/commits/')) return { tree: { sha: main } }
    if (path.startsWith('git/trees/')) return { tree: commit.files.map(f =>
      ({ path: f.filename, sha: head, mode: '100644', type: 'blob' })) }
    if (path.startsWith('contents/')) {
      const file = path.split('?')[0].slice(9)
      const content = file === pin ? (pending ? head : revision) :
        JSON.stringify(snapshot(path.endsWith(head) ? '3.5.1' : '3.5.0', dependency)[file])
      return { type: 'file', encoding: 'base64', content: Buffer.from(content).toString('base64') }
    }
    throw new Error(path)
  }
}

test('coordinator previews without writes, prioritizes shared upgrades, and never merges partial syncs', async () => {
  const writes = []
  const options = { versions, revision, main, mode: 'apply' }
  const batches = []
  const merge = batch => batches.push(batch)
  await coordinate({ ...options, mode: 'preview' }, mockApi('vue', writes), merge)
  assert.equal(writes.length, 0)
  await coordinate(options, mockApi('vue', writes), merge)
  assert.deepEqual(writes.map(r => r.path), ['git/trees', 'git/commits', 'git/refs', 'pulls'])
  assert.deepEqual(JSON.parse(writes[0].body.tree[0].content), { vue: '^3.5.1' })
  await coordinate(options, mockApi('other', writes, true), merge)
  assert.equal(batches.length, 0)
  await coordinate(options, mockApi('other', writes), merge)
  assert.deepEqual(batches.map(b => b[0].repo), projects)
  await publishCatalog(main, versions, async (_, path) => {
    assert.match(path, /^pulls\?state=all/)
    return [{ state: 'closed' }]
  })
})

test('stale PRs stay untouched until a fresh signed head on current main passes inspection', async () => {
  const writes = []
  const merged = []
  const mock = mockApi('other', writes)
  const oldHead = 'd'.repeat(40)
  let stale = true
  const request = async (repo, path, body) => {
    if (path.startsWith('pulls?state=open') && stale) {
      const old = pr(repo)
      old.head.sha = oldHead
      return [old]
    }
    if (path === 'commits/' + oldHead) return { ...commit, sha: oldHead, parents: [{ sha: revision }] }
    return mock(repo, path, body)
  }
  const cycle = () => coordinate({ versions, revision, main, mode: 'apply' }, request,
    batch => merged.push(batch[0].repo))
  await cycle()
  assert.deepEqual(writes, [])
  assert.deepEqual(merged, [])
  stale = false
  await cycle()
  assert.deepEqual(merged, projects)
})

test('check completions retry only when waiting, with bounded retries and fresh discovery', async () => {
  for (const [event, waits, count] of [['workflow_run', 1, 2], ['workflow_run', 10, 3],
    ['workflow_run', 0, 1], ['schedule', 10, 1], ['workflow_dispatch', 10, 1]]) {
    let runs = 0
    const delays = []
    await scan(event, () => ++runs <= waits ? 'waiting' : undefined, ms => delays.push(ms))
    assert.equal(runs, count)
    assert.deepEqual(delays, Array(count - 1).fill(120_000))
  }
})

test('fresh site updates get a bounded chance before a catalog proposal changes their base', async () => {
  const writes = []
  const fresh = mockApi('other', writes)
  const shared = mockApi('vue', writes)
  let age = 0
  const request = async (repo, path, body) => {
    const useSite = repo === 'trovara' && !body
    const data = await (useSite ? fresh : shared)(repo, path, body)
    if (useSite && path.startsWith('pulls?state=open')) data[0].created_at = new Date(Date.now() - age).toISOString()
    return data
  }
  const merged = []
  const merge = batch => merged.push(batch[0].repo)
  await coordinate({ main, versions, revision, mode: 'preview' }, request, merge)
  assert.deepEqual(merged, [])
  await coordinate({ main, versions, revision, mode: 'apply' }, request, merge)
  assert.deepEqual(merged, ['trovara'])
  assert.deepEqual(writes, [])
  age = 11 * 60_000
  await coordinate({ main, versions, revision, mode: 'apply' }, request, merge)
  assert.equal(writes.at(-1).path, 'pulls')
})

test('timer de-duplicates only successful scheduled scans on the same revision and UTC half hour', () => {
  const source = readFileSync(new URL('../.github/workflows/dependency-automation.yml', import.meta.url), 'utf8')
  const minutes = Array.from(source.matchAll(/cron: '([\d,]+) \* \* \* \*'/g), m => m[1].split(',').map(Number)).flat()
  assert.deepEqual(minutes.sort((a, b) => a - b), [7, 17, 27, 37, 47, 57])
  assert.match(source, /event=schedule&status=success/)
  assert.match(source, /\.created_at >= \$since and \.head_sha == \$sha/)
  assert.match(source, /steps.timer.outputs.covered != 'true'/)
  assert.match(source, /github.event_name != 'workflow_dispatch' && 'apply' \|\| inputs.mode \|\| 'preview'/)
})

test('privileged job is main-only, uses pinned actions, and never executes dependency code', () => {
  const source = readFileSync(new URL('../.github/workflows/dependency-automation.yml', import.meta.url), 'utf8')
  assert.match(source, /environment: shared-npm-sync/)
  assert.match(source, /github.ref == 'refs\/heads\/main'/)
  assert.match(source, /vars.DEPENDENCY_AUTOMERGE == 'true'/)
  assert.match(source, /workflow_run\.head_repository\.full_name == github\.repository/)
  assert.match(source, /workflow_run\.actor\.id == 49699333/)
  assert.match(source, /workflow_run\.actor\.id == 369691740/)
  assert.match(source, /ref: \$\{\{ github\.sha \}\}/)
  assert.doesNotMatch(source, /^\s*pull_request(_target)?:|npm (install|ci)|permission-workflows|skip-token-revoke|secrets: inherit|download-artifact|head_sha \}\}/m)
  for (const [, ref] of source.matchAll(/uses: (\S+)/g)) assert.match(ref, /@[a-f0-9]{40}$/)
})

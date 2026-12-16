import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { coordinate, propose } from '../scripts/shared-npm-prs.mjs'
import { pin } from '../scripts/shared-npm.mjs'

const approved = 'a'.repeat(40)
const old = 'b'.repeat(40)
const versions = { vue: '^3.5.47' }
const repos = ['trovara', 'trovara-shop', 'trovara-os']
const branch = 'automation/shared-npm-' + approved
const path = 'refs/heads/' + branch

function fixture({ revision = old, installed = '3.5.47', invalid = false } = {}) {
  const calls = []
  const pulls = new Map()
  const refs = new Map()
  const commits = new Map()
  const messages = []
  function request(repo, endpoint, data) {
    const os = repo === 'trovara-os'
    const pkg = { name: repo, dependencies: { vue: '^3.5.47' } }
    const contents = {
      [pin]: revision + '\n',
      'package.json': JSON.stringify(os ? { name: repo, workspaces: ['app', 'api'] } : pkg),
      'package-lock.json': JSON.stringify({ packages: {
        [os ? 'app' : '']: pkg, 'node_modules/vue': { version: os ? installed : '3.5.47' },
      } }),
    }
    if (os) {
      contents['api/package.json'] = '{}'
      contents['app/package.json'] = JSON.stringify(pkg)
    }
    if (data) calls.push({ repo, endpoint, data })
    if (endpoint === 'git/ref/heads/main') return { object: { sha: 'base' } }
    if (endpoint === 'git/commits/base') return { tree: { sha: 'tree' } }
    if (endpoint === 'git/trees/tree?recursive=1') return {
      tree: Object.keys(contents).map(file => ({
        path: file, type: 'blob', mode: os && invalid && file === pin ? '120000' : '100644', sha: file,
      })),
    }
    if (endpoint.startsWith('git/blobs/')) {
      return { encoding: 'base64', content: Buffer.from(contents[endpoint.slice(10)]).toString('base64') }
    }
    if (endpoint === 'pulls?state=all&head=Trovaraa:' + branch + '&base=main') return pulls.get(repo) ?? []
    if (endpoint === 'git/matching-refs/heads/' + branch) return refs.has(repo) ? [refs.get(repo)] : []
    if (endpoint === 'git/trees') return { sha: 'next' }
    if (endpoint === 'git/commits') {
      commits.set(repo, { message: data.message, parents: [{ sha: data.parents[0] }], tree: { sha: data.tree } })
      return { sha: 'tip' }
    }
    if (endpoint === 'git/commits/tip') return commits.get(repo)
    if (endpoint === 'git/refs') {
      assert.ok(!refs.has(repo))
      refs.set(repo, { ref: data.ref, object: { sha: data.sha } })
      return {}
    }
    if (endpoint === 'pulls') {
      pulls.set(repo, [{ state: 'open' }])
      return {}
    }
    throw new Error('Unexpected request ' + endpoint)
  }
  const run = (write = true) => coordinate(approved, versions, write, request, line => messages.push(line))
  return { calls, refs, pulls, commits, messages, run, request }
}

test('creates coordinated PRs from main using only the allowed files and is idempotent', () => {
  const { calls, run, messages } = fixture()
  run()
  assert.deepEqual(calls.map(c => c.repo), repos.flatMap(repo => Array(4).fill(repo)))
  for (const repo of repos) {
    const [tree, commit, ref, pull] = calls.filter(c => c.repo === repo).map(c => c.data)
    assert.equal(tree.base_tree, 'tree')
    assert.deepEqual(tree.tree, [{ path: pin, mode: '100644', type: 'blob', content: approved + '\n' }])
    assert.deepEqual(commit.parents, ['base'])
    assert.equal(ref.ref, path)
    assert.equal(pull.base, 'main')
    assert.equal(pull.head, branch)
    assert.match(pull.body, /approved shared catalog/)
    assert.doesNotMatch(pull.body, /trovara-os/)
  }
  run()
  assert.equal(calls.length, 12)
  assert.ok(messages.slice(-3).every(m => m.endsWith('already open')))
})

test('preview, no-op, invalid projects and preflight failures cannot publish changes', () => {
  const preview = fixture()
  preview.run(false)
  assert.equal(preview.calls.length, 0)
  const clean = fixture({ revision: approved })
  clean.run()
  assert.equal(clean.calls.length, 0)
  assert.throws(() => propose('unrelated', approved, versions, clean.request), /Unexpected/)
  assert.throws(() => propose('trovara', 'main', versions, clean.request), /Unexpected/)
  for (const f of [fixture({ installed: '3.5.48' }), fixture({ invalid: true }), fixture()]) {
    f.pulls.set('trovara-os', [{ state: 'closed' }])
    assert.throws(() => f.run(), /Private project preflight failed/)
    assert.equal(f.calls.length, 0)
  }
})

test('retries a partially published PR without rewriting the branch and refuses unrelated commits', () => {
  const f = fixture()
  f.run()
  f.pulls.delete('trovara-shop')
  f.run()
  assert.deepEqual(f.calls.slice(12).map(c => c.endpoint), ['git/trees', 'pulls'])
  f.pulls.delete('trovara-shop')
  f.commits.get('trovara-shop').tree.sha = 'someone-else'
  assert.throws(() => f.run(), /publication failed/)
  assert.equal(f.calls.filter(c => c.endpoint === 'git/refs').length, 3)
})

test('workflow publication is isolated from PR code and credentials are short lived', () => {
  const source = readFileSync(new URL('../.github/workflows/shared-npm-sync.yml', import.meta.url), 'utf8')
  assert.match(source, /branches: \[main\]\s+paths: \[shared-npm.json\]/)
  assert.match(source, /github.ref == 'refs\/heads\/main'/)
  assert.match(source, /environment: shared-npm-sync/)
  assert.match(source, /repositories: trovara,trovara-shop,trovara-os/)
  assert.match(source, /default: true/)
  assert.doesNotMatch(source, /pull_request|permission-workflows|secrets: inherit|skip-token-revoke|npm (install|ci)/)
  for (const [, ref] of source.matchAll(/uses: (\S+)/g)) assert.match(ref, /@[a-f0-9]{40}$/)
})

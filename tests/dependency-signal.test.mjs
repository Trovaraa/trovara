import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { scan, validTrigger } from '../scripts/dependency-automation.mjs'
import { notify } from '../scripts/dependency-guard.mjs'

const workflow = file => readFileSync(new URL('../.github/workflows/' + file + '.yml', import.meta.url), 'utf8')
const signal = workflow('dependency-signal')
const broker = signal.split("<<'JS'\n")[1].split('\n          JS\n')[0]
const sender = { type: 'Bot', login: 'trovaraa-shared-npm[bot]', id: 369691740 }
const bot = { type: 'Bot', login: 'dependabot[bot]', id: 49699333 }
const projects = [
  { full_name: 'Trovaraa/trovara-shop', id: 1339415647 },
  { full_name: 'Trovaraa/trovara-os', id: 1289600618 },
]

function eligible(repository, change = {}, env = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dependency-signal-'))
  const input = join(dir, 'event.json')
  const output = join(dir, 'out')
  try {
    const run = { conclusion: 'success', head_repository: repository, actor: bot, event: 'pull_request',
      path: '.github/workflows/ci.yml', head_branch: 'dependabot/npm_and_yarn/patch', ...change }
    writeFileSync(input, JSON.stringify({ repository, workflow_run: run }))
    writeFileSync(output, '')
    execFileSync(process.execPath, ['--input-type=module', '-e', broker], {
      stdio: 'pipe', env: { GITHUB_EVENT_PATH: input, GITHUB_OUTPUT: output, GITHUB_REPOSITORY: repository.full_name,
        GITHUB_EVENT_NAME: 'workflow_run', GITHUB_REF: 'refs/heads/main', ENABLED: 'true', ...env },
    })
    return readFileSync(output, 'utf8') === 'send=true\n'
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

for (const repo of projects) {
  test(repo.full_name + ' can signal after its own successful PR checks and production', () => {
    for (const file of ['ci', 'security', 'shared-npm']) {
      assert.ok(eligible(repo, { path: '.github/workflows/' + file + '.yml' }))
    }
    assert.ok(eligible(repo, { actor: sender, head_branch: 'automation/shared-npm-' + 'a'.repeat(40) }))
    assert.ok(eligible(repo, { event: 'push', path: '.github/workflows/production.yml', head_branch: 'main' }))
    for (const change of [{ actor: { ...bot, id: 1 } }, { actor: sender }, { head_repository: { id: 1 } },
      { conclusion: 'failure' }, { event: 'workflow_dispatch' }, { head_branch: 'feature' },
      { path: '.github/workflows/dependency-receipt.yml' }, { head_branch: 'dependabot/github_actions/update' }]) {
      assert.equal(eligible(repo, change), false)
    }
    assert.equal(eligible(repo, {}, { ENABLED: 'false' }), false)
    assert.throws(() => eligible(repo, {}, { GITHUB_REF: 'refs/heads/feature' }))
    assert.throws(() => eligible({ ...repo, id: 1 }))
  })
}

test('only the exact installed App signal starts an automatic rescan with bounded retries', async () => {
  const event = { sender, action: 'trovara-dependency-ready' }
  assert.ok(validTrigger('repository_dispatch', event))
  for (const change of [{ sender: bot }, { sender: { ...sender, id: 1 } }, { action: 'trovara-dependency-check' }]) {
    assert.ok(!validTrigger('repository_dispatch', { ...event, ...change }))
  }
  assert.ok(!validTrigger('pull_request_target', event))
  let attempts = 0
  await scan('repository_dispatch', () => { attempts++; return 'waiting' }, async () => {})
  assert.equal(attempts, 3)
  const receiver = workflow('dependency-automation')
  assert.match(receiver, /types: \[trovara-dependency-ready\]/)
  assert.match(receiver, /github.event.sender.id == 369691740/)
  assert.doesNotMatch(receiver, /client_payload/)
})

test('no secrets, repository input, artifacts or caller code enter the signal job', () => {
  assert.match(signal, /repositories: trovara\n +permission-contents: write/)
  assert.match(signal, /id-token: write/)
  assert.match(signal, /--method POST repos\/Trovaraa\/trovara\/dispatches --silent -f event_type=trovara-dependency-ready/)
  assert.doesNotMatch(signal, /actions\/checkout|secrets\.|private-key:|client_payload|download-artifact|skip-token-revoke|permission-pull-requests/)
  assert.deepEqual([...signal.matchAll(/uses: (\S+)/g)].map(m => m[1]),
    ['actions/create-github-app-token@acaece7d8da19e4b5d04e168913c70a76932682e'])
})

test('failed scan requests alert locally while superseded queued scans stay quiet', async () => {
  const writes = []
  const request = async (repo, path, body) => { if (body) writes.push(repo); return [] }
  const run = { name: 'Dependency scan request', event: 'workflow_run', head_branch: 'main',
    conclusion: 'failure', head_sha: 'f'.repeat(40), id: 7, workflow_id: 8 }
  await notify('trovara-shop', run, request)
  await notify('trovara-os', run, request)
  await notify('trovara', { ...run, name: 'Dependency automation', event: 'repository_dispatch', conclusion: 'cancelled' }, request)
  assert.deepEqual(writes, ['trovara-shop', 'trovara-os'])
})

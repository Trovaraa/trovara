import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const home = fileURLToPath(new URL('../', import.meta.url))
const read = file => readFileSync(file, 'utf8')
const json = value => JSON.stringify(value, null, 2) + '\n'
const catalog = JSON.parse(read(join(home, 'shared-npm.json')))
export const pin = '.github/shared-npm.sha'

// A catalog-only PR proposes new versions. Each project's separate application
// PR moves its data pin and dependencies together. Never execute pinned data.
export function validateCatalog(previous, next) {
  if (!next || typeof next !== 'object' || Array.isArray(next)) throw new Error('Invalid npm catalog')
  for (const [name, spec] of Object.entries(next)) {
    if (!/^(?:@[a-z0-9._-]+\/)?[a-z0-9][a-z0-9._-]*$/.test(name)) throw new Error('Invalid package name')
    version(spec)
  }
  for (const [name, spec] of Object.entries(previous)) {
    if (!Object.hasOwn(next, name) || newer(spec, next[name])) throw new Error('Catalog removal or downgrade: ' + name)
  }
}

function version(spec) {
  if (typeof spec !== 'string' || !/^\^?\d+\.\d+\.\d+$/.test(spec)) {
    throw new Error('Expected a stable version or caret range, got ' + spec)
  }
  return spec.replace(/^\^/, '')
}

function newer(a, b) {
  const x = version(a).split('.').map(Number)
  const y = version(b).split('.').map(Number)
  return (x[0] - y[0] || x[1] - y[1] || x[2] - y[2]) > 0
}

// OS has two workspaces. Resolve each direct dependency the way npm does,
// preferring its nested installation to a hoisted copy at the root.
export function plan(files, lock, versions = catalog) {
  const changes = []
  const ahead = []
  const manifests = structuredClone(files)
  let checked = 0
  for (const [dir, manifest] of Object.entries(manifests)) {
    for (const section of ['dependencies', 'devDependencies']) {
      const deps = manifest[section] ?? {}
      for (const [name, current] of Object.entries(deps)) {
        if (!Object.hasOwn(versions, name)) continue
        checked++
        const target = versions[name]
        const wanted = version(target)
        const installed = (lock.packages[dir + '/node_modules/' + name] ??
          lock.packages['node_modules/' + name])?.version
        const label = (dir || '.') + ' ' + name
        if (!installed) throw new Error('Missing direct dependency in lockfile for ' + label)
        if (newer(current, target) || newer(installed, wanted)) {
          ahead.push(label + ' already at ' + current + ' / ' + installed)
          continue
        }
        if (current !== target || installed !== wanted || lock.packages[dir]?.[section]?.[name] !== current) {
          changes.push(label + ' ' + current + ' / ' + installed + ' -> ' + target)
          deps[name] = target
        }
      }
    }
  }
  if (!checked) throw new Error('No shared packages found')
  // An exact root override (OS Vite) must move with the workspace declaration.
  // Leave scoped replacements and npm $references untouched.
  for (const [name, spec] of Object.entries(manifests[''].overrides ?? {})) {
    if (!Object.hasOwn(versions, name) || typeof spec !== 'string' || !/^\d+\./.test(spec)) continue
    const target = version(versions[name])
    if (newer(spec, target)) ahead.push('override for ' + name + ' already at ' + spec)
    else if (spec !== target) {
      changes.push('override ' + name + ' ' + spec + ' -> ' + target)
      manifests[''].overrides[name] = target
    }
  }
  return { manifests, changes, ahead, checked }
}

function refresh(manifests, originalLock, versions) {
  const scratch = mkdtempSync(join(tmpdir(), 'shared-npm-'))
  try {
    writeFileSync(join(scratch, 'package-lock.json'), originalLock)
    // Resolve the requested versions first, then let npm restore the reviewed
    // ranges in the lockfile. A newer registry release must not change the plan.
    for (const exact of [true, false]) {
      for (const [dir, original] of Object.entries(manifests)) {
        mkdirSync(join(scratch, dir), { recursive: true })
        const manifest = structuredClone(original)
        if (exact) {
          for (const deps of [manifest.dependencies, manifest.devDependencies]) {
            for (const name of Object.keys(deps ?? {})) {
              if (Object.hasOwn(versions, name)) deps[name] = version(versions[name])
            }
          }
        }
        writeFileSync(join(scratch, dir, 'package.json'), json(manifest))
      }
      execFileSync('npm', ['install', '--package-lock-only', '--ignore-scripts', '--no-fund', '--no-audit'],
        { cwd: scratch, stdio: 'pipe', env: { PATH: process.env.PATH, HOME: scratch, npm_config_cache: join(scratch, '.npm') } })
    }
    const next = read(join(scratch, 'package-lock.json'))
    const check = plan(manifests, JSON.parse(next), versions)
    if (check.changes.length || check.ahead.length) throw new Error('Unexpected lock resolution. Review overrides.')
    return next
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}

// Prepare every repository before touching any checkout. The read-only
// comparison never installs packages or executes caller code.
export function prepare(root, write, revision, versions = catalog, log = console.log) {
  const manifest = JSON.parse(read(join(root, 'package.json')))
  const files = { '': manifest }
  for (const dir of manifest.workspaces ?? []) {
    if (!['api', 'app'].includes(dir)) throw new Error('Unexpected workspace ' + dir)
    files[dir] = JSON.parse(read(join(root, dir, 'package.json')))
  }
  const lockPath = join(root, 'package-lock.json')
  const lock = read(lockPath)
  const { manifests, changes, ahead, checked } = plan(files, JSON.parse(lock), versions)
  log(manifest.name + ' — ' + checked + ' shared declarations checked')
  for (const line of [...changes, ...ahead]) log('  ' + line)
  if (ahead.length && write) throw new Error('Refusing to downgrade. Review newer releases in shared-npm.json first.')
  const updates = new Map()
  if (write && changes.length) {
    updates.set(lockPath, refresh(manifests, lock, versions))
    for (const [dir, data] of Object.entries(manifests)) {
      if (json(data) !== json(files[dir])) updates.set(join(root, dir, 'package.json'), json(data))
    }
  }
  if (write && revision) {
    const file = join(root, pin)
    const source = read(file)
    if (![source.trim(), revision].every(sha => /^[0-9a-f]{40}$/.test(sha))) throw new Error('Invalid shared catalog pin')
    const next = revision + '\n'
    if (source !== next) updates.set(file, next)
  }
  return { updates, drift: changes.length + ahead.length }
}

export function checkApplied(root, policy = home) {
  const git = (...argv) => execFileSync('git', argv, { cwd: policy, encoding: 'utf8' }).trim()
  const revision = read(join(root, pin)).trim()
  const latest = git('log', '-1', '--format=%H', 'refs/remotes/origin/main', '--', 'shared-npm.json')
  if (!/^[a-f0-9]{40}$/.test(revision) || revision !== latest) {
    throw new Error('Expected the current approved catalog at ' + latest + '. Run the shared dependency sync.')
  }
  const approved = JSON.parse(git('show', revision + ':shared-npm.json'))
  if (process.env.GITHUB_REPOSITORY === 'Trovaraa/trovara') {
    validateCatalog(approved, JSON.parse(read(join(root, 'shared-npm.json'))))
  }
  if (prepare(root, false, undefined, approved).drift) throw new Error('Shared versions differ from approved catalog')
}

function main(args) {
  if (args[0] === '--ci' && args.length === 2) return checkApplied(resolve(args[1]))
  const write = args[0] === '--write'
  if (write) args.shift()
  if (args.some(arg => arg.startsWith('-'))) throw new Error('Usage: shared-npm.mjs [--write] [repository ...]')
  const roots = new Set(args.map(arg => resolve(arg)))
  if (write || !roots.size) roots.add(resolve(home))
  let revision
  if (write) {
    const git = (...argv) => execFileSync('git', argv, { cwd: home, encoding: 'utf8' }).trim()
    const sources = ['shared-npm.json']
    if (git('status', '--porcelain', '--', ...sources)) throw new Error('Commit the shared catalog first.')
    revision = git('log', '-1', '--format=%H', '--', ...sources)
    if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('Missing shared catalog revision')
  }
  const results = Array.from(roots, root => prepare(root, write, revision))
  if (!write && results.some(result => result.drift)) {
    console.error('Shared versions differ. Review the catalog and run the sync command documented in docs/shared-npm.md.')
    process.exitCode = 1
  }
  for (const { updates } of results) {
    for (const [file, contents] of updates) {
      console.log('Updating ' + file)
      writeFileSync(file, contents)
    }
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main(process.argv.slice(2))

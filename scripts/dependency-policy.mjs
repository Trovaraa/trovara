import { isDeepStrictEqual as same } from 'node:util'
import { actionsUser, app, bot, identity, receipt } from './dependency-guard.mjs'

const catalog = 'shared-npm.json'
const pin = '.github/shared-npm.sha'
const lock = 'package-lock.json'
const sha = /^[a-f0-9]{40}$/
const stable = /^([\^~]?)(\d+)\.(\d+)\.(\d+)$/

export function candidate(repo, pr) {
  if (!identity(pr.user) || pr.draft || pr.state !== 'open' || pr.base.ref !== 'main' ||
    pr.base.repo?.full_name !== 'Trovaraa/' + repo || pr.head.repo?.full_name !== pr.base.repo.full_name ||
    !sha.test(pr.head.sha) || !sha.test(pr.base.sha) ||
    pr.labels.some(l => /^(hold|do not merge|manual review|no-automerge)$/i.test(l.name))) return
  if (pr.user.login === bot && pr.head.ref.startsWith('dependabot/npm_and_yarn/')) return 'npm'
  if (pr.user.login !== app) return
  if (/^automation\/shared-npm-[a-f0-9]{40}$/.test(pr.head.ref)) return 'sync'
  if (repo === 'trovara' && /^automation\/shared-npm-catalog-[a-f0-9]{40}$/.test(pr.head.ref)) return 'catalog'
}

export function compatible(before, after) {
  const x = stable.exec(before)
  const y = stable.exec(after)
  return Boolean(x && y && x[1] === y[1] && x[2] === y[2] &&
    (+y[3] > +x[3] || (+y[3] === +x[3] && +y[4] > +x[4])))
}

export function signed(pr, commit) {
  return commit.sha === pr.head.sha && commit.parents.length === 1 && identity(commit.author) &&
    commit.author.id === pr.user.id && commit.committer?.login === 'web-flow' &&
    commit.commit.verification?.verified === true && !commit.commit.message.includes('version-update:semver-major')
}

export function allowed(repo, kind, files) {
  if (!files?.length || files.some(f => f.status !== 'modified')) return false
  if (kind === 'catalog') return files.length === 1 && files[0].filename === catalog
  const allowed = new Set([lock, 'package.json'])
  if (repo === 'trovara-os') {
    allowed.add('api/package.json')
    allowed.add('app/package.json')
  }
  if (kind === 'sync') allowed.add(pin)
  return files.every(f => allowed.has(f.filename)) &&
    files.some(f => f.filename === (kind === 'sync' ? pin : lock))
}

// Validate the real manifest and lock changes, including lock-only security fixes.
// A major, prerelease, source substitution or non-version edit needs review.
export function inspect(kind, before, after, versions, revision) {
  const shared = {}
  if (kind === 'catalog') {
    const next = after[catalog]
    if (!same(before[catalog], versions) || !same(Object.keys(next), Object.keys(versions))) return
    const changes = Object.keys(next).filter(name => next[name] !== versions[name])
    if (!changes.length || !changes.every(name => compatible(versions[name], next[name]))) return
    return { shared, next }
  }
  if (kind === 'sync' && after[pin]?.trim() !== revision) return
  let bumped = false
  for (const [file, value] of Object.entries(after)) {
    if (file === pin || file === lock) continue
    const expected = structuredClone(before[file])
    for (const key of ['dependencies', 'devDependencies', 'overrides']) {
      for (const [name, old] of Object.entries(expected[key] ?? {})) {
        const next = value[key]?.[name]
        if (same(old, next)) continue
        if (typeof next !== 'string' || typeof old !== 'string' || !compatible(old, next)) return
        if (key === 'overrides' && (kind !== 'sync' || name !== 'vite')) return
        if (kind === 'sync') {
          if (!Object.hasOwn(versions, name) || next !== (key === 'overrides' ? versions[name].replace(/^\^/, '') : versions[name])) return
        } else if (Object.hasOwn(versions, name)) {
          if (versions[name] !== old || (shared[name] && shared[name] !== next)) return
          shared[name] = next
        }
        expected[key][name] = next
        bumped = true
      }
    }
    if (!same(expected, value)) return
  }
  if (after[lock]) {
    const { packages: old, ...oldMetadata } = before[lock]
    const { packages, ...metadata } = after[lock]
    if (!same(oldMetadata, metadata) || metadata.lockfileVersion !== 3) return
    for (const [path, entry] of Object.entries(packages)) {
      if (same(entry, old[path])) continue
      if (['', 'api', 'app'].includes(path)) {
        const file = (path ? path + '/' : '') + 'package.json'
        if (!after[file]) return
        const expected = structuredClone(old[path])
        for (const section of ['dependencies', 'devDependencies']) {
          if (after[file][section]) expected[section] = after[file][section]
        }
        if (!same(entry, expected)) return
        continue
      }
      if (!path.includes('node_modules/') || !/^https:\/\/registry\.npmjs\.org\//.test(entry.resolved) ||
        !/^sha512-[A-Za-z0-9+/]+=*$/.test(entry.integrity) || !/^\d+\.\d+\.\d+$/.test(entry.version)) return
      const previous = old[path]
      if (!previous) continue
      if (entry.version === previous.version) {
        if (entry.integrity !== previous.integrity || entry.resolved !== previous.resolved) return
      } else {
        if (!compatible(previous.version, entry.version)) return
        bumped = true
      }
    }
  }
  if (kind === 'npm' && !bumped) return
  return { shared }
}

export function approved(comments, data) {
  const reports = comments.filter(c => actionsUser(c.user) && c.body?.startsWith(receipt(data, 'pass') + '\n'))
  return reports.length === 1 && comments.length < 100
}

export function ready(repo, pr, data, kind, reviews) {
  return candidate(repo, pr) === kind && pr.number === data.number && pr.head.sha === data.head &&
    pr.base.sha === data.base && pr.mergeable === true && pr.mergeable_state === 'clean' &&
    reviews.length < 100 && !reviews.some(r => r.state === 'CHANGES_REQUESTED')
}

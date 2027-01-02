import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { hasBrotliSecurityFix } from '../netlify/functions/_runtime-security.mjs'

const root = new URL('../', import.meta.url)
// Scoped build-tool replacement rationale: docs/dependency-maintenance-2026-10-28.md.
const lock = JSON.parse(readFileSync(new URL('package-lock.json', root), 'utf8'))
const entries = Object.entries(lock.packages)
const versions = name => entries.filter(([path]) => path.endsWith('/node_modules/' + name) || path === 'node_modules/' + name).map(([, pkg]) => pkg.version)
const atLeast = (version, minimum) => {
  assert.match(version, /^\d+\.\d+\.\d+$/, 'security floor requires a stable release')
  const a = version.split('.').map(Number), b = minimum.split('.').map(Number)
  return a[0] > b[0] || (a[0] === b[0] && (a[1] > b[1] || (a[1] === b[1] && a[2] >= b[2])))
}

test('Rollup uses the reviewed lodash.merge alias instead of vulnerable deepmerge', async () => {
  const { createRequire } = await import('node:module')
  const require = createRequire(new URL('package.json', root))
  const resolverEntry = require.resolve('@rollup/plugin-node-resolve')
  const resolverRequire = createRequire(resolverEntry)
  const mergePackage = resolverRequire('deepmerge/package.json')
  assert.equal(mergePackage.name, 'lodash.merge')
  assert.equal(mergePackage.version, '4.6.2')
  const aliases = entries.filter(([path]) => path.endsWith('/deepmerge'))
  assert.equal(aliases.length, 1)
  assert.equal(aliases[0][1].name, 'lodash.merge')
  assert.match(aliases[0][1].resolved, /\/lodash\.merge\/-\/lodash\.merge-4\.6\.2\.tgz$/)
  // This is deliberately NOT a global drop-in replacement: the reviewed resolver
  // only deep-clones JSON-compatible defaults. Fail if upstream changes that use.
  const resolverSource = readFileSync(resolverEntry, 'utf8')
  assert.equal((resolverSource.match(/deepMerge\(/g) || []).length, 1)
  assert.match(resolverSource, /deepMerge\(\{\}, defaults\)/)
  const { DEFAULTS, nodeResolve } = require('@rollup/plugin-node-resolve')
  assert.deepEqual(DEFAULTS.extensions, ['.mjs', '.js', '.json', '.node'])
  assert.deepEqual(DEFAULTS.moduleDirectories, ['node_modules'])
  assert.ok(Object.isFrozen(DEFAULTS))
  assert.ok(Object.isFrozen(DEFAULTS.extensions))
  assert.equal(nodeResolve().name, 'node-resolve')
  const merge = resolverRequire('deepmerge')
  const original = { nested: { enabled: true }, extensions: ['.mjs', '.js'] }
  const copy = merge({}, original)
  assert.deepEqual(copy, original)
  assert.notEqual(copy.nested, original.nested)
  assert.notEqual(copy.extensions, original.extensions)
  copy.extensions.push('.test')
  assert.deepEqual(original.extensions, ['.mjs', '.js'])
})

test('the resolver merge replacement does not poison returned or global prototypes', async () => {
  const { createRequire } = await import('node:module')
  const require = createRequire(new URL('package.json', root))
  const merge = createRequire(require.resolve('@rollup/plugin-node-resolve'))('deepmerge')
  const payload = JSON.parse('{"__proto__":{"trovaraMergePoison":true},"constructor":{"prototype":{"trovaraMergePoison":true}}}')
  for (const target of [{}, Object.create(null), JSON.parse('{"__proto__":{"trovaraMergePoison":true}}')]) {
    const before = Object.getPrototypeOf(target)
    const result = merge(target, payload)
    assert.equal(Object.getPrototypeOf(result), before)
    assert.equal(result.trovaraMergePoison, undefined)
    assert.equal({}.trovaraMergePoison, undefined)
  }
})

test('November runtime security floor is pinned for builds and CI', () => {
  assert.equal(readFileSync(new URL('.nvmrc', root), 'utf8').trim(), '22.23.5')
  assert.equal(JSON.parse(readFileSync(new URL('package.json', root), 'utf8')).engines.node, '^22.23.5 || ^24.22.3')
  assert.equal(lock.packages[''].engines.node, '^22.23.5 || ^24.22.3')
  assert.equal(hasBrotliSecurityFix(process.versions.node), true, 'Use a tested patched Node release')
  assert.match(readFileSync(new URL('netlify.toml', root), 'utf8'), /NODE_VERSION = "22\.23\.5"/)
})

test('glob cancellation and minimatch amplification fixes are present in every affected copy', () => {
  assert.ok(versions('glob').length > 0)
  for (const version of versions('glob')) assert.ok(atLeast(version, '15.0.14'), version)
  for (const version of versions('minimatch')) {
    const major = Number(version.split('.')[0])
    if (major >= 7) assert.ok(atLeast(version, '11.0.25'), version)
  }
})

test('YAML resource limit fixes are retained', () => {
  for (const version of versions('js-yaml')) assert.ok(atLeast(version, '4.3.3'), version)
})

test('Vite and Vitest mocker include October security fixes in every installed copy', () => {
  assert.ok(versions('vite').length > 0)
  for (const version of versions('vite')) assert.ok(atLeast(version, '6.4.5'), version)
  for (const name of ['vitest', '@vitest/mocker']) {
    for (const version of versions(name)) assert.ok(atLeast(version, '4.1.12'), name + ' ' + version)
  }
})

test('Tailwind v4 removes the unpatched braces dependency chain', () => {
  for (const name of ['braces', 'micromatch', 'fast-glob']) assert.deepEqual(versions(name), [], name)
  assert.ok(versions('tailwindcss').length > 0)
  for (const version of versions('tailwindcss')) assert.ok(atLeast(version, '4.3.3'))
  assert.ok(versions('@tailwindcss/postcss').length > 0)
})

test('all nested brace-expansion resolutions include the DoS fixes', () => {
  assert.ok(versions('brace-expansion').length > 0)
  for (const version of versions('brace-expansion')) {
    const major = Number(version.split('.')[0])
    const minimum = major === 1 ? '1.1.21' : major === 2 ? '2.1.7' : major === 3 ? '3.0.1' : '5.0.12'
    assert.ok(atLeast(version, minimum), version)
  }
})

test('URI and IP parsers cannot regress to the vulnerable override versions', () => {
  assert.ok(versions('fast-uri').length > 0)
  for (const version of versions('fast-uri')) assert.ok(atLeast(version, '3.1.9'), version)
  for (const version of versions('ip-address')) assert.ok(atLeast(version, '10.7.2'), version)
})

test('serialized JavaScript cannot regress to the vulnerable script-closing versions', () => {
  assert.ok(versions('serialize-javascript').length > 0)
  for (const version of versions('serialize-javascript')) assert.ok(atLeast(version, '7.1.3'), version)
})

test('December command spawning, minifier and selector parser patches are retained', () => {
  for (const [name, minimum] of [['cross-spawn', '7.1.1'], ['terser', '5.51.3'], ['postcss-selector-parser', '7.1.8']]) {
    assert.ok(versions(name).length > 0)
    for (const version of versions(name)) assert.ok(atLeast(version, minimum), `${name}@${version}`)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { plan, validateCatalog } from '../scripts/shared-npm.mjs'

const versions = { vue: '^3.5.47', glob: '14.0.8', vite: '^6.4.6' }

function fixture() {
  const files = {
    '': { devDependencies: { glob: '14.0.7' }, overrides: { glob: '$glob', vite: '6.4.5', other: { foo: '1' } } },
    app: { dependencies: { vue: '^3.5.46', unique: '~1.0.0' }, devDependencies: { vite: '^6.4.5' } },
  }
  const packages = {
    ...structuredClone(files),
    'node_modules/glob': { version: '14.0.7' },
    'node_modules/vue': { version: '3.5.47' },
    'app/node_modules/vue': { version: '3.5.46' },
    'node_modules/vite': { version: '6.4.5' },
  }
  return { files, lock: { packages } }
}

test('updates existing dependencies in place, respects workspace resolution and preserves scoped overrides', () => {
  const { files, lock } = fixture()
  const { manifests, changes, checked } = plan(files, lock, versions)
  assert.equal(checked, 3)
  assert.equal(changes.length, 4)
  assert.ok(changes.some(line => line.includes('app vue ^3.5.46 / 3.5.46')))
  assert.deepEqual(manifests.app.dependencies, { vue: '^3.5.47', unique: '~1.0.0' })
  assert.deepEqual(manifests.app.devDependencies, { vite: '^6.4.6' })
  assert.deepEqual(manifests[''].devDependencies, { glob: '14.0.8' })
  assert.deepEqual(manifests[''].overrides, { glob: '$glob', vite: '6.4.6', other: { foo: '1' } })
  assert.equal(files.app.dependencies.vue, '^3.5.46')
})

test('never proposes a downgrade, including when a lockfile is newer than its range', () => {
  const { files, lock } = fixture()
  lock.packages['app/node_modules/vue'].version = '3.5.100'
  files[''].devDependencies.glob = '14.0.10'
  const { manifests, ahead } = plan(files, lock, versions)
  assert.equal(ahead.length, 2)
  assert.equal(manifests.app.dependencies.vue, '^3.5.46')
  assert.equal(manifests[''].devDependencies.glob, '14.0.10')
})

test('rejects missing installations, tags and unsupported version formats', () => {
  const { files, lock } = fixture()
  for (const spec of ['latest', '^3.5', 'file:local', '3.5.47-rc.1']) {
    assert.throws(() => plan(files, lock, { vue: spec }), /stable version/)
  }
  delete lock.packages['node_modules/glob']
  assert.throws(() => plan(files, lock, versions), /Missing direct dependency/)
})

test('reports stale lock metadata even when the direct install is current', () => {
  const { files, lock } = fixture()
  lock.packages.app.dependencies.vue = '^3.5.0'
  const review = plan(files, lock, { vue: '^3.5.46' })
  assert.equal(review.changes.length, 1)
  assert.match(review.changes[0], /vue /)
})

test('validates proposed catalog entries including packages used only by another caller', () => {
  validateCatalog(versions, { ...versions, vue: '^3.5.48', pinia: '^3.0.4' })
  for (const invalid of [{}, null, [], { ...versions, vue: '^3.5.46' }, { ...versions, extra: 'latest' },
    { ...versions, '../bad': '1.0.0' }]) {
    assert.throws(() => validateCatalog(versions, invalid))
  }
})

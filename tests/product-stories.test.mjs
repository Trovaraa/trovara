import test from 'node:test'
import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { stories, isStory } from '../src/components/products/stories.ts'
import { footPose, henPose, leaveNestAt, returnToNestAt, stride } from '../src/components/products/henMotion.ts'

test('only the four illustrated products use the story layout', () => {
  for (const id of ['plantain', 'eggs', 'coconut', 'palm-oil']) assert.ok(isStory(id))
  for (const id of ['poultry', 'coming-soon', 'constructor', undefined]) assert.ok(!isStory(id))
})

test('each crop format points to local artwork and egg previews offer both crate sizes', async () => {
  assert.deepEqual(stories.plantain.options.map(option => option.image), ['dodo', 'flour'])
  assert.deepEqual(stories.coconut.options.map(option => option.image), ['coconut-flour', 'coconut-oil', 'milk', 'chips'])
  assert.deepEqual(stories['palm-oil'].options.map(option => option.image), ['bottle', 'bulk'])
  assert.deepEqual(stories.eggs.options.map(option => option.name), ['30 eggs', '15 eggs'])
  for (const story of Object.values(stories)) {
    for (const option of story.options) {
      if (option.image) await access(new URL(`../public/images/products/story-${option.image}.webp`, import.meta.url))
    }
  }
})

test('the coconut processing choices lead to their own planned products', async () => {
  const actions = stories.coconut.options.filter(option => option.action)
  assert.deepEqual(actions.map(option => [option.action, option.image]), [
    ['Mill flour', 'coconut-flour'],
    ['Press oil', 'coconut-oil'],
  ])
  for (const option of actions) assert.equal(option.kicker, 'Planned after harvest')
  await access(new URL('../public/images/products/trovara-harvest-coconut-flour.webp', import.meta.url))
})

test('the hen walks immediately, settles before the egg rolls out and finishes within three seconds', () => {
  for (const approach of [2, 3]) {
    const first = henPose(0, 0, approach)
    assert.equal(first.steps, -approach)
    assert.equal(first.roll, 0)
    assert.ok(henPose(.1, 0, approach).steps > first.steps)
    assert.equal(henPose(.9, 0, approach).steps, 0)
    const sitting = henPose(approach * .28 + .65, 0, approach)
    assert.equal(sitting.crouch, 1)
    assert.equal(sitting.roll, 0)
    assert.ok(henPose(1.9, 0, approach).roll > 0)
    const finish = henPose(3, 0, approach)
    assert.ok(finish.done)
    assert.equal(finish.crouch, 0)
    assert.equal(finish.roll, 1)
    assert.equal(finish.steps, 2)
  }
})

test('scrolling to the egg completes the scene, and a replay at the return threshold starts fresh', () => {
  const finish = henPose(0, leaveNestAt, 3)
  assert.ok(finish.done)
  assert.equal(finish.roll, 1)
  assert.equal(henPose(finish.time, .2, 3).roll, 1)
  const returning = henPose(finish.time, .2, 3, true)
  assert.equal(returning.roll, 0)
  assert.equal(returning.steps, -3)
  assert.deepEqual(henPose(0, returnToNestAt, 3), henPose(0, 0, 3))
  assert.deepEqual(henPose(.3, .04, 3), henPose(.3, 0, 3))
})

test('a planted foot stays fixed on the ground as the hen moves past it', () => {
  for (const far of [false, true]) {
    const start = far ? -3 : -4
    const contact = footPose(start, far)
    for (let frame = 0; frame <= 20; frame++) {
      const advance = frame / 20
      const pose = footPose(start + advance, far)
      assert.ok(Math.abs(pose.footX + stride * advance - contact.footX) < .001)
      assert.equal(pose.footY, contact.footY)
    }
    assert.ok(footPose(start + 1.55, far).footY < contact.footY - 40)
  }
})

test('at least one leg supports the hen throughout the cycle, including on approach', () => {
  for (let i = -500; i < 200; i++) {
    const supported = [false, true].some(far => footPose(i / 100, far).footY === footPose(0, far).footY)
    assert.ok(supported)
  }
})

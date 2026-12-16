import test from 'node:test'
import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { stories, isStory } from '../src/components/products/stories.ts'
import { footPose, henPose, legPose, leaveNestAt, returnToNestAt, stride, takeoff, touchdown, walkStart } from '../src/components/products/henMotion.ts'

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

test('one low hop starts with a dip and carries forward into the first step', () => {
  const first = henPose(0, 0)
  const dip = henPose(.13, 0)
  const launch = henPose(takeoff, 0)
  const apex = henPose((takeoff + touchdown) / 2, 0)
  const landed = henPose(touchdown, 0)
  const impact = henPose(walkStart, 0)
  assert.ok(dip.hipY > first.hipY && dip.hipY > launch.hipY)
  assert.equal(first.flight.spread, 0)
  assert.equal(launch.flight.altitude, 0)
  assert.ok(apex.flight.altitude > 0 && apex.flight.altitude < stride)
  assert.equal(apex.flight.spread, 1)
  assert.equal(landed.flight.altitude, 0)
  assert.ok(impact.hipY > landed.hipY)
  assert.equal(impact.flight.distance, 0)
  assert.equal(henPose(walkStart + .1, 0).flight.spread, 0)
  assert.ok(walkStart < .7)
  for (const pose of [first, dip, launch, apex, landed, impact]) {
    assert.equal(pose.steps, -3)
    assert.equal(pose.egg, 0)
  }
  const x = t => {
    const pose = henPose(t, 0)
    return pose.steps * stride - pose.flight.distance
  }
  for (const t of [takeoff, touchdown, walkStart]) {
    const before = (x(t) - x(t - .001)) * 1000
    const after = (x(t + .001) - x(t)) * 1000
    assert.ok(before > 100 && Math.abs(before - after) < 10)
  }
})

test('feet stay planted for push-off, tuck in the air and land one after the other', () => {
  const apex = henPose((takeoff + touchdown) / 2, 0)
  const contact = henPose(touchdown, 0)
  assert.equal(legPose(contact, true).footY, footPose(-3, true).footY)
  assert.ok(legPose(contact, false).footY < footPose(-3, false).footY)
  for (const far of [false, true]) {
    const planted = footPose(-3, far)
    assert.ok(legPose(apex, far).footY < planted.footY - 30)
    for (const [start, end] of [[0, takeoff], [touchdown + (far ? 0 : .035), walkStart]]) {
      const print = planted.footX - (start === 0 ? henPose(0, 0).flight.distance : 0)
      for (let frame = 0; frame <= 20; frame++) {
        const pose = henPose(start + (end - start) * frame / 20, 0)
        const foot = legPose(pose, far)
        assert.ok(Math.abs(foot.footX - pose.flight.distance - print) < .001)
        assert.equal(foot.footY, planted.footY)
      }
    }
  }
})

test('after landing the hen walks, checks the straw and settles before revealing the egg', () => {
  const ground = time => henPose(walkStart + time, 0)
  assert.ok(ground(.1).steps > ground(0).steps)
  const approach = ground(.85)
  assert.ok(approach.inspect > .9)
  assert.equal(approach.crouch, 0)
  assert.equal(ground(1).steps, 0)
  const sitting = ground(1.6)
  assert.equal(sitting.crouch, 1)
  assert.equal(sitting.egg, 0)
  const laid = ground(2.05)
  assert.equal(laid.egg, 1)
  assert.equal(laid.crouch, 1)
  assert.ok(ground(2.4).hipY < laid.hipY)
  assert.equal(ground(2.4).steps, 0)
  assert.ok(ground(2.7).steps > 0)
  const finish = ground(3.7)
  assert.ok(finish.done)
  assert.equal(finish.crouch, 0)
  assert.equal(finish.egg, 1)
  assert.equal(finish.steps, 3)
  assert.equal(finish.blink, 0)
})

test('scrolling to the egg completes the scene, and a replay at the return threshold starts fresh', () => {
  const finish = henPose(0, leaveNestAt)
  assert.ok(finish.done)
  assert.equal(finish.egg, 1)
  assert.equal(henPose(finish.time, .2).egg, 1)
  const returning = henPose(finish.time, .2, true)
  assert.equal(returning.egg, 0)
  assert.equal(returning.steps, -3)
  assert.deepEqual(returning.flight, henPose(0, 0).flight)
  assert.deepEqual(henPose(0, returnToNestAt), henPose(0, 0))
  assert.deepEqual(henPose(.3, .04), henPose(.3, 0))
})

test('a planted foot stays fixed on the ground as the hen moves past it', () => {
  for (const far of [false, true]) {
    for (let start = far ? -3 : -4; start < 3; start += 2) {
      const contact = footPose(start, far)
      for (let frame = 0; frame <= 20; frame++) {
        const advance = frame / 20
        const pose = footPose(start + advance, far)
        assert.ok(Math.abs(pose.footX + stride * advance - contact.footX) < .001)
        assert.equal(pose.footY, contact.footY)
      }
      assert.ok(footPose(start + 1.55, far).footY < contact.footY - 40)
    }
  }
})

test('at least one leg supports the hen throughout the cycle, including on approach', () => {
  for (let i = -300; i <= 300; i++) {
    const supported = [false, true].some(far => footPose(i / 100, far).footY === footPose(0, far).footY)
    assert.ok(supported)
  }
})

test('the hen gathers both feet under her body in the nest and at rest', () => {
  for (const steps of [0, 3]) {
    const near = footPose(steps, false)
    const far = footPose(steps, true)
    assert.ok(Math.abs(near.footX - far.footX) < stride / 2)
    assert.equal(near.footY, footPose(0, false).footY)
    assert.equal(far.footY, footPose(0, true).footY)
  }
})

test('the hocks stay above the feet and the legs keep their lengths from flight through departure', () => {
  for (let frame = 0; frame < 285; frame++) {
    const pose = henPose(frame / 60, 0)
    for (const far of [false, true]) {
      const { kneeX, kneeY, hockX, hockY, footX, footY } = legPose(pose, far)
      assert.ok(hockY < footY)
      assert.ok(Math.abs(Math.hypot(kneeX - hockX, kneeY - hockY) - 119) < .001)
      assert.ok(Math.abs(Math.hypot(footX - hockX, footY - hockY) - 103) < .001)
    }
  }
})

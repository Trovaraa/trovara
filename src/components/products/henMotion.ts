import { makeWings } from './henWings.ts'

// The bird is rigged in a 700-unit frame. The floor is at the tips of the toes.
type Context = CanvasRenderingContext2D
const TAU = Math.PI * 2
const floor = 664
export const stride = 82
export const leaveNestAt = .44
export const returnToNestAt = .12

function progress(value: number, start: number, end: number) {
  return Math.max(0, Math.min(1, (value - start) / (end - start)))
}

export function ease(value: number, start: number, end: number) {
  const x = progress(value, start, end)
  return x * x * (3 - 2 * x)
}

// Each step has its own duration. Keep forward momentum across footfalls,
// braking only on the last step as the other foot comes underneath the bird.
function walk(t: number, first: number, second: number, last: number, entrySpeed = 0) {
  if (t <= 0) return 0
  if (t < first) {
    const x = t / first
    return x * x * (2 - x) + t * entrySpeed / stride * (1 - x) ** 2
  }
  if (t < second) return 1 + (t - first) / (second - first)
  const x = Math.min(1, (t - second) / (last - second))
  return 2 + x + x * x * (1 - x)
}

// One leg-powered hop, in the same plane and at the same scale as the walk.
export const takeoff = .22
export const touchdown = .5
export const walkStart = .57
// Horizontal travel in the push, airborne and braking phases.
const pushTravel = 23
const airTravel = 144
const brakeTravel = 18
const hopDistance = pushTravel + airTravel + brakeTravel
const stepSpeed = 150

function flutter(t: number) {
  const load = .13
  const push = progress(t, load, takeoff)
  const air = progress(t, takeoff, touchdown)
  const brake = progress(t, touchdown, walkStart)
  // Match vertical velocity across toe-off and contact. Knees straighten
  // under the body, then flex at the same speed as the end of the arc.
  const altitude = 300 * air * (1 - air)
  const dip = ease(t, 0, load) - push ** 2
  const impact = 1 - (1 - brake) ** 2 - ease(t, walkStart, .74)
  // The acceleration and braking ramps meet the constant airborne speed.
  const carry = stepSpeed * (walkStart - touchdown) * brake ** 2 * (1 - brake)
  const distance = pushTravel * (1 - push ** 2) + airTravel * (1 - air) + brakeTravel * (1 - brake) ** 2 + carry
  const tuck = ease(air, 0, .34) - ease(air, .42, .94)
  const spread = ease(t, .105, .21) - ease(t, .48, .64)
  const reach = ease(t, .01, .19) - ease(t, .35, .63)
  return { distance, altitude, dip, impact, tuck, spread, reach, air }
}

export function henPose(elapsed: number, position: number, returning = false) {
  const finish = walkStart + 3.65
  // On the way back, uncover the first pose while the enlarged egg recedes.
  const reset = returning && position < leaveNestAt
  const time = reset ? 0 : Math.min(finish, Math.max(elapsed, ease(position, .15, leaveNestAt) * finish))
  const flight = flutter(time)
  const ground = Math.max(0, time - walkStart)
  const pulse = (a: number, b: number, c: number, d: number) => ease(ground, a, b) - ease(ground, c, d)
  const approach = walk(ground, .29, .56, .92, stepSpeed) - 3
  const depart = walk(ground - 2.43, .32, .6, .97)
  // Look into the straw before bending the legs. Brace again just before
  // standing so the head leads the body out of the nest.
  const inspect = pulse(.16, .95, 1, 1.5) + .72 * pulse(1.95, 2.27, 2.34, 2.83)
  const glance = pulse(1.39, 1.55, 1.59, 1.79) + .75 * pulse(3.21, 3.38, 3.43, 3.65)
  const crouch = pulse(.87, 1.42, 2.08, 2.59)
  const settle = pulse(1.26, 1.43, 1.43, 1.63) + .6 * pulse(1.91, 2.08, 2.08, 2.28)
  const steps = approach + depart
  const phase = steps - Math.floor(steps)
  const lift = Math.sin(Math.PI * phase) ** 2
  const rock = Math.sin(phase * TAU)
  const breath = Math.sin(ground * 5.7)
  const hipY = 462 - 12 * lift + 14 * inspect + 169 * crouch + 9 * settle + 2.8 * breath
    + 48 * flight.dip + 38 * flight.impact
  const pitch = .018 * rock + .14 * inspect + .117 * crouch + .025 * settle
    + .071 * flight.dip + .035 * flight.tuck - .034 * flight.spread + .076 * flight.impact
  return {
    time, flight, steps, phase, lift, rock, breath, hipY, pitch, crouch, inspect, settle, glance,
    // The shell is already resting in the straw when the belly lifts.
    egg: ease(ground, 1.85, 2.03),
    blink: pulse(1.5, 1.56, 1.58, 1.65) + pulse(3.36, 3.41, 3.43, 3.5),
    done: reset || time >= finish,
  }
}

type Pose = ReturnType<typeof henPose>

// Place the last pair of prints closer together at both standing positions.
// Every swing connects two fixed points on the ground, including the first
// step after standing. Neither foot slides into place while bearing weight.
function footprint(step: number) {
  let close = 0
  if (step === -1 || step === 0) close = step === -1 ? 32 : -32
  if (step === 2 || step === 3) close = step === 2 ? 21 : -21
  return (step + .5) * stride + close
}

export function footPose(steps: number, far: boolean) {
  const cycle = steps / 2 + (far ? .5 : 0)
  const phase = cycle - Math.floor(cycle)
  const planted = Math.floor(cycle) * 2 - (far ? 1 : 0)
  const swing = ease(phase, .53, 1)
  const lift = Math.sin(swing * Math.PI)
  const hipX = far ? 344 : 319
  const from = footprint(planted)
  const to = footprint(planted + 2)
  const footX = 339 + (far ? -6 : 6) + from + (to - from) * swing - stride * steps
  // Lift the toes higher over the rim of the nest, then extend them to land.
  const footY = floor - 18 - (far ? 7 : 0) - (planted === -3 ? 79 : 61) * lift
  return { hipX, footX, footY, angle: lift * (.53 - .84 * swing) }
}

// A chicken's visible backward bend is the hock. The actual knee moves
// forward under the feathers as the bird crouches over planted feet.
export function legPose(pose: Pose, far: boolean) {
  const foot = footPose(pose.steps, far)
  const { distance, air, tuck } = pose.flight
  // Lock the toes to their prints during both the push and the catch.
  // The leading foot reaches for the straw as the other trails behind.
  const swing = ease(air, far ? .25 : .42, 1)
  foot.footX += distance - hopDistance * (1 - swing) - (far ? 19 : 23) * tuck
  foot.footY -= (far ? 52 : 41) * tuck
  if (!far) {
    // Let the front toes take the load a fraction before the rear pair.
    const delay = progress(pose.time, touchdown, touchdown + .035)
    foot.footY -= 18 * ease(air, .65, 1) * (1 - delay) ** 2
  }
  foot.angle += .27 * tuck - .16 * Math.sin(Math.PI * swing)
  const kneeX = foot.hipX + (far ? 20 : 70) * pose.crouch + 70 * pose.pitch
  const kneeY = Math.min(pose.hipY, 595)
  const dx = foot.footX - kneeX
  const dy = foot.footY - kneeY
  const d = Math.hypot(dx, dy)
  const upper = 119
  const lower = 103
  const along = (upper ** 2 - lower ** 2 + d ** 2) / (2 * d)
  const back = Math.sqrt(Math.max(0, upper ** 2 - along ** 2))
  const hockX = kneeX + (along * dx - back * dy) / d
  const hockY = kneeY + (along * dy + back * dx) / d
  return { ...foot, kneeX, kneeY, hockX, hockY }
}

export function makeHen(image: HTMLImageElement) {
  const flightWing = makeWings(image)
  // Overlap the feather tracts at the joints. The neck and skull have separate
  // pivots so the beak can stay level as the bird stretches her neck.
  const torso = new Path2D('M98 254 L190 190 L285 173 L387 207 Q425 213 465 216 L560 192 Q611 218 619 297 L655 371 L530 461 Q487 452 419 482 Q381 500 350 501 Q304 524 257 523 Q192 515 153 494 L78 487 L0 348 L0 302Z')
  const tail = new Path2D('M0 0 H204 L247 232 L206 291 L164 315 L106 367 L0 308Z')
  const neck = new Path2D('M438 233 Q466 212 461 177 L498 106 L531 82 L564 78 L594 99 Q614 196 594 255 L589 278 L560 254 L558 271 L531 245 L524 261 L501 235 L493 241 L456 244Z')
  const head = new Path2D('M440 0 H700 V170 H592 L573 158 L549 120 Q509 107 488 123 L440 130Z')
  const wing = new Path2D('M149 350 Q272 206 467 242 Q477 401 353 391 Q184 374 151 363Z')
  const flank = new Path2D('M134 359 Q180 330 210 321 Q251 284 309 299 Q385 271 427 321 Q474 399 384 400 Q332 429 285 402 Q232 417 202 391 Q132 388 134 359Z')
  const thigh = new Path2D('M196 464 Q225 390 309 419 Q346 446 318 481 C300 523 267 534 247 553 Q234 564 218 552 Q203 535 196 464Z')
  const shank = new Path2D('M223 543 Q236 522 255 541 L244 644 Q230 655 208 644Z')
  const toes = new Path2D('M170 683 L176 632 L207 631 Q232 617 244 635 L351 629 L349 687Z')

  function part(ctx: Context, mask: Path2D, ox: number, oy: number, x: number, y: number, angle: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.translate(-ox, -oy)
    ctx.clip(mask)
    ctx.drawImage(image, 0, 0, 700, 700)
    ctx.restore()
  }

  function shadow(ctx: Context, x: number, y: number, width: number, depth: number, opacity: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(width, depth)
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, 'rgba(63, 30, 6, ' + opacity + ')')
    gradient.addColorStop(1, 'rgba(63, 30, 6, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }

  function leg(ctx: Context, pose: Pose, far: boolean) {
    const { kneeX, kneeY, hockX, hockY, footX, footY, angle: toeAngle } = legPose(pose, far)
    const angle = Math.atan2(footY - hockY, footX - hockX) - Math.atan2(100, -12)
    ctx.save()
    if (!pose.flight.altitude) shadow(ctx, footX + 27, far ? 659 : 666, 102, 12, .48 * ease(footY, 575, 642))
    ctx.globalAlpha *= 1 - ease(pose.crouch, .77, .98)
    part(ctx, shank, 237, 541, hockX, hockY, angle)
    part(ctx, toes, 225, 642, footX, footY, toeAngle)
    part(ctx, thigh, 237, 546, hockX, hockY, Math.atan2(kneeY - hockY, kneeX - hockX) + 1.07)
    ctx.restore()
  }

  return function draw(ctx: Context, pose: Pose) {
    const { crouch, inspect, settle, phase, lift, rock, breath, hipY, pitch, blink, glance } = pose
    ctx.save()
    const { altitude, spread, reach, impact, dip } = pose.flight
    shadow(ctx, 326, 667, 260 + 49 * crouch + .5 * altitude, 22 + 37 * crouch + .22 * altitude,
      (.16 + .46 * crouch + .09 * (dip + impact)) * (1 - altitude / 116))
    ctx.translate(0, -altitude)
    leg(ctx, pose, true)
    leg(ctx, pose, false)
    ctx.translate(326, hipY)
    ctx.rotate(pitch)
    ctx.translate(-326, -451)
    if (spread) flightWing(ctx, spread, pose.time, true)
    part(ctx, tail, 170, 272, 170, 272, .042 * rock + .055 * crouch + .078 * settle - .043 * inspect
      - .19 * reach + .072 * impact)
    part(ctx, torso, 0, 0, 0, 0, 0)
    if (spread) {
      // Expose the softer flank under the raised wing.
      ctx.save()
      ctx.globalAlpha *= spread
      ctx.clip(flank)
      ctx.drawImage(image, 279, 581, 430, 149, 122, 275, 345, 150)
      ctx.restore()
    }
    if (spread < 1) {
      ctx.save()
      ctx.globalAlpha *= 1 - spread
      part(ctx, wing, 430, 290, 430, 290 + 7 * crouch, -.031 * rock - .037 * crouch + .064 * settle)
      ctx.restore()
    }
    if (spread) flightWing(ctx, spread, pose.time, false)

    // Hold the gaze briefly as the body moves past it, then reach forward.
    // The head counter-rotates at the top of the neck to stabilise the eye.
    const thrust = ease(phase, .3, .76) - phase
    const lean = .68 * thrust + .34 * inspect - .14 * crouch + .028 * breath + .34 * reach - .1 * impact
    // Stabilise the gaze as the breast rises up towards the head.
    const brace = 17 * reach + .36 * altitude - 7 * dip - 14 * impact
    ctx.translate(491, 216 + 10 * lift + 13 * crouch + 21 * inspect + brace)
    ctx.rotate(lean)
    ctx.translate(-491, -216)
    part(ctx, neck, 0, 0, 0, 0, 0)
    ctx.translate(512, 106)
    ctx.rotate(.53 * inspect + .09 * crouch + .14 * glance + .07 * settle - lean - pitch + .023 * breath + .06 * reach)
    ctx.translate(-512, -106)
    part(ctx, head, 0, 0, 0, 0, 0)
    if (blink > 0) {
      ctx.beginPath()
      ctx.ellipse(596, 90, 9.5, 9, 0, 0, TAU)
      ctx.clip()
      const lid = 100 - 19 * blink
      ctx.fillStyle = '#ba7046'
      ctx.fillRect(585, lid, 22, 21)
      ctx.fillStyle = '#582c1b'
      ctx.fillRect(585, lid, 22, 2)
    }
    ctx.restore()
  }
}

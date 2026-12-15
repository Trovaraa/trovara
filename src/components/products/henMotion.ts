// Coordinates are measured on the square hen cutout, in a 700-unit frame.
// The wing, neck, feathered thigh, shank and toes pivot independently.
type Context = CanvasRenderingContext2D
const TAU = Math.PI * 2
const floor = 664
export const stride = 152

export function ease(value: number, start: number, end: number) {
  const x = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return x * x * (3 - 2 * x)
}

// Measure the approach in strides within the illustration. Crossing the entire
// page made the wait depend on screen width and covered the title on replay.
const stepTime = .28
export const leaveNestAt = .44
export const returnToNestAt = .12

export function henPose(elapsed: number, position: number, approach: number, returning = false) {
  // On the way back, reveal the starting pose as the egg shrinks. Showing the
  // finished pose here would make the hen jump across the nest at replay.
  if (returning && position < leaveNestAt) {
    return { time: 0, steps: -approach, crouch: 0, inspect: 0, roll: 0, done: true }
  }
  const arrive = approach * stepTime
  const sit = arrive + .1
  const rise = sit + 1
  const finish = rise + 1.05
  // Small scrolls leave the walk alone. A quick jump to the egg still
  // finishes the action, even if the image has only just decoded.
  const time = Math.min(finish, Math.max(elapsed, ease(position, .15, leaveNestAt) * finish))
  const advance = Math.min(time / stepTime, approach) - approach
  const depart = 2 * ease(time, rise + .27, finish)
  return {
    time,
    steps: advance + depart + ease(position, .26, .64) * 5,
    crouch: ease(time, sit, sit + .44) - ease(time, rise, rise + .42),
    inspect: ease(time, arrive - .48, arrive) - ease(time, sit, sit + .3),
    roll: ease(time, sit + .72, rise + .62),
    done: time >= finish,
  }
}

// During stance the travel of the body and the offset of the toes cancel.
// The far foot is half a cycle ahead, with a brief double contact on landing.
export function footPose(steps: number, far: boolean) {
  const cycle = steps / 2 + (far ? .5 : 0)
  const phase = cycle - Math.floor(cycle)
  const swing = ease(phase, .54, 1)
  const lift = Math.sin(swing * Math.PI)
  const hipX = far ? 346 : 312
  const footX = hipX - 10 + stride * (2 * (swing - phase) + .54)
  const footY = floor - 18 - 54 * lift - (far ? 5 : 0)
  return { hipX, footX, footY, angle: lift * (.66 - .89 * swing) }
}

export function makeHen(image: HTMLImageElement) {
  const torso = new Path2D('M0 0 H382 L439 195 L517 189 L646 197 L700 390 L530 461 Q487 452 419 482 Q381 500 350 501 Q304 524 257 523 Q192 515 153 494 L78 487 L0 348Z')
  const neck = new Path2D('M428 0 H700 V267 L599 278 L560 254 L558 271 L531 245 L524 261 L501 235 L493 241 L456 211 L431 202Z')
  const wing = new Path2D('M154 350 Q272 206 467 242 Q477 401 353 391 Q214 377 154 362Z')
  const thigh = new Path2D('M204 468 Q228 403 300 425 Q346 446 318 481 C300 523 267 534 247 553 Q234 561 220 548 Q203 535 204 468Z')
  const shank = new Path2D('M218 535 Q242 520 259 541 L244 644 Q230 655 208 644Z')
  const toes = new Path2D('M170 683 L176 632 L207 631 Q232 617 244 635 L351 629 L349 687Z')

  // Only rotate and place the rigid parts. Their scale is fixed for the entire walk.
  function part(ctx: Context, mask: Path2D, ox: number, oy: number, x: number, y: number, angle: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.translate(-ox, -oy)
    ctx.clip(mask)
    ctx.drawImage(image, 0, 0, 700, 700)
    ctx.restore()
  }

  // Solve the two bone lengths in profile. The hock bends towards the tail.
  function leg(ctx: Context, steps: number, far: boolean, hipY: number, fold: number) {
    const { hipX, footX, footY, angle: toeAngle } = footPose(steps, far)
    const dx = footX - hipX
    const dy = footY - hipY
    const d = Math.hypot(dx, dy)
    const upper = 119
    const lower = 108
    const along = (upper ** 2 - lower ** 2 + d ** 2) / (2 * d)
    const back = Math.sqrt(Math.max(0, upper ** 2 - along ** 2))
    const kneeX = hipX + (along * dx - back * dy) / d
    const kneeY = hipY + (along * dy + back * dx) / d
    const angle = Math.atan2(footY - kneeY, footX - kneeX) - Math.atan2(100, -12)
    ctx.save()
    ctx.globalAlpha *= 1 - ease(fold, .56, .92)
    if (far) ctx.globalAlpha *= .95
    part(ctx, shank, 237, 541, kneeX, kneeY, angle)
    part(ctx, toes, 225, 642, footX, footY, toeAngle)
    part(ctx, thigh, 237, 546, kneeX, kneeY, Math.atan2(hipY - kneeY, hipX - kneeX) + 1.07)
    ctx.restore()
  }

  return function draw(ctx: Context, steps: number, crouch: number, look: number, time: number) {
    const phase = steps - Math.floor(steps)
    const bob = Math.sin(phase * TAU)
    const drop = 163 * crouch + 6 * bob + 2.1 * Math.sin(time * 3.5)
    const hipY = 451 + drop
    ctx.save()
    // A soft contact shadow travels with the feet until the straw covers it.
    const shadow = ctx.createRadialGradient(330, 671, 4, 330, 671, 247)
    shadow.addColorStop(0, 'rgba(63, 34, 8, .26)')
    shadow.addColorStop(1, 'rgba(63, 34, 8, 0)')
    ctx.save()
    ctx.translate(0, 671)
    ctx.scale(1, .085)
    ctx.translate(0, -671)
    ctx.fillStyle = shadow
    ctx.fillRect(80, 421, 500, 500)
    ctx.restore()
    ctx.beginPath()
    ctx.rect(-100, -100, 960, floor + 110)
    ctx.clip()
    leg(ctx, steps, true, hipY, crouch)
    leg(ctx, steps, false, hipY, crouch)
    ctx.translate(326, hipY)
    ctx.rotate(.018 * bob + .075 * crouch + .105 * look)
    ctx.translate(-326, -451)
    part(ctx, torso, 0, 0, 0, 0, 0)
    part(ctx, wing, 430, 290, 430, 290, -.032 * bob + .045 * crouch)
    // The head holds briefly in space, then darts ahead of the feet.
    const thrust = ease(phase, .49, .85) - phase
    const tilt = .25 * thrust + .22 * look + .023 * Math.sin(time * 5)
    part(ctx, neck, 526, 230, 526, 230 - 3 * bob, tilt)
    ctx.restore()
  }
}

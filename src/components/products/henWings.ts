type Context = CanvasRenderingContext2D

// The two strokes have different amplitudes. Delay the wrist and the tips
// behind the elbow so the wing flexes when the direction reverses.
function beat(time: number) {
  const pulse = (start: number, end: number) =>
    .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, (time - start) / (end - start))))
  return .88 * pulse(.095, .196) - 1.48 * pulse(.196, .282)
    + 1.58 * pulse(.282, .392) - 1.39 * pulse(.392, .5) + .41 * pulse(.5, .61)
}

export function makeWings(image: HTMLImageElement) {
  // Prepare the feather textures once. Use lighter outer tips like the
  // buff feathers on the tail, and darker edges where the vanes overlap.
  function feather(index: number) {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 80
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas unavailable')
    ctx.beginPath()
    ctx.moveTo(251, 42)
    ctx.bezierCurveTo(174, 9, 58, -8, 13, 16 + index)
    ctx.bezierCurveTo(-16, 33, 15, 57, 65, 63)
    ctx.quadraticCurveTo(132, 86, 251, 42)
    ctx.clip()
    ctx.drawImage(image, 243 + index * 53, 459 - index * 14, 213, 89, 0, 0, 256, 80)
    const tip = ctx.createLinearGradient(0, 30, 144, 50)
    tip.addColorStop(0, `rgba(255,224,184,${.61 - .07 * index})`)
    tip.addColorStop(.4, 'rgba(223,154,92,.16)')
    tip.addColorStop(1, 'rgba(48,14,4,.14)')
    ctx.fillStyle = tip
    ctx.fillRect(0, 0, 256, 80)
    const sheen = ctx.createLinearGradient(0, 5, 0, 75)
    sheen.addColorStop(0, 'rgba(255,215,169,.26)')
    sheen.addColorStop(.41, 'rgba(69,28,13,.08)')
    sheen.addColorStop(1, 'rgba(40,13,5,.48)')
    ctx.fillStyle = sheen
    ctx.fillRect(0, 0, 256, 80)
    ctx.strokeStyle = 'rgba(255,225,182,.34)'
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(9, 20)
    ctx.quadraticCurveTo(82, 47, 237, 42)
    ctx.stroke()
    return canvas
  }

  const feathers = Array.from({ length: 6 }, (_, index) => feather(index))
  const coverts = new Path2D('M198 303 Q254 228 415 237 Q469 242 465 309 Q458 374 378 369 Q321 392 296 361 Q261 382 248 353 Q203 365 208 337 Q175 339 198 303Z')
  const lengths = [175, 217, 231, 236, 234, 224, 220, 210, 192, 183, 181, 175, 172, 170, 161, 147, 130]
  return function wing(ctx: Context, spread: number, time: number, far: boolean) {
    const arm = beat(time)
    const wrist = beat(time - .014)
    const tip = beat(time - .029)
    // The span comes out of the picture plane. At mid-stroke the feathers
    // are almost edge on. At the top, the near wing obscures the far one.
    const side = far ? 1 : -1
    const span = (far ? .88 : 1) * spread
    const lift = (height: number) => (height + side * .085) * span
    const folding = Math.max(0, arm - tip)
    const elbowX = -97 + (11 + side * 18) * span
    const elbowY = 26 * (1 - spread) - 89 * lift(arm)
    const wristX = -148 + (116 + 62 * side - 56 * folding) * span
    const wristY = elbowY - 108 * lift(wrist)
    ctx.save()
    ctx.translate(far ? 405 : 418, far ? 281 : 296)
    ctx.globalAlpha *= Math.min(1, spread * 2)

    // Primaries radiate from the hand. The inner row runs along the
    // forearm, so its trailing edge stays attached right into the fold.
    for (let i = 0; i < lengths.length; i++) {
      const primary = Math.min(1, i / 9)
      const inner = Math.max(0, (i - 9) / 7)
      const x = wristX + (elbowX - wristX) * inner
      const y = wristY + (elbowY - wristY) * inner
      const angle = 1.48 - 1.19 * primary - .41 * inner
      const length = lengths[i] * (1 - .27 * folding)
      const dx = -114 * (1 - span) + span * (-length * Math.cos(angle) + side * 32 * (1 - primary) - 31 * folding)
      const dy = 36 * (1 - spread) - length * Math.sin(angle) * lift(tip)
      const width = 31 + 48 * Math.abs(lift(tip)) + 18 * inner
      const projected = Math.hypot(dx, dy)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.atan2(-dy, -dx))
      ctx.drawImage(feathers[i % 6], -projected, -width * .53, projected + 18, width)
      // Stagger the short overlying row to soften the join at the wrist.
      ctx.drawImage(feathers[5 - i % 3], -projected * .5, -width * .65, projected * .5 + 26, width * 1.16)
      ctx.restore()
    }
    // Shoulder and upper coverts follow the elbow independently of the tips.
    ctx.rotate(Math.atan2(-wristY, 32 - wristX))
    ctx.scale(.96 - .28 * span + .34 * Math.abs(wrist), .94 - .18 * span + .44 * Math.abs(arm))
    ctx.translate(-409, -296)
    ctx.clip(coverts)
    // Sample just inside the folded wing so its dark underside doesn't
    // cut a second line across the extended feathers.
    ctx.drawImage(image, 327, 380, 397, 179, 177, 229, 293, 155)
    ctx.restore()
  }
}

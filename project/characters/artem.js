/**
 * Main Character: ARTEM — Lead character for UBILART Builder 2D Animated Commercial.
 * Consistent design, proportions, colors, facial expressions, and seamless skeletal skinning
 * across every scene. Uses two-pass unified outline+fill rendering on hands & limbs
 * so wrists, palms, and all 5 fingers form one organic cartoon hand with zero gaps.
 */

import { clamp, lerp } from '../rigs/boneRig.js'

export const ARTEM_PALETTE = {
  outline: '#1B1630',
  skin: '#FFD7BE',
  skinShadow: '#F2BA99',
  blush: 'rgba(255, 122, 122, 0.36)',
  hair: '#36221E',
  hairShadow: '#241512',
  hairHighlight: '#613E36',
  hoodie: '#6D48F5',
  hoodieDark: '#5130CC',
  hoodieLight: '#896BFF',
  hoodieCuff: '#4527B5',
  accentCyan: '#70C0FA',
  pants: '#222842',
  pantsShadow: '#181D31',
  pocketLining: '#F4F6FB',
  pocketStroke: '#9AA4C7',
  shoeMain: '#FFFFFF',
  shoeAccent: '#6D48F5',
  shoeSole: '#DCE2F2',
}

/**
 * Draw a smooth tapered capsule between two points (x1,y1,r1) -> (x2,y2,r2).
 * Guarantees continuous silhouette across joints!
 */
export function traceTaperedCapsule(ctx, x1, y1, r1, x2, y2, r2) {
  const dx = x2 - x1
  const dy = y2 - y1
  const d = Math.hypot(dx, dy)
  if (d < 0.001) {
    ctx.arc(x1, y1, Math.max(r1, r2), 0, Math.PI * 2)
    return
  }
  const base = Math.atan2(dy, dx)
  const sinAlpha = clamp((r1 - r2) / d, -0.98, 0.98)
  const alpha = Math.asin(sinAlpha)
  const a1 = base + Math.PI / 2 - alpha
  const a2 = base - Math.PI / 2 + alpha

  ctx.arc(x1, y1, r1, a1, a2, false)
  ctx.arc(x2, y2, r2, a2, a1, false)
  ctx.closePath()
}

export function fillAndStrokeCapsule(ctx, x1, y1, r1, x2, y2, r2, fill, stroke, lineWidth = 3.2) {
  ctx.beginPath()
  traceTaperedCapsule(ctx, x1, y1, r1, x2, y2, r2)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lineWidth
    ctx.lineJoin = 'round'
    ctx.stroke()
  }
}

/**
 * Renders a complete arm: shoulder -> upperArm -> elbow -> forearm -> cuff -> wrist -> palm -> 5 fingers.
 * Two-pass rendering ensures zero internal seam lines at elbow or between palm and fingers!
 */
export function drawRiggedArm(ctx, arm, side, state = {}) {
  const P = ARTEM_PALETTE
  const { upperArm, forearm, hand, fingers } = arm
  const sx = upperArm.worldStart.x
  const sy = upperArm.worldStart.y
  const ex = upperArm.worldEnd.x
  const ey = upperArm.worldEnd.y
  const wx = forearm.worldEnd.x
  const wy = forearm.worldEnd.y

  const rShoulder = 17.5
  const rElbow = 14.5
  const rWrist = 11.5

  // 1)Unified sleeve outline pass (upperArm + forearm welded seamlessly at elbow)
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  const sleeveFill = side === 'L' && state.facing > 0.15 ? P.hoodieDark : P.hoodie

  // Pass A: Stroke outer silhouette of entire sleeve
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 6.8
  ctx.beginPath()
  traceTaperedCapsule(ctx, sx, sy, rShoulder, ex, ey, rElbow)
  ctx.stroke()
  ctx.beginPath()
  traceTaperedCapsule(ctx, ex, ey, rElbow, wx, wy, rWrist)
  ctx.stroke()

  // Pass B: Clean interior fill over both segments so elbow is 100% seamless
  ctx.fillStyle = sleeveFill
  ctx.beginPath()
  traceTaperedCapsule(ctx, sx, sy, rShoulder, ex, ey, rElbow)
  ctx.fill()
  ctx.beginPath()
  traceTaperedCapsule(ctx, ex, ey, rElbow, wx, wy, rWrist)
  ctx.fill()

  // Subtle elbow crease line when arm is bent significantly
  const bendAbs = Math.abs(forearm.angle)
  if (bendAbs > 0.45) {
    const midAng = upperArm.worldAngle + forearm.angle * 0.5 + (forearm.angle > 0 ? Math.PI / 2 : -Math.PI / 2)
    ctx.strokeStyle = 'rgba(27,22,48,0.35)'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(ex + Math.cos(midAng) * 2, ey + Math.sin(midAng) * 2)
    ctx.lineTo(ex + Math.cos(midAng) * 9, ey + Math.sin(midAng) * 9)
    ctx.stroke()
  }

  // Ribbed hoodie cuff right before wrist joint
  const faAng = forearm.worldAngle
  const cuffStartX = wx - Math.cos(faAng) * 11
  const cuffStartY = wy - Math.sin(faAng) * 11
  fillAndStrokeCapsule(ctx, cuffStartX, cuffStartY, 12.2, wx, wy, 11.0, P.hoodieCuff, P.outline, 3.0)

  // 2) Hand + 5 Articulated Fingers (welded directly to wrist wx, wy)
  drawHandWithFiveFingers(ctx, arm, side, state)

  ctx.restore()
}

export function drawHandWithFiveFingers(ctx, arm, side, state = {}) {
  const P = ARTEM_PALETTE
  const { hand, fingers } = arm
  const wx = hand.worldStart.x
  const wy = hand.worldStart.y
  const hx = hand.worldEnd.x
  const hy = hand.worldEnd.y
  const hAng = hand.worldAngle

  const palmCenterX = lerp(wx, hx, 0.56)
  const palmCenterY = lerp(wy, hy, 0.56)

  const fingerOrder = ['pinky', 'ring', 'middle', 'index', 'thumb']
  const radii = {
    thumb: [4.6, 3.9, 3.3],
    index: [4.1, 3.5, 3.0],
    middle: [4.2, 3.6, 3.0],
    ring: [4.0, 3.4, 2.9],
    pinky: [3.6, 3.1, 2.6],
  }

  const holdingPhone = state.propInHand === side && state.propType === 'phone'

  // PASS 1: Unified dark outline around wrist bridge + palm + all 5 fingers
  ctx.save()
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 5.6
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Wrist-to-palm bridge + rounded palm oval
  ctx.beginPath()
  traceTaperedCapsule(ctx, wx, wy, 8.2, palmCenterX, palmCenterY, 11.2)
  ctx.stroke()

  ctx.save()
  ctx.translate(palmCenterX, palmCenterY)
  ctx.rotate(hAng)
  ctx.beginPath()
  ctx.ellipse(2, 0, 12.2, 10.6, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // Stroke all 5 fingers (2 phalanges each)
  for (const id of fingerOrder) {
    const f = fingers[id]
    const [r0, r1, r2] = radii[id]
    ctx.beginPath()
    traceTaperedCapsule(ctx, f.p1.worldStart.x, f.p1.worldStart.y, r0, f.p1.worldEnd.x, f.p1.worldEnd.y, r1)
    ctx.stroke()
    ctx.beginPath()
    traceTaperedCapsule(ctx, f.p1.worldEnd.x, f.p1.worldEnd.y, r1, f.p2.worldEnd.x, f.p2.worldEnd.y, r2)
    ctx.stroke()
  }

  // PASS 2: Clean skin fill over wrist bridge + palm + fingers (eliminates ugly internal seam lines!)
  ctx.fillStyle = P.skin
  ctx.beginPath()
  traceTaperedCapsule(ctx, wx, wy, 8.2, palmCenterX, palmCenterY, 11.2)
  ctx.fill()

  ctx.save()
  ctx.translate(palmCenterX, palmCenterY)
  ctx.rotate(hAng)
  ctx.beginPath()
  ctx.ellipse(2, 0, 12.2, 10.6, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // If holding smartphone, draw smartphone nestled in palm BEFORE front finger tips wrap over it!
  if (holdingPhone) {
    for (const id of ['pinky', 'ring', 'middle', 'index']) {
      const f = fingers[id]
      const [r0, r1] = radii[id]
      ctx.fillStyle = P.skin
      ctx.beginPath()
      traceTaperedCapsule(ctx, f.p1.worldStart.x, f.p1.worldStart.y, r0, f.p1.worldEnd.x, f.p1.worldEnd.y, r1)
      ctx.fill()
    }
    drawSmartphoneInHand(ctx, palmCenterX, palmCenterY, hAng, state.phoneScreenGlow || false)
    // Wrap thumb & fingertips cleanly in front of phone bezel
    for (const id of ['pinky', 'ring', 'middle', 'index', 'thumb']) {
      const f = fingers[id]
      const [r0, r1, r2] = radii[id]
      if (id === 'thumb') {
        fillAndStrokeCapsule(ctx, f.p1.worldStart.x, f.p1.worldStart.y, r0, f.p1.worldEnd.x, f.p1.worldEnd.y, r1, P.skin, P.outline, 2.4)
      }
      fillAndStrokeCapsule(ctx, f.p1.worldEnd.x, f.p1.worldEnd.y, r1, f.p2.worldEnd.x, f.p2.worldEnd.y, r2, P.skin, P.outline, 2.4)
    }
  } else {
    // Standard clean skin fill for all 5 fingers + subtle separation crease between fingers
    for (const id of fingerOrder) {
      const f = fingers[id]
      const [r0, r1, r2] = radii[id]
      ctx.fillStyle = P.skin
      ctx.beginPath()
      traceTaperedCapsule(ctx, f.p1.worldStart.x, f.p1.worldStart.y, r0, f.p1.worldEnd.x, f.p1.worldEnd.y, r1)
      ctx.fill()
      ctx.beginPath()
      traceTaperedCapsule(ctx, f.p1.worldEnd.x, f.p1.worldEnd.y, r1, f.p2.worldEnd.x, f.p2.worldEnd.y, r2)
      ctx.fill()

      // Subtle inter-finger separation line so all 5 fingers read crisply even when close together
      if (id === 'thumb') {
        ctx.strokeStyle = P.skinShadow
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.arc(f.p1.worldStart.x, f.p1.worldStart.y, r0 + 0.5, hAng - 0.8, hAng + 0.8)
        ctx.stroke()
      }
    }
    // Delicate palm curve for cartoon expressiveness
    ctx.save()
    ctx.translate(palmCenterX, palmCenterY)
    ctx.rotate(hAng)
    ctx.strokeStyle = P.skinShadow
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(1, 1, 6.2, -0.5, 1.3)
    ctx.stroke()
    ctx.restore()
  }

  ctx.restore()
}

function drawSmartphoneInHand(ctx, x, y, handAng, glow = false) {
  ctx.save()
  ctx.translate(x + Math.cos(handAng) * 8, y + Math.sin(handAng) * 8)
  ctx.rotate(handAng + 0.35)
  if (glow) {
    ctx.shadowColor = 'rgba(112, 192, 250, 0.85)'
    ctx.shadowBlur = 22
  }
  ctx.fillStyle = '#141726'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.roundRect(-15, -34, 30, 56, 6)
  ctx.fill()
  ctx.stroke()
  ctx.shadowBlur = 0

  // Lit screen
  const grd = ctx.createLinearGradient(-12, -30, 12, 18)
  grd.addColorStop(0, glow ? '#7047EF' : '#2C3559')
  grd.addColorStop(1, glow ? '#38BDF8' : '#1D233B')
  ctx.fillStyle = grd
  ctx.beginPath()
  ctx.roundRect(-12, -29, 24, 46, 4)
  ctx.fill()

  // Tiny notification pill on screen
  if (glow) {
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.roundRect(-9, -21, 18, 8, 2.5)
    ctx.fill()
    ctx.fillStyle = '#22C55E'
    ctx.beginPath()
    ctx.roundRect(-9, -10, 18, 8, 2.5)
    ctx.fill()
  }
  ctx.restore()
}

/**
 * Renders a complete leg: hip -> thigh -> knee -> shin -> ankle -> sneaker with toe bend.
 */
export function drawRiggedLeg(ctx, leg, side, state = {}) {
  const P = ARTEM_PALETTE
  const { thigh, shin, foot, toe } = leg
  const hx = thigh.worldStart.x
  const hy = thigh.worldStart.y
  const kx = thigh.worldEnd.x
  const ky = thigh.worldEnd.y
  const ax = shin.worldEnd.x
  const ay = shin.worldEnd.y

  const pantColor = side === 'L' && state.facing > 0.1 ? P.pantsShadow : P.pants

  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  // Two-pass seamless trouser leg
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 6.8
  ctx.beginPath()
  traceTaperedCapsule(ctx, hx, hy, 20.5, kx, ky, 16.5)
  ctx.stroke()
  ctx.beginPath()
  traceTaperedCapsule(ctx, kx, ky, 16.5, ax, ay, 12.8)
  ctx.stroke()

  ctx.fillStyle = pantColor
  ctx.beginPath()
  traceTaperedCapsule(ctx, hx, hy, 20.5, kx, ky, 16.5)
  ctx.fill()
  ctx.beginPath()
  traceTaperedCapsule(ctx, kx, ky, 16.5, ax, ay, 12.8)
  ctx.fill()

  // Pant hem cuff
  const sAng = shin.worldAngle
  const hemX = ax - Math.cos(sAng) * 7
  const hemY = ay - Math.sin(sAng) * 7
  fillAndStrokeCapsule(ctx, hemX, hemY, 13.8, ax, ay, 13.2, P.pantsShadow, P.outline, 2.8)

  // Turnout pocket lining (for Scene 2!) attached to upper thigh hip side
  const pocketProgress = side === 'L' ? (state.pocketOutL || 0) : (state.pocketOutR || 0)
  if (pocketProgress > 0.02) {
    const pSide = side === 'L' ? -1 : 1
    const px = lerp(hx, kx, 0.24) + pSide * 17
    const py = lerp(hy, ky, 0.24)
    const drop = pocketProgress
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(pSide * (0.35 + 0.25 * Math.sin((state.time || 0) * 5)) + (state.pocketSwing || 0))
    ctx.scale(drop, drop)
    ctx.fillStyle = P.pocketLining
    ctx.strokeStyle = P.outline
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.moveTo(0, -6)
    ctx.bezierCurveTo(pSide * 26, -2, pSide * 34, 24, pSide * 18, 36)
    ctx.bezierCurveTo(pSide * 6, 42, -4, 24, 0, 8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    // Dashed stitch on turned-out pocket bag
    ctx.setLineDash([3, 3])
    ctx.strokeStyle = P.pocketStroke
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(pSide * 4, 0)
    ctx.quadraticCurveTo(pSide * 22, 16, pSide * 14, 30)
    ctx.stroke()
    ctx.restore()
  }

  // Stylish Cartoon Sneaker welded to ankle (ax, ay) -> foot.worldEnd -> toe
  const fAng = foot.worldAngle
  ctx.save()
  ctx.translate(ax, ay)
  ctx.rotate(fAng)

  // Sock bridge
  ctx.fillStyle = '#FFFFFF'
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 3.0
  ctx.beginPath()
  ctx.roundRect(-9, -8, 18, 16, 5)
  ctx.fill()
  ctx.stroke()

  // Sneaker body oriented forward along foot bone
  const flipFoot = Math.cos(fAng) < -0.2 ? -1 : 1
  ctx.scale(1, flipFoot < 0 ? -1 : 1)
  ctx.fillStyle = P.shoeMain
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.moveTo(-13, -4)
  ctx.lineTo(12, -6)
  ctx.quadraticCurveTo(38, -4, 42, 9)
  ctx.quadraticCurveTo(43, 16, 35, 17)
  ctx.lineTo(-12, 17)
  ctx.quadraticCurveTo(-16, 16, -15, 7)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Purple UBILART stripe on sneaker
  ctx.fillStyle = P.shoeAccent
  ctx.beginPath()
  ctx.moveTo(-4, 5)
  ctx.lineTo(18, 2)
  ctx.lineTo(15, 10)
  ctx.lineTo(-7, 11)
  ctx.closePath()
  ctx.fill()

  // Sole
  ctx.fillStyle = P.shoeSole
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.roundRect(-15, 12, 57, 6.5, 3)
  ctx.fill()
  ctx.stroke()

  ctx.restore()
  ctx.restore()
}

/**
 * Draws Pelvis + Torso Hoodie + Hood + Strings + Brand Bolt Emblem
 */
export function drawTorsoAndPelvis(ctx, bones, state = {}) {
  const P = ARTEM_PALETTE
  const { pelvis, spine, chest, neck } = bones

  const px = pelvis.worldStart.x
  const py = pelvis.worldStart.y
  const sx = spine.worldEnd.x
  const sy = spine.worldEnd.y
  const cx = chest.worldEnd.x
  const cy = chest.worldEnd.y

  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  // 1) Pelvis / Hip block of pants (connects both thighs seamlessly to torso!)
  const torsoTilt = chest.worldAngle + Math.PI / 2
  ctx.save()
  ctx.translate(px, py)
  ctx.rotate(torsoTilt * 0.5)
  ctx.fillStyle = P.pants
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 3.4
  ctx.beginPath()
  ctx.roundRect(-41, -18, 82, 36, 16)
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // 2) Hoodie torso (smooth organic taper from chest shoulders down to waist hem)
  const dirX = cx - px
  const dirY = cy - py
  const tAng = Math.atan2(dirY, dirX) // ~ -PI/2
  const perpX = -Math.sin(tAng)
  const perpY = Math.cos(tAng)

  const wBottom = 44
  const wMid = 46
  const wTop = 48

  // Hoodie back hood collar behind neck
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(tAng + Math.PI / 2)
  ctx.fillStyle = P.hoodieDark
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 3.4
  ctx.beginPath()
  ctx.ellipse(0, -2, 36, 15, 0, Math.PI, Math.PI * 2)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // Main hoodie silhouette
  ctx.fillStyle = P.hoodie
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.moveTo(px - perpX * wBottom, py - perpY * wBottom + 8)
  ctx.bezierCurveTo(
    sx - perpX * wMid, sy - perpY * wMid,
    cx - perpX * wTop, cy - perpY * wTop + 14,
    cx - perpX * 26, cy - perpY * 26 - 2
  )
  ctx.quadraticCurveTo(cx, cy + 6, cx + perpX * 26, cy + perpY * 26 - 2)
  ctx.bezierCurveTo(
    cx + perpX * wTop, cy + perpY * wTop + 14,
    sx + perpX * wMid, sy + perpY * wMid,
    px + perpX * wBottom, py + perpY * wBottom + 8
  )
  ctx.quadraticCurveTo(px, py + 15, px - perpX * wBottom, py - perpY * wBottom + 8)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Ribbed bottom waistband of hoodie
  ctx.fillStyle = P.hoodieCuff
  ctx.beginPath()
  ctx.moveTo(px - perpX * 43, py - perpY * 43 + 2)
  ctx.quadraticCurveTo(px, py + 9, px + perpX * 43, py + perpY * 43 + 2)
  ctx.lineTo(px + perpX * 42, py + perpY * 42 + 12)
  ctx.quadraticCurveTo(px, py + 18, px - perpX * 42, py - perpY * 42 + 12)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Kangaroo front pocket on hoodie
  const faceShift = (state.facing || 0) * 7
  const pocketX = lerp(px, cx, 0.30) + faceShift
  const pocketY = lerp(py, cy, 0.30)
  ctx.save()
  ctx.translate(pocketX, pocketY)
  ctx.rotate(tAng + Math.PI / 2)
  ctx.fillStyle = P.hoodieDark
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(-26, -12)
  ctx.lineTo(26, -12)
  ctx.lineTo(31, 12)
  ctx.quadraticCurveTo(0, 16, -31, 12)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Stylish U-shaped UBILART emblem on chest!
  ctx.translate(0, -44)
  ctx.fillStyle = P.accentCyan
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 2.0
  ctx.beginPath()
  ctx.roundRect(-13, -13, 26, 26, 7)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.moveTo(-6.5, -7)
  ctx.lineTo(-2.5, -7)
  ctx.lineTo(-2.5, 1.5)
  ctx.arc(0, 1.5, 2.5, Math.PI, 0, true)
  ctx.lineTo(2.5, -7)
  ctx.lineTo(6.5, -7)
  ctx.lineTo(6.5, 1.5)
  ctx.arc(0, 1.5, 6.5, 0, Math.PI, false)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // Hoodie drawstrings
  ctx.strokeStyle = P.accentCyan
  ctx.lineWidth = 3.0
  ctx.beginPath()
  ctx.moveTo(cx - 10 + faceShift * 0.6, cy + 5)
  ctx.quadraticCurveTo(cx - 12 + faceShift * 0.6, cy + 22, cx - 9 + faceShift * 0.6, cy + 31)
  ctx.moveTo(cx + 10 + faceShift * 0.6, cy + 5)
  ctx.quadraticCurveTo(cx + 12 + faceShift * 0.6, cy + 20, cx + 10 + faceShift * 0.6, cy + 29)
  ctx.stroke()

  // 3) Neck cylinder welded smoothly between chest top and head base
  fillAndStrokeCapsule(
    ctx,
    neck.worldStart.x,
    neck.worldStart.y + 4,
    12.5,
    neck.worldEnd.x,
    neck.worldEnd.y,
    11.5,
    P.skinShadow,
    P.outline,
    3.0
  )

  ctx.restore()
}

/**
 * Draws Expressive Cartoon Head, Hair, Ears, Brows, Eyes, Pupils, and Animated Mouth
 */
export function drawHeadAndFace(ctx, bones, state = {}) {
  const P = ARTEM_PALETTE
  const { neck, head } = bones
  const nx = neck.worldEnd.x
  const ny = neck.worldEnd.y
  const hAng = head.worldAngle + Math.PI / 2 // 0 when upright

  const facing = clamp(state.facing ?? 0.25, -1, 1) // -1 left, 0 front, +1 right 3/4
  const expr = state.expression || 'neutral'
  const blink = clamp(state.blink || 0, 0, 1)
  const mouthOpen = clamp(state.mouthOpen ?? 0.15, 0, 1)
  const smile = clamp(state.smile ?? 0.4, -1, 1) // +1 big grin, -1 sad frown
  const browLift = clamp(state.browLift ?? 0, -1, 1)
  const lookX = clamp(state.lookX ?? facing * 0.35, -1, 1)
  const lookY = clamp(state.lookY ?? 0, -1, 1)
  const hairBounce = state.hairBounce || 0

  ctx.save()
  ctx.translate(nx, ny)
  ctx.rotate(hAng)

  // Center of cranium is ~38px above neck top
  const hcX = facing * 4
  const hcY = -39

  // Back ear (on far side when turned, or both ears)
  const drawEar = (ex, ey, sideSign) => {
    ctx.save()
    ctx.translate(ex, ey)
    ctx.fillStyle = P.skin
    ctx.strokeStyle = P.outline
    ctx.lineWidth = 3.0
    ctx.beginPath()
    ctx.ellipse(0, 0, 8.5, 11.5, sideSign * 0.15, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = P.skinShadow
    ctx.lineWidth = 2.0
    ctx.beginPath()
    ctx.arc(sideSign * -1, 0, 4.5, -1.1, 1.3)
    ctx.stroke()
    ctx.restore()
  }

  if (facing >= -0.65) drawEar(hcX - 38 - facing * 4, hcY + 6, -1)
  if (facing <= 0.65) drawEar(hcX + 38 - facing * 4, hcY + 6, 1)

  // Back hair silhouette
  ctx.fillStyle = P.hairShadow
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 3.4
  ctx.beginPath()
  ctx.ellipse(hcX - facing * 3, hcY - 8, 43, 44, 0, Math.PI * 0.85, Math.PI * 2.15)
  ctx.fill()
  ctx.stroke()

  // Main Head Shape (appealing rounded cartoon jaw + cheek contour)
  ctx.fillStyle = P.skin
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 3.4
  ctx.beginPath()
  ctx.moveTo(hcX - 37, hcY - 8)
  ctx.bezierCurveTo(hcX - 39, hcY - 42, hcX + 39, hcY - 42, hcX + 37, hcY - 8)
  ctx.bezierCurveTo(hcX + 39, hcY + 24, hcX + 22 + facing * 4, hcY + 41, hcX + facing * 5, hcY + 42)
  ctx.bezierCurveTo(hcX - 22 + facing * 4, hcY + 41, hcX - 39, hcY + 24, hcX - 37, hcY - 8)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Face center shift for 3/4 turns (anatomical perspective without breaking symmetry!)
  const fx = hcX + facing * 9
  const fy = hcY + 3

  // Warm cheek blush
  ctx.fillStyle = P.blush
  ctx.beginPath()
  ctx.ellipse(fx - 22, fy + 13, 8.5, 4.8, 0, 0, Math.PI * 2)
  ctx.ellipse(fx + 22, fy + 13, 8.5, 4.8, 0, 0, Math.PI * 2)
  ctx.fill()

  // Eyes (Large expressive 2D cartoon eyes with iris + specular catchlights)
  const eyeSpacing = 15.5
  const eyeScaleL = clamp(1 - Math.max(0, facing) * 0.14, 0.78, 1.05)
  const eyeScaleR = clamp(1 - Math.max(0, -facing) * 0.14, 0.78, 1.05)
  const shockScale = expr === 'shock' || expr === 'surprise' ? 1.22 : 1.0

  const drawEye = (ex, ey, sx) => {
    const rx = 10.2 * sx * shockScale
    const ry = 11.8 * shockScale * (1 - blink * 0.92)
    ctx.save()
    ctx.translate(ex, ey)
    if (blink > 0.85) {
      // Happy or normal closed eyelid arc
      ctx.strokeStyle = P.outline
      ctx.lineWidth = 3.2
      ctx.lineCap = 'round'
      ctx.beginPath()
      if (smile > 0.55) {
        ctx.arc(0, 3, rx, Math.PI * 1.12, Math.PI * 1.88)
      } else {
        ctx.moveTo(-rx, 0)
        ctx.quadraticCurveTo(0, 4, rx, 0)
      }
      ctx.stroke()
      ctx.restore()
      return
    }

    // Sclera
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = P.outline
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Clip to sclera for pupil & eyelids
    ctx.beginPath()
    ctx.ellipse(0, 0, rx - 1, ry - 1, 0, 0, Math.PI * 2)
    ctx.clip()

    const pupilScale = expr === 'shock' ? 0.68 : expr === 'joy' ? 1.08 : 0.95
    const pxOff = lookX * 3.8
    const pyOff = lookY * 3.2

    // Iris
    ctx.fillStyle = '#4B35B8'
    ctx.beginPath()
    ctx.arc(pxOff, pyOff, 5.8 * pupilScale, 0, Math.PI * 2)
    ctx.fill()

    // Pupil
    ctx.fillStyle = '#141024'
    ctx.beginPath()
    ctx.arc(pxOff, pyOff, 3.4 * pupilScale, 0, Math.PI * 2)
    ctx.fill()

    // Star / double catchlights
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(pxOff - 2.1, pyOff - 2.3, 2.1, 0, Math.PI * 2)
    ctx.arc(pxOff + 1.9, pyOff + 1.8, 1.0, 0, Math.PI * 2)
    ctx.fill()

    // Sad or tired half-lid
    if (expr === 'sad' || smile < -0.35) {
      ctx.fillStyle = P.skinShadow
      ctx.beginPath()
      ctx.rect(-rx - 2, -ry - 2, (rx + 2) * 2, ry * 0.62)
      ctx.fill()
      ctx.strokeStyle = P.outline
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(-rx - 1, -ry * 0.38)
      ctx.lineTo(rx + 1, -ry * 0.38)
      ctx.stroke()
    }

    ctx.restore()
  }

  drawEye(fx - eyeSpacing, fy - 2, eyeScaleL)
  drawEye(fx + eyeSpacing, fy - 2, eyeScaleR)

  // Expressive Eyebrows
  const drawBrow = (bx, by, sideSign) => {
    ctx.save()
    ctx.translate(bx, by - browLift * 7.5)
    let tilt = 0
    if (expr === 'sad' || smile < -0.3) tilt = sideSign * 0.36
    else if (expr === 'shock' || expr === 'surprise') tilt = sideSign * 0.12
    else if (expr === 'determined') tilt = -sideSign * 0.24
    ctx.rotate(tilt)
    ctx.strokeStyle = P.hairShadow
    ctx.lineWidth = 4.4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-10, 1)
    ctx.quadraticCurveTo(0, -3.5, 10, 1)
    ctx.stroke()
    ctx.restore()
  }
  drawBrow(fx - eyeSpacing, fy - 18, -1)
  drawBrow(fx + eyeSpacing, fy - 18, 1)

  // Cute Cartoon Nose
  ctx.strokeStyle = P.outline
  ctx.fillStyle = P.skinShadow
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  const noseDir = facing >= -0.1 ? 1 : -1
  ctx.moveTo(fx + noseDir * 1, fy + 2)
  ctx.quadraticCurveTo(fx + noseDir * 6.5, fy + 8, fx + noseDir * 1.5, fy + 11.5)
  ctx.stroke()

  // Expressive Mouth (supports smile, big laugh, shock "O", sad wobble, speech phonemes)
  const mx = fx
  const my = fy + 22
  ctx.save()
  ctx.translate(mx, my)
  ctx.lineWidth = 2.8
  ctx.strokeStyle = P.outline
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  if (expr === 'shock' || (mouthOpen > 0.55 && smile < 0.15)) {
    // Comedy shocked "O" mouth!
    const ow = 9 + mouthOpen * 5
    const oh = 10 + mouthOpen * 9
    ctx.fillStyle = '#5B192B'
    ctx.beginPath()
    ctx.ellipse(0, 2, ow, oh, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    // Tongue
    ctx.fillStyle = '#FF7B89'
    ctx.beginPath()
    ctx.ellipse(0, oh * 0.55, ow * 0.65, oh * 0.38, 0, 0, Math.PI * 2)
    ctx.fill()
    // Upper teeth
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.roundRect(-ow * 0.65, -oh + 2, ow * 1.3, 5.5, 2)
    ctx.fill()
  } else if (mouthOpen > 0.22 && smile >= 0.15) {
    // Big joyful open grin / talking smile!
    const w = 14 + smile * 7
    const h = 8 + mouthOpen * 12
    ctx.fillStyle = '#5B192B'
    ctx.beginPath()
    ctx.moveTo(-w, -2)
    ctx.quadraticCurveTo(0, 2, w, -2)
    ctx.bezierCurveTo(w - 2, h + 4, -(w - 2), h + 4, -w, -2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // White teeth row
    ctx.save()
    ctx.clip()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(-w, -4, w * 2, 6.5)
    ctx.fillStyle = '#FF7B89'
    ctx.beginPath()
    ctx.ellipse(0, h, w * 0.65, 6.5, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    // Re-stroke lip outline cleanly
    ctx.beginPath()
    ctx.moveTo(-w, -2)
    ctx.quadraticCurveTo(0, 2, w, -2)
    ctx.bezierCurveTo(w - 2, h + 4, -(w - 2), h + 4, -w, -2)
    ctx.closePath()
    ctx.stroke()
  } else {
    // Closed smile or sad comedic frown
    const w = 11 + Math.abs(smile) * 5
    const curve = smile * 9.5
    ctx.beginPath()
    ctx.moveTo(-w, -curve * 0.25)
    ctx.quadraticCurveTo(0, curve, w, -curve * 0.25)
    ctx.stroke()
    if (smile < -0.4) {
      // Cute lower lip pout line
      ctx.lineWidth = 2.0
      ctx.strokeStyle = P.skinShadow
      ctx.beginPath()
      ctx.moveTo(-5, 5)
      ctx.quadraticCurveTo(0, 7, 5, 5)
      ctx.stroke()
    }
  }
  ctx.restore()

  // Sweat drop for shock / empty pockets comedy!
  if (state.sweatDrop) {
    const syOff = (state.sweatDrop % 1) * 14
    ctx.save()
    ctx.translate(hcX - 31, hcY - 16 + syOff)
    ctx.fillStyle = '#70C0FA'
    ctx.strokeStyle = P.outline
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(0, -9)
    ctx.bezierCurveTo(7, 0, 7, 9, 0, 9)
    ctx.bezierCurveTo(-7, 9, -7, 0, 0, -9)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Stylized Front Hair / Swooping Tuft (consistent silhouette + secondary motion bounce!)
  ctx.save()
  ctx.translate(hcX, hcY - 31)
  ctx.rotate(hairBounce * 0.12)
  ctx.fillStyle = P.hair
  ctx.strokeStyle = P.outline
  ctx.lineWidth = 3.4
  ctx.beginPath()
  ctx.moveTo(-39, 17)
  ctx.bezierCurveTo(-44, -8, -22, -22, 4, -20)
  ctx.bezierCurveTo(26, -24, 44, -8, 39, 16)
  // Stylish front hair waves
  ctx.bezierCurveTo(30, 5, 20, 4, 14, 11)
  ctx.bezierCurveTo(19, 1, 8, -3, -4, 9)
  ctx.bezierCurveTo(0, -1, -16, 1, -24, 12)
  ctx.bezierCurveTo(-29, 8, -35, 11, -39, 17)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Signature top cowlick tuft
  ctx.beginPath()
  ctx.moveTo(-4, -18)
  ctx.quadraticCurveTo(6, -34 - hairBounce * 6, 20, -24)
  ctx.quadraticCurveTo(10, -16, 4, -16)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Glossy hair highlight arc
  ctx.strokeStyle = P.hairHighlight
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-22, -4)
  ctx.quadraticCurveTo(-4, -13, 18, -6)
  ctx.stroke()
  ctx.restore()

  ctx.restore()
}

/**
 * Full Character Renderer: respects Z-ordering (back arm & back leg -> torso -> head -> front leg & front arm)
 * so arms NEVER clip awkwardly through the body!
 */
export function renderArtem(ctx, rig, state = {}) {
  const { bones } = rig
  const facing = state.facing ?? rig.facing ?? 0.25

  // Determine depth sorting based on facing so limbs layer naturally around the body
  const leftIsBack = facing >= 0

  ctx.save()

  // Ground contact shadow (unless disabled e.g. behind desk)
  if (state.drawShadow !== false) {
    const footY = Math.max(bones.legL.foot.worldStart.y, bones.legR.foot.worldStart.y) + 17
    const shadowY = state.groundY ?? footY
    const jumpLift = clamp((shadowY - footY) / 140, 0, 0.65)
    ctx.fillStyle = `rgba(18, 14, 38, ${(0.22 * (1 - jumpLift)).toFixed(3)})`
    ctx.beginPath()
    ctx.ellipse(rig.rootX, shadowY, 54 * (1 - jumpLift * 0.4), 11 * (1 - jumpLift * 0.4), 0, 0, Math.PI * 2)
    ctx.fill()
  }

  const drawArmSide = (side) => {
    const arm = side === 'L' ? bones.armL : bones.armR
    drawRiggedArm(ctx, arm, side, { ...state, facing })
  }
  const drawLegSide = (side) => {
    if (state.hideLegs) return
    const leg = side === 'L' ? bones.legL : bones.legR
    drawRiggedLeg(ctx, leg, side, { ...state, facing })
  }

  // Back arm (unless explicitly forced to front, e.g. both hands typing on desk in front of chest!)
  const bothArmsInFront = !!state.bothArmsFront
  if (!bothArmsInFront) {
    drawArmSide(leftIsBack ? 'L' : 'R')
  }

  // Back leg, then front leg, then torso (or torso over hip tops)
  drawLegSide(leftIsBack ? 'L' : 'R')
  drawLegSide(leftIsBack ? 'R' : 'L')

  // Torso & neck
  drawTorsoAndPelvis(ctx, bones, { ...state, facing })

  // Head & facial expressions
  drawHeadAndFace(ctx, bones, { ...state, facing })

  // Front arm(s)
  if (bothArmsInFront) {
    drawArmSide(leftIsBack ? 'L' : 'R')
    drawArmSide(leftIsBack ? 'R' : 'L')
  } else {
    drawArmSide(leftIsBack ? 'R' : 'L')
  }

  ctx.restore()
}

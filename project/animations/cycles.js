/**
 * Reusable Skeletal Animation Cycles for Artem (IK + FK driven) — Calibrated v2.
 * Verified anatomical bend directions:
 * - Screen coords (+X right, +Y down): downward limb has baseAngle ~ +PI/2.
 *   bendDir = +1 bends elbow/knee toward +X (RIGHT).
 *   bendDir = -1 bends elbow/knee toward -X (LEFT).
 * Therefore:
 * - Walking/running RIGHT (dir = +1): knees MUST bend RIGHT -> kneeDir = +1; elbows bend BACK (LEFT) -> elbowDir = +1? Wait:
 *   Let's verify: shoulder -> wrist downward (+PI/2): worldAngle1 = +PI/2 - bendDir * angleA.
 *   If bendDir = +1: worldAngle1 = +PI/2 - angleA (< PI/2 -> upperArm/thigh points DOWN-RIGHT, so elbow/knee is on the RIGHT!).
 *   If bendDir = -1: worldAngle1 = +PI/2 + angleA (> PI/2 -> upperArm/thigh points DOWN-LEFT, so elbow/knee is on the LEFT!).
 *   So:
 *   - Knee forward when facing RIGHT (dir = +1): knee on RIGHT -> kneeDir = +1!
 *   - Standing front stance: left knee slightly LEFT (kneeDir = -1), right knee slightly RIGHT (kneeDir = +1)!
 *   - Left arm elbow outward LEFT: elbow on LEFT -> elbowDir = -1!
 *   - Right arm elbow outward RIGHT: elbow on RIGHT -> elbowDir = +1!
 */

import { clamp, lerp, easeInOutCubic } from '../rigs/boneRig.js'

export function autoBlink(t, offset = 0.7) {
  const phase = (t + offset) % 3.4
  if (phase < 0.14) {
    return Math.sin((phase / 0.14) * Math.PI)
  }
  return 0
}

/**
 * 1. WALK CYCLE
 */
export function applyWalkCycle(rig, t, { rootX = 0, groundY = 780, speed = 1.9, dir = 1 } = {}) {
  const { bones } = rig
  const w = t * speed * Math.PI * 2
  const strideX = 44 * dir
  const liftH = 26

  const bob = Math.abs(Math.sin(w)) * -8
  const pelvisY = groundY - 177 + bob

  bones.pelvis.angle = -Math.PI / 2 + dir * 0.04
  bones.spine.angle = dir * 0.04 + Math.sin(w * 2) * 0.025
  bones.chest.angle = dir * 0.03
  bones.neck.angle = -dir * 0.03
  bones.head.angle = Math.sin(w * 2 - 0.4) * 0.04
  rig.update(rootX, pelvisY)

  for (const { side, ph } of [{ side: 'L', ph: w }, { side: 'R', ph: w + Math.PI }]) {
    const s = Math.sin(ph)
    const c = Math.cos(ph)
    const fx = rootX + (side === 'L' ? -8 : 8) + s * strideX
    const swingLift = Math.max(0, c) * liftH
    const fy = groundY - 17 - swingLift
    const footTilt = dir >= 0 ? (c > 0 ? c * 0.22 : s * 0.06) : Math.PI - (c > 0 ? c * 0.22 : -s * 0.06)
    // Knees bend FORWARD in travel direction (+1 when moving right, -1 when moving left)
    rig.solveLegIK(side, fx, fy, {
      kneeDir: dir >= 0 ? 1 : -1,
      footWorldAngle: dir >= 0 ? footTilt : Math.PI,
    })
  }

  // Arms swing opposite to legs; elbows bend backward (-dir) for natural human arm swing!
  const armSwingL = -Math.sin(w) * 34 * dir
  const armSwingR = Math.sin(w) * 34 * dir
  rig.solveArmIK('L', rootX - 38 + armSwingL, pelvisY + 4 + Math.abs(armSwingL) * 0.12, {
    elbowDir: dir >= 0 ? -1 : 1,
    wristOffset: 0.12 * dir,
  })
  rig.solveArmIK('R', rootX + 38 + armSwingR, pelvisY + 4 + Math.abs(armSwingR) * 0.12, {
    elbowDir: dir >= 0 ? -1 : 1,
    wristOffset: 0.12 * dir,
  })
  rig.setFingerPose('L', { curl: 0.35 })
  rig.setFingerPose('R', { curl: 0.35 })

  return {
    facing: dir * 0.45,
    groundY,
    expression: 'neutral',
    smile: 0.48,
    mouthOpen: 0.08,
    browLift: 0.1,
    blink: autoBlink(t),
    hairBounce: Math.sin(w * 2) * 0.55,
  }
}

/**
 * 2. RUN CYCLE
 */
export function applyRunCycle(rig, t, { rootX = 0, groundY = 780, speed = 3.4, dir = 1 } = {}) {
  const { bones } = rig
  const w = t * speed * Math.PI * 2
  const flight = Math.sin(w * 2) * 14
  const pelvisY = groundY - 172 - Math.abs(flight)

  bones.pelvis.angle = -Math.PI / 2 + dir * 0.17
  bones.spine.angle = dir * 0.10
  bones.chest.angle = dir * 0.07
  bones.neck.angle = -dir * 0.12
  bones.head.angle = -dir * 0.08 + Math.sin(w * 2) * 0.05
  rig.update(rootX, pelvisY)

  for (const { side, ph } of [{ side: 'L', ph: w }, { side: 'R', ph: w + Math.PI }]) {
    const s = Math.sin(ph)
    const c = Math.cos(ph)
    const fx = rootX + s * 62 * dir
    const fy = groundY - 17 - Math.max(0, c) * 44
    rig.solveLegIK(side, fx, fy, {
      kneeDir: dir >= 0 ? 1 : -1,
      footWorldAngle: dir >= 0 ? c * 0.28 : Math.PI - c * 0.28,
    })
  }

  // Energetic runner's bent elbows pointing backward (-dir)
  const pumpL = -Math.sin(w) * 44 * dir
  const pumpR = Math.sin(w) * 44 * dir
  rig.solveArmIK('L', rootX - 18 + pumpL, pelvisY - 34 - Math.sin(w) * 14, {
    elbowDir: dir >= 0 ? -1 : 1,
    wristOffset: 0.18 * dir,
  })
  rig.solveArmIK('R', rootX + 26 + pumpR, pelvisY - 34 + Math.sin(w) * 14, {
    elbowDir: dir >= 0 ? -1 : 1,
    wristOffset: 0.18 * dir,
  })
  rig.setFingerPose('L', { curl: 0.68 })
  rig.setFingerPose('R', { curl: 0.68 })

  return {
    facing: dir * 0.62,
    groundY,
    expression: 'determined',
    smile: 0.68,
    mouthOpen: 0.34,
    browLift: 0.35,
    blink: autoBlink(t, 0.2),
    hairBounce: -dir * 0.8 + Math.sin(w * 2) * 0.9,
  }
}

/**
 * 3. JOY / CELEBRATION CYCLE
 */
export function applyJoyCycle(rig, t, { rootX = 0, groundY = 780, intensity = 1.0, holdPhoneR = false } = {}) {
  const { bones } = rig
  const beat = t * 2.6 * Math.PI * 2
  const jumpWave = Math.max(0, Math.sin(beat))
  const squatWave = Math.min(0, Math.sin(beat))

  const lift = jumpWave * 40 * intensity
  const squat = squatWave * -10 * intensity
  const pelvisY = groundY - 178 - lift + squat
  const swayX = Math.sin(beat * 0.5) * 14 * intensity

  bones.pelvis.angle = -Math.PI / 2 + Math.sin(beat * 0.5) * 0.06
  bones.spine.angle = Math.sin(beat * 0.5) * 0.07
  bones.chest.angle = -0.04 * jumpWave
  bones.neck.angle = 0
  bones.head.angle = Math.sin(beat * 0.5) * 0.09
  rig.update(rootX + swayX, pelvisY)

  const footSpread = 27 + jumpWave * 14
  rig.solveLegIK('L', rootX + swayX * 0.3 - footSpread, groundY - 17 - lift * 0.68, {
    kneeDir: -1, // outward left!
    footWorldAngle: -0.15 * jumpWave,
  })
  rig.solveLegIK('R', rootX + swayX * 0.3 + footSpread, groundY - 17 - lift * 0.68, {
    kneeDir: 1, // outward right!
    footWorldAngle: 0.15 * jumpWave,
  })

  // Raised arms: baseAngle is ~ -PI/2 (upward).
  // For baseAngle = -PI/2: bendDir = +1 puts elbow at -PI/2 - angleA (LEFT), bendDir = -1 puts elbow at -PI/2 + angleA (RIGHT)!
  const armWave = Math.sin(beat) * 16
  rig.solveArmIK('L', rootX + swayX - 86 - armWave * 0.35, pelvisY - 166 - jumpWave * 18 + armWave, {
    elbowDir: 1, // outward left for upward arm!
    handWorldAngle: -Math.PI * 0.72,
  })
  if (holdPhoneR) {
    rig.solveArmIK('R', rootX + swayX + 82, pelvisY - 118 - jumpWave * 14 - armWave * 0.4, {
      elbowDir: -1, // outward right!
      handWorldAngle: -Math.PI * 0.35,
    })
    rig.setFingerPose('R', { curl: 0.56 })
  } else {
    rig.solveArmIK('R', rootX + swayX + 86 + armWave * 0.35, pelvisY - 166 - jumpWave * 18 - armWave, {
      elbowDir: -1, // outward right for upward arm!
      handWorldAngle: -Math.PI * 0.28,
    })
    rig.setFingerPose('R', { curl: 0.1, spread: 1.15, wavePhase: t * 10 })
  }
  rig.setFingerPose('L', { curl: 0.1, spread: 1.15, wavePhase: t * 10 })

  return {
    facing: Math.sin(beat * 0.5) * 0.2,
    groundY,
    expression: 'joy',
    smile: 0.95,
    mouthOpen: 0.55 + jumpWave * 0.25,
    browLift: 0.65,
    blink: jumpWave > 0.82 ? 0.95 : autoBlink(t),
    hairBounce: jumpWave * 1.1 - squatWave * 0.45,
    propInHand: holdPhoneR ? 'R' : null,
    propType: holdPhoneR ? 'phone' : null,
    phoneScreenGlow: holdPhoneR,
  }
}

/**
 * 4. SURPRISE / SHOCK REACTION CYCLE
 */
export function applySurpriseCycle(rig, t, { rootX = 0, groundY = 780, shockAmount = 1.0, seated = false } = {}) {
  const { bones } = rig
  const jolt = Math.sin(t * 16) * Math.exp(-t * 2.5) * 8 * shockAmount
  const basePelvisY = seated ? groundY - 125 : groundY - 179 - shockAmount * 5

  bones.pelvis.angle = -Math.PI / 2 - 0.04 * shockAmount
  bones.spine.angle = -0.06 * shockAmount
  bones.chest.angle = -0.04 * shockAmount
  bones.neck.angle = 0.03
  bones.head.angle = jolt * 0.02
  rig.update(rootX, basePelvisY + jolt * 0.5)

  rig.solveLegIK('L', rootX - 27, groundY - 17, { kneeDir: -1, footWorldAngle: 0 })
  rig.solveLegIK('R', rootX + 27, groundY - 17, { kneeDir: 1, footWorldAngle: 0 })

  // Hands framed wide around cheeks so face & wide eyes are 100% unobstructed!
  const headY = bones.neck.worldEnd.y - 20
  rig.solveArmIK('L', rootX - 68 - shockAmount * 6, headY + 14 + Math.sin(t * 9) * 3, {
    elbowDir: 1,
    handWorldAngle: -Math.PI * 0.58,
  })
  rig.solveArmIK('R', rootX + 68 + shockAmount * 6, headY + 14 - Math.sin(t * 9) * 3, {
    elbowDir: -1,
    handWorldAngle: -Math.PI * 0.42,
  })
  rig.setFingerPose('L', { curl: 0.05, spread: 1.25 })
  rig.setFingerPose('R', { curl: 0.05, spread: 1.25 })

  return {
    facing: 0.12,
    groundY,
    bothArmsFront: true,
    expression: 'shock',
    smile: -0.1,
    mouthOpen: clamp(0.75 * shockAmount, 0.3, 0.95),
    browLift: 0.9 * shockAmount,
    blink: 0,
    sweatDrop: shockAmount > 0.6 ? (t * 0.9) % 1 : 0,
    hairBounce: shockAmount * 0.9 + jolt * 0.08,
  }
}

/**
 * 5. DISAPPOINTMENT / SAD SLUMP CYCLE
 */
export function applyDisappointmentCycle(rig, t, { rootX = 0, groundY = 780, seated = false, scratchHead = false } = {}) {
  const { bones } = rig
  const sigh = Math.sin(t * 2.2) * 3.5
  const pelvisY = (seated ? groundY - 122 : groundY - 175) + sigh * 0.5

  bones.pelvis.angle = -Math.PI / 2 + 0.04
  bones.spine.angle = 0.10
  bones.chest.angle = 0.08
  bones.neck.angle = 0.12
  bones.head.angle = 0.12 + Math.sin(t * 1.8) * 0.04
  rig.update(rootX, pelvisY)

  rig.solveLegIK('L', rootX - 25, groundY - 17, { kneeDir: -1, footWorldAngle: 0 })
  rig.solveLegIK('R', rootX + 25, groundY - 17, { kneeDir: 1, footWorldAngle: 0 })

  // Left arm hanging down naturally with elbow outward left (-1)
  rig.solveArmIK('L', rootX - 52, pelvisY + 14 + sigh, {
    elbowDir: -1,
    handWorldAngle: Math.PI * 0.56,
  })
  rig.setFingerPose('L', { curl: 0.4 })

  if (scratchHead) {
    // Hand scratches SIDE/BACK of head cleanly WITHOUT covering eyes!
    const hx = bones.neck.worldEnd.x + 48
    const hy = bones.neck.worldEnd.y - 54 + Math.sin(t * 10) * 5
    rig.solveArmIK('R', hx, hy, {
      elbowDir: -1, // elbow out to the right!
      handWorldAngle: -Math.PI * 0.72,
    })
    rig.setFingerPose('R', { curl: 0.45, wavePhase: t * 10 })
  } else {
    rig.solveArmIK('R', rootX + 52, pelvisY + 14 + sigh, {
      elbowDir: 1,
      handWorldAngle: Math.PI * 0.44,
    })
    rig.setFingerPose('R', { curl: 0.4 })
  }

  return {
    facing: 0.12,
    groundY,
    expression: 'sad',
    smile: -0.75,
    mouthOpen: 0.08,
    browLift: -0.38,
    lookY: 0.42,
    blink: autoBlink(t, 1.4),
    sweatDrop: (t * 0.55) % 1,
    hairBounce: -0.35,
  }
}

/**
 * 6. TALKING & CONVERSATIONAL GESTURE CYCLE
 */
export function applyTalkCycle(rig, t, { rootX = 0, groundY = 780 } = {}) {
  const { bones } = rig
  const breath = Math.sin(t * 2.4) * 3
  const pelvisY = groundY - 178 + breath

  bones.pelvis.angle = -Math.PI / 2
  bones.spine.angle = Math.sin(t * 1.7) * 0.04
  bones.chest.angle = Math.sin(t * 1.7 + 0.5) * 0.04
  bones.neck.angle = 0
  bones.head.angle = Math.sin(t * 3.1) * 0.06
  rig.update(rootX, pelvisY)

  rig.solveLegIK('L', rootX - 25, groundY - 17, { kneeDir: -1, footWorldAngle: 0 })
  rig.solveLegIK('R', rootX + 25, groundY - 17, { kneeDir: 1, footWorldAngle: 0 })

  const g1 = Math.sin(t * 4.2) * 14
  const g2 = Math.cos(t * 3.6) * 14
  rig.solveArmIK('L', rootX - 68 - g1 * 0.4, pelvisY - 54 + g1, {
    elbowDir: -1,
    handWorldAngle: -0.45 + g1 * 0.01,
  })
  rig.solveArmIK('R', rootX + 70 + g2 * 0.4, pelvisY - 60 - g2, {
    elbowDir: 1,
    handWorldAngle: -2.65 + g2 * 0.01,
  })
  rig.setFingerPose('L', { curl: 0.2, spread: 1.1, wavePhase: t * 5 })
  rig.setFingerPose('R', { curl: 0.18, spread: 1.12, wavePhase: t * 5 + 1 })

  const syllable = Math.abs(Math.sin(t * 9.5)) * (0.45 + 0.55 * Math.max(0, Math.sin(t * 3.2)))

  return {
    facing: 0.2,
    groundY,
    bothArmsFront: true,
    expression: 'neutral',
    smile: 0.55,
    mouthOpen: clamp(syllable * 0.68, 0.06, 0.72),
    browLift: 0.2 + syllable * 0.25,
    blink: autoBlink(t),
    hairBounce: Math.sin(t * 3.1) * 0.25,
  }
}

/**
 * 7. COMPUTER WORK CYCLE (Natural seated posture: knees forward-right, elbows hanging comfortably DOWN to desk!)
 */
export function applyComputerWorkCycle(rig, t, {
  rootX = 420,
  deskY = 700,
  floorY = 890,
  facing = 0.42,
  mood = 'focused', // 'focused' | 'shock' | 'happy' | 'thumbsUp' | 'sad'
  typingSpeed = 12,
  urlTyping = false,
} = {}) {
  const { bones } = rig
  const bob = Math.sin(t * 3.2) * 2.2
  // Seated hip position so chest/shoulders sit naturally ~85px above deskY!
  const pelvisY = deskY + 34 + bob

  bones.pelvis.angle = -Math.PI / 2 + facing * 0.05
  bones.spine.angle = mood === 'sad' ? 0.14 : facing * 0.07
  bones.chest.angle = mood === 'sad' ? 0.10 : facing * 0.05
  bones.neck.angle = mood === 'sad' ? 0.12 : -facing * 0.04
  bones.head.angle = Math.sin(t * 2.1) * 0.035 + (mood === 'shock' ? -0.10 : mood === 'sad' ? 0.12 : 0)
  rig.update(rootX, pelvisY)

  // Seated legs: knees point FORWARD-RIGHT (kneeDir = +1)!
  rig.solveLegIK('L', rootX + 28, floorY - 17, { kneeDir: 1, footWorldAngle: 0 })
  rig.solveLegIK('R', rootX + 58, floorY - 17, { kneeDir: 1, footWorldAngle: 0 })

  const kbX = rootX + 64
  const kbY = deskY - 8
  const mouseX = rootX + 124 + Math.sin(t * 2.7) * 14
  const mouseY = deskY - 8 + Math.cos(t * 5.4) * 2

  if (mood === 'shock') {
    const headY = bones.neck.worldEnd.y - 20
    rig.solveArmIK('L', rootX - 62, headY + 18, { elbowDir: 1, handWorldAngle: -Math.PI * 0.58 })
    rig.solveArmIK('R', rootX + 68, headY + 16, { elbowDir: -1, handWorldAngle: -Math.PI * 0.42 })
    rig.setFingerPose('L', { curl: 0.05, spread: 1.25 })
    rig.setFingerPose('R', { curl: 0.05, spread: 1.25 })
  } else if (mood === 'sad') {
    // Chin/cheek rest & helpless palm — keeps both eyes 100% visible!
    rig.solveArmIK('L', rootX - 52, pelvisY - 6, { elbowDir: -1, handWorldAngle: Math.PI * 0.65 })
    rig.setFingerPose('L', { curl: 0.15, spread: 1.15 })
    rig.solveArmIK('R', kbX + 18, kbY, { elbowDir: -1, handWorldAngle: 0.08 })
    rig.setFingerPose('R', { curl: 0.38 })
  } else if (mood === 'thumbsUp') {
    // Elbows drop naturally DOWN (-1) while forearm reaches forward!
    rig.solveArmIK('L', kbX - 10, kbY, { elbowDir: -1, handWorldAngle: 0.08 })
    rig.setFingerPose('L', { curl: 0.38 })
    rig.solveArmIK('R', rootX + 92, deskY - 82 + Math.sin(t * 6) * 4, {
      elbowDir: 1,
      handWorldAngle: -0.08,
    })
    rig.setFingerPose('R', { curl: 0.9, thumbUp: 1.0 })
  } else {
    // IMPORTANT: For shoulder -> desk wrist (down-right, baseAngle ~ +0.7 rad),
    // bendDir = -1 places the elbow DOWN & BACK (natural human typing posture!), whereas +1 put elbow UP!
    const typeBounceL = Math.abs(Math.sin(t * typingSpeed)) * -5
    rig.solveArmIK('L', kbX - 12 + Math.sin(t * 4.1) * 6, kbY + typeBounceL, {
      elbowDir: -1,
      handWorldAngle: 0.08,
    })
    rig.setFingerPose('L', { curl: 0.42, wavePhase: t * typingSpeed * 1.4 })

    if (urlTyping) {
      const typeBounceR = Math.abs(Math.cos(t * typingSpeed)) * -5
      rig.solveArmIK('R', kbX + 30 + Math.cos(t * 4.7) * 6, kbY + typeBounceR, {
        elbowDir: -1,
        handWorldAngle: 0.06,
      })
      rig.setFingerPose('R', { curl: 0.42, wavePhase: t * typingSpeed * 1.4 + 1.5 })
    } else {
      rig.solveArmIK('R', mouseX, mouseY, {
        elbowDir: -1,
        handWorldAngle: 0.05,
      })
      rig.setFingerPose('R', { curl: 0.48, pointIndex: 0.35 })
    }
  }

  return {
    facing,
    groundY: floorY,
    drawShadow: false,
    bothArmsFront: mood === 'shock',
    expression: mood === 'shock' ? 'shock' : mood === 'sad' ? 'sad' : mood === 'happy' || mood === 'thumbsUp' ? 'joy' : 'neutral',
    smile: mood === 'shock' ? -0.15 : mood === 'sad' ? -0.68 : mood === 'happy' || mood === 'thumbsUp' ? 0.88 : 0.42,
    mouthOpen: mood === 'shock' ? 0.78 : mood === 'happy' ? 0.38 : 0.08,
    browLift: mood === 'shock' ? 0.88 : mood === 'sad' ? -0.35 : mood === 'happy' ? 0.45 : 0.12,
    lookX: mood === 'thumbsUp' ? 0.0 : 0.58,
    lookY: mood === 'thumbsUp' ? 0.0 : mood === 'sad' ? 0.3 : -0.06,
    blink: mood === 'shock' ? 0 : autoBlink(t),
    sweatDrop: mood === 'shock' || mood === 'sad' ? (t * 0.85) % 1 : 0,
    hairBounce: mood === 'shock' ? 0.85 : Math.sin(t * 3.2) * 0.18,
  }
}

/**
 * 8. PHONE USE CYCLE
 */
export function applyPhoneUseCycle(rig, t, {
  rootX = 620,
  groundY = 850,
  excitement = 0.3,
} = {}) {
  const { bones } = rig
  const bounce = excitement > 0.55 ? Math.abs(Math.sin(t * 8.5)) * -24 * (excitement - 0.35) : Math.sin(t * 2.5) * 2.5
  const pelvisY = groundY - 178 + bounce

  bones.pelvis.angle = -Math.PI / 2
  bones.spine.angle = -0.03 * excitement
  bones.chest.angle = 0.03
  bones.neck.angle = 0.05
  bones.head.angle = 0.07 - excitement * 0.08 + Math.sin(t * 7) * 0.04 * excitement
  rig.update(rootX, pelvisY)

  rig.solveLegIK('L', rootX - 27, groundY - 17 + bounce * 0.25, { kneeDir: -1, footWorldAngle: 0 })
  rig.solveLegIK('R', rootX + 27, groundY - 17 + bounce * 0.25, { kneeDir: 1, footWorldAngle: 0 })

  // Right hand holds smartphone out to the right with elbow naturally down-right
  const phoneX = rootX + 78
  const phoneY = pelvisY - 76 + Math.sin(t * 12) * 3 * excitement
  rig.solveArmIK('R', phoneX, phoneY, {
    elbowDir: -1,
    handWorldAngle: -0.55,
  })
  rig.setFingerPose('R', { curl: 0.58 })

  if (excitement < 0.4) {
    rig.solveArmIK('L', rootX - 52, pelvisY + 4, { elbowDir: -1, handWorldAngle: Math.PI * 0.55 })
    rig.setFingerPose('L', { curl: 0.32 })
  } else if (excitement < 0.72) {
    rig.solveArmIK('L', rootX - 66, bones.neck.worldEnd.y - 12, { elbowDir: 1, handWorldAngle: -Math.PI * 0.58 })
    rig.setFingerPose('L', { curl: 0.06, spread: 1.22 })
  } else {
    const pump = Math.sin(t * 9) * 16
    rig.solveArmIK('L', rootX - 82, pelvisY - 165 + pump, { elbowDir: 1, handWorldAngle: -Math.PI * 0.68 })
    rig.setFingerPose('L', { curl: 0.1, spread: 1.18, wavePhase: t * 10 })
  }

  const isShockBeat = excitement >= 0.35 && excitement < 0.68
  return {
    facing: 0.22,
    groundY,
    bothArmsFront: true,
    propInHand: 'R',
    propType: 'phone',
    phoneScreenGlow: true,
    expression: isShockBeat ? 'shock' : excitement >= 0.68 ? 'joy' : 'surprise',
    smile: isShockBeat ? 0.12 : lerp(0.35, 0.98, excitement),
    mouthOpen: clamp(0.25 + excitement * 0.6, 0.15, 0.88),
    browLift: clamp(0.35 + excitement * 0.62, 0.2, 0.95),
    lookX: 0.52,
    lookY: 0.22,
    blink: autoBlink(t, 0.4),
    hairBounce: excitement * 0.85,
  }
}

/**
 * 9. NATURAL IDLE & FRIENDLY WAVE CYCLE
 */
export function applyIdleHandsCycle(rig, t, { rootX = 0, groundY = 780, waveRight = false } = {}) {
  const { bones } = rig
  const breath = Math.sin(t * 2.2) * 3
  const pelvisY = groundY - 178 + breath

  bones.pelvis.angle = -Math.PI / 2
  bones.spine.angle = Math.sin(t * 1.4) * 0.025
  bones.chest.angle = Math.sin(t * 1.4 + 0.6) * 0.025
  bones.neck.angle = 0
  bones.head.angle = Math.sin(t * 1.6) * 0.04
  rig.update(rootX, pelvisY)

  rig.solveLegIK('L', rootX - 26, groundY - 17, { kneeDir: -1, footWorldAngle: 0 })
  rig.solveLegIK('R', rootX + 26, groundY - 17, { kneeDir: 1, footWorldAngle: 0 })

  rig.solveArmIK('L', rootX - 52 + Math.sin(t * 2.0) * 4, pelvisY + 6 + breath, {
    elbowDir: -1,
    handWorldAngle: Math.PI * 0.55,
  })
  rig.setFingerPose('L', { curl: 0.26, wavePhase: t * 2.2 })

  if (waveRight) {
    const wave = Math.sin(t * 7.5) * 22
    rig.solveArmIK('R', rootX + 86 + wave, pelvisY - 148 + Math.abs(wave) * 0.2, {
      elbowDir: -1,
      handWorldAngle: -Math.PI * 0.42 + wave * 0.015,
    })
    rig.setFingerPose('R', { curl: 0.08, spread: 1.18 })
  } else {
    rig.solveArmIK('R', rootX + 52 - Math.sin(t * 2.0) * 4, pelvisY + 6 + breath, {
      elbowDir: 1,
      handWorldAngle: Math.PI * 0.45,
    })
    rig.setFingerPose('R', { curl: 0.26, wavePhase: t * 2.2 + 1 })
  }

  return {
    facing: waveRight ? 0.08 : 0.18,
    groundY,
    expression: waveRight ? 'joy' : 'neutral',
    smile: waveRight ? 0.9 : 0.5,
    mouthOpen: waveRight ? 0.38 : 0.08,
    browLift: waveRight ? 0.42 : 0.12,
    blink: autoBlink(t),
    hairBounce: Math.sin(t * 2.2) * 0.2,
  }
}

/**
 * SCENE 2 SPECIAL: Comedic Pocket-Checking & Empty Pockets Sadness!
 */
export function applyCheckPocketsSequence(rig, localT, { rootX = 960, groundY = 855 } = {}) {
  const { bones } = rig
  const pL = clamp((localT - 0.55) / 0.35, 0, 1)
  const pR = clamp((localT - 1.95) / 0.35, 0, 1)
  const isSadPause = localT >= 2.9

  const slump = isSadPause ? clamp((localT - 2.9) / 0.45, 0, 1) : 0
  const pelvisY = groundY - 177 + slump * 7 + Math.sin(localT * 3) * 2

  let lean = 0
  if (localT < 1.4) lean = -0.07 * Math.sin((localT / 1.4) * Math.PI)
  else if (localT < 2.9) lean = 0.07 * Math.sin(((localT - 1.4) / 1.5) * Math.PI)

  bones.pelvis.angle = -Math.PI / 2 + lean * 0.35
  bones.spine.angle = lean + slump * 0.10
  bones.chest.angle = slump * 0.09
  bones.neck.angle = slump * 0.14
  bones.head.angle = (localT > 0.8 ? 0.15 : 0.04) + slump * 0.10
  rig.update(rootX, pelvisY)

  // Straight natural outward knee stance (-1 left, +1 right)!
  rig.solveLegIK('L', rootX - 27, groundY - 17, { kneeDir: -1, footWorldAngle: 0 })
  rig.solveLegIK('R', rootX + 27, groundY - 17, { kneeDir: 1, footWorldAngle: 0 })

  // Left arm (elbow outward left = -1)
  if (localT < 1.35) {
    const pull = Math.sin(clamp(localT / 1.1, 0, 1) * Math.PI)
    const lx = lerp(rootX - 42, rootX - 68, pull)
    const ly = lerp(pelvisY + 12, pelvisY - 18, pull)
    rig.solveArmIK('L', lx, ly, { elbowDir: -1, handWorldAngle: Math.PI * 0.65 })
    rig.setFingerPose('L', { curl: 0.65 - pL * 0.45 })
  } else {
    rig.solveArmIK('L', rootX - 72, pelvisY - 4 + slump * 12, {
      elbowDir: -1,
      handWorldAngle: Math.PI * 0.72,
    })
    rig.setFingerPose('L', { curl: 0.1, spread: 1.18 })
  }

  // Right arm (elbow outward right = +1)
  if (localT >= 1.35 && localT < 2.85) {
    const pull = Math.sin(clamp((localT - 1.35) / 1.2, 0, 1) * Math.PI)
    const rx = lerp(rootX + 42, rootX + 68, pull)
    const ry = lerp(pelvisY + 12, pelvisY - 18, pull)
    rig.solveArmIK('R', rx, ry, { elbowDir: 1, handWorldAngle: Math.PI * 0.35 })
    rig.setFingerPose('R', { curl: 0.65 - pR * 0.45 })
  } else if (localT < 1.35) {
    rig.solveArmIK('R', rootX + 52, pelvisY + 10, { elbowDir: 1, handWorldAngle: Math.PI * 0.44 })
    rig.setFingerPose('R', { curl: 0.35 })
  } else {
    rig.solveArmIK('R', rootX + 72, pelvisY - 4 + slump * 12, {
      elbowDir: 1,
      handWorldAngle: Math.PI * 0.28,
    })
    rig.setFingerPose('R', { curl: 0.1, spread: 1.18 })
  }

  return {
    facing: 0.03,
    groundY,
    time: localT,
    bothArmsFront: true,
    pocketOutL: pL,
    pocketOutR: pR,
    expression: isSadPause ? 'sad' : localT > 0.85 ? 'surprise' : 'neutral',
    smile: isSadPause ? -0.82 : localT > 0.85 ? -0.35 : 0.1,
    mouthOpen: isSadPause ? 0.06 : (localT > 0.85 && localT < 1.25) || (localT > 2.25 && localT < 2.65) ? 0.48 : 0.1,
    browLift: isSadPause ? -0.45 : 0.35,
    lookX: localT < 1.4 ? -0.25 : localT < 2.8 ? 0.25 : 0.0,
    lookY: 0.65,
    blink: autoBlink(localT, 0.2),
    sweatDrop: isSadPause ? ((localT - 2.9) * 0.7) % 1 : 0,
    hairBounce: -slump * 0.45,
  }
}

/**
 * SCENE 3 SPECIAL: Eureka Lightbulb Moment!
 */
export function applyEurekaPose(rig, localT, { rootX = 960, groundY = 855 } = {}) {
  const { bones } = rig
  const pop = easeInOutCubic(clamp(localT / 0.38, 0, 1))
  const hop = Math.sin(clamp(localT / 0.45, 0, 1) * Math.PI) * -22
  const pelvisY = groundY - 178 + hop + Math.sin(localT * 5) * 2.5

  bones.pelvis.angle = -Math.PI / 2
  bones.spine.angle = lerp(0.10, -0.04, pop)
  bones.chest.angle = lerp(0.08, -0.03, pop)
  bones.neck.angle = lerp(0.12, -0.02, pop)
  bones.head.angle = lerp(0.12, -0.05, pop)
  rig.update(rootX, pelvisY)

  rig.solveLegIK('L', rootX - 27, groundY - 17 + hop * 0.5, { kneeDir: -1, footWorldAngle: 0 })
  rig.solveLegIK('R', rootX + 27, groundY - 17 + hop * 0.5, { kneeDir: 1, footWorldAngle: 0 })

  // Left hand confidently on left hip, elbow outward left (-1) — never crossing torso!
  rig.solveArmIK('L', rootX - 46, pelvisY - 12, { elbowDir: -1, handWorldAngle: 0.72 })
  rig.setFingerPose('L', { curl: 0.62 })

  // Right hand raised with crisp index finger pointing straight up!
  const rx = lerp(rootX + 68, rootX + 82, pop)
  const ry = lerp(pelvisY - 8, pelvisY - 148, pop)
  rig.solveArmIK('R', rx, ry, {
    elbowDir: -1, // outward right for raised arm
    handWorldAngle: -Math.PI / 2,
  })
  rig.setFingerPose('R', { curl: 0.92, pointIndex: 1.0 })

  return {
    facing: 0.1,
    groundY,
    bothArmsFront: true,
    pocketOutL: clamp(1 - localT * 2.2, 0, 1),
    pocketOutR: clamp(1 - localT * 2.2, 0, 1),
    expression: pop < 0.35 ? 'surprise' : 'joy',
    smile: lerp(-0.7, 0.92, pop),
    mouthOpen: lerp(0.1, 0.58, pop),
    browLift: lerp(-0.4, 0.85, pop),
    lookX: 0.08,
    lookY: -0.25,
    blink: autoBlink(localT, 0.9),
    hairBounce: pop * 0.95,
  }
}

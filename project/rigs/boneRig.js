/**
 * Hierarchical 2D Bone Rig + Analytical 2-Bone IK / FK Solver
 * Ensures zero detached limbs, anatomical joint limits, and exact parent-child kinematics.
 */

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

export function lerp(a, b, t) {
  return a + (b - a) * t
}

export function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI
  return a + diff * t
}

export function easeInOutCubic(t) {
  const x = clamp(t, 0, 1)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

export function easeOutBack(t, s = 1.55) {
  const x = clamp(t, 0, 1) - 1
  return 1 + x * x * ((s + 1) * x + s)
}

export function easeOutElastic(t) {
  const x = clamp(t, 0, 1)
  if (x === 0 || x === 1) return x
  return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1
}

export class Bone {
  constructor(name, { parent = null, length = 0, localX = 0, localY = 0, angle = 0, minAngle = -Math.PI, maxAngle = Math.PI } = {}) {
    this.name = name
    this.parent = parent
    this.children = []
    this.length = length
    this.localX = localX
    this.localY = localY
    this.angle = angle
    this.minAngle = minAngle
    this.maxAngle = maxAngle

    // Computed world space coordinates
    this.worldStart = { x: 0, y: 0 }
    this.worldEnd = { x: 0, y: 0 }
    this.worldAngle = 0

    if (parent) parent.children.push(this)
  }

  updateWorld(rootX = 0, rootY = 0, rootScaleX = 1) {
    if (!this.parent) {
      this.worldStart.x = rootX + this.localX * rootScaleX
      this.worldStart.y = rootY + this.localY
      this.worldAngle = this.angle
    } else {
      // Attach either to parent's end (default when localX=0, localY=0) or local offset in parent's frame
      const base = this.useParentStart ? this.parent.worldStart : this.parent.worldEnd
      const ca = Math.cos(this.parent.worldAngle)
      const sa = Math.sin(this.parent.worldAngle)
      this.worldStart.x = base.x + this.localX * ca - this.localY * sa
      this.worldStart.y = base.y + this.localX * sa + this.localY * ca
      const clamped = clamp(this.angle, this.minAngle, this.maxAngle)
      this.worldAngle = this.parent.worldAngle + clamped
    }

    this.worldEnd.x = this.worldStart.x + Math.cos(this.worldAngle) * this.length
    this.worldEnd.y = this.worldStart.y + Math.sin(this.worldAngle) * this.length

    for (const child of this.children) {
      child.updateWorld(rootX, rootY, rootScaleX)
    }
  }
}

/**
 * Analytical 2-Bone IK solver in world space.
 * Computes exact shoulder/hip and elbow/knee angles so bone2.worldEnd reaches target (tx, ty)
 * without ever stretching or detaching joints, respecting bend direction (bendDir: +1 or -1).
 */
export function solveTwoBoneIK(bone1, bone2, tx, ty, bendDir = 1) {
  // Ensure bone1.worldStart is current from its parent
  const sx = bone1.worldStart.x
  const sy = bone1.worldStart.y
  const L1 = bone1.length
  const L2 = bone2.length

  const dx = tx - sx
  const dy = ty - sy
  const rawDist = Math.hypot(dx, dy)

  // Soft clamp reach so elbow/knee never hyper-extends or collapses to 0
  const minDist = Math.abs(L1 - L2) + 12
  const maxDist = (L1 + L2) * 0.985
  const dist = clamp(rawDist, minDist, maxDist)

  const baseAngle = Math.atan2(dy, dx)

  // Law of cosines for triangle (L1, L2, dist)
  const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1)
  const angleA = Math.acos(cosA)

  const cosB = clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1)
  const interiorB = Math.acos(cosB)

  const worldAngle1 = baseAngle - bendDir * angleA
  const localAngle2 = bendDir * (Math.PI - interiorB)

  const parentWorldAngle = bone1.parent ? bone1.parent.worldAngle : 0
  bone1.angle = normalizeAngle(worldAngle1 - parentWorldAngle)
  bone2.angle = normalizeAngle(localAngle2)

  // Re-propagate world transforms down this limb chain immediately
  bone1.updateWorld()
}

export function normalizeAngle(a) {
  let r = a
  while (r > Math.PI) r -= Math.PI * 2
  while (r < -Math.PI) r += Math.PI * 2
  return r
}

/**
 * Complete Humanoid 2D Character Skeleton with full hierarchy required by spec:
 * pelvis -> spine -> chest -> neck -> head
 * chest -> shoulder_L/R -> upperArm_L/R -> forearm_L/R -> wrist_L/R -> hand_L/R -> 5 fingers (2 phalanges each)
 * pelvis -> hip_L/R -> thigh_L/R -> shin_L/R -> ankle_L/R -> foot_L/R -> toe_L/R
 */
export function createCharacterSkeleton(proportions = {}) {
  const P = {
    spineLen: 58,
    chestLen: 56,
    neckLen: 20,
    headLen: 76,
    shoulderX: 40, // lateral offset from chest top
    shoulderY: -8,
    upperArmLen: 68,
    forearmLen: 62,
    handLen: 22,
    hipX: 22,
    thighLen: 82,
    shinLen: 80,
    footLen: 38,
    ...proportions,
  }

  const pelvis = new Bone('pelvis', { length: 0, angle: -Math.PI / 2 }) // points straight up (-90 deg)
  const spine = new Bone('spine', { parent: pelvis, length: P.spineLen, angle: 0, minAngle: -0.55, maxAngle: 0.55 })
  const chest = new Bone('chest', { parent: spine, length: P.chestLen, angle: 0, minAngle: -0.5, maxAngle: 0.5 })
  const neck = new Bone('neck', { parent: chest, length: P.neckLen, angle: 0, minAngle: -0.5, maxAngle: 0.5 })
  const head = new Bone('head', { parent: neck, length: P.headLen, angle: 0, minAngle: -0.65, maxAngle: 0.65 })

  function makeArm(side) {
    const sign = side === 'L' ? -1 : 1
    // Shoulder clavicle offset from top of chest
    const shoulder = new Bone(`shoulder_${side}`, {
      parent: chest,
      length: 0,
      localX: -8, // slightly below neck base along chest axis
      localY: sign * P.shoulderX, // perpendicular to upward chest bone -> left/right!
      angle: Math.PI, // default pointing downward (+Y in world when chest is -PI/2 -> +PI = +PI/2)
      minAngle: -Math.PI,
      maxAngle: Math.PI,
    })
    const upperArm = new Bone(`upperArm_${side}`, {
      parent: shoulder,
      length: P.upperArmLen,
      angle: sign * 0.12,
      minAngle: -Math.PI,
      maxAngle: Math.PI,
    })
    const forearm = new Bone(`forearm_${side}`, {
      parent: upperArm,
      length: P.forearmLen,
      angle: 0,
      minAngle: -2.65,
      maxAngle: 2.65,
    })
    const wrist = new Bone(`wrist_${side}`, {
      parent: forearm,
      length: 0,
      angle: 0,
      minAngle: -1.15,
      maxAngle: 1.15,
    })
    const hand = new Bone(`hand_${side}`, {
      parent: wrist,
      length: P.handLen,
      angle: 0,
      minAngle: -1.1,
      maxAngle: 1.1,
    })

    // 5 articulated fingers attached directly to the hand bone (thumb + 4 fingers)
    const fingerSpecs = [
      { id: 'thumb', baseX: 5, baseY: sign * -10, baseAng: sign * -0.68, l1: 11, l2: 9 },
      { id: 'index', baseX: P.handLen - 2, baseY: sign * -7.5, baseAng: sign * -0.16, l1: 12, l2: 9 },
      { id: 'middle', baseX: P.handLen, baseY: sign * -2.2, baseAng: sign * -0.04, l1: 13.5, l2: 9.5 },
      { id: 'ring', baseX: P.handLen - 1.5, baseY: sign * 3.0, baseAng: sign * 0.08, l1: 12, l2: 8.5 },
      { id: 'pinky', baseX: P.handLen - 4, baseY: sign * 7.5, baseAng: sign * 0.2, l1: 9.5, l2: 7 },
    ]
    const fingers = {}
    for (const f of fingerSpecs) {
      const p1 = new Bone(`${f.id}1_${side}`, {
        parent: hand,
        length: f.l1,
        localX: f.baseX,
        localY: f.baseY,
        angle: f.baseAng,
        minAngle: -1.6,
        maxAngle: 1.6,
      })
      p1.useParentStart = true
      const p2 = new Bone(`${f.id}2_${side}`, {
        parent: p1,
        length: f.l2,
        angle: 0,
        minAngle: -1.6,
        maxAngle: 1.6,
      })
      fingers[f.id] = { p1, p2, baseAng: f.baseAng, sign }
    }

    return { shoulder, upperArm, forearm, wrist, hand, fingers }
  }

  function makeLeg(side) {
    const sign = side === 'L' ? -1 : 1
    const hip = new Bone(`hip_${side}`, {
      parent: pelvis,
      length: 0,
      localX: -6,
      localY: sign * P.hipX,
      angle: Math.PI, // points downward (+PI/2 in world)
    })
    hip.useParentStart = true
    const thigh = new Bone(`thigh_${side}`, {
      parent: hip,
      length: P.thighLen,
      angle: 0,
      minAngle: -2.2,
      maxAngle: 2.2,
    })
    const shin = new Bone(`shin_${side}`, {
      parent: thigh,
      length: P.shinLen,
      angle: 0,
      minAngle: -2.5,
      maxAngle: 2.5,
    })
    const ankle = new Bone(`ankle_${side}`, {
      parent: shin,
      length: 0,
      angle: 0,
      minAngle: -1.2,
      maxAngle: 1.2,
    })
    const foot = new Bone(`foot_${side}`, {
      parent: ankle,
      length: P.footLen,
      angle: -Math.PI / 2, // horizontal foot forward
      minAngle: -2.4,
      maxAngle: 2.4,
    })
    const toe = new Bone(`toe_${side}`, {
      parent: foot,
      length: 14,
      angle: 0,
      minAngle: -0.9,
      maxAngle: 0.9,
    })
    return { hip, thigh, shin, ankle, foot, toe }
  }

  const armL = makeArm('L')
  const armR = makeArm('R')
  const legL = makeLeg('L')
  const legR = makeLeg('R')

  const bones = {
    pelvis,
    spine,
    chest,
    neck,
    head,
    armL,
    armR,
    legL,
    legR,
    proportions: P,
  }

  return {
    bones,
    rootX: 0,
    rootY: 0,
    facing: 1, // +1 looking slightly right, -1 looking slightly left, 0 front

    update(rootX = this.rootX, rootY = this.rootY) {
      this.rootX = rootX
      this.rootY = rootY
      pelvis.updateWorld(rootX, rootY, 1)
    },

    /**
     * Curl fingers naturally (curl = 0 open relaxed hand, 1 closed fist, 0.45 typing/holding)
     */
    setFingerPose(side, { curl = 0.22, spread = 1.0, pointIndex = 0, thumbUp = 0, wavePhase = null } = {}) {
      const arm = side === 'L' ? armL : armR
      const sign = side === 'L' ? -1 : 1
      const order = ['thumb', 'index', 'middle', 'ring', 'pinky']
      order.forEach((id, idx) => {
        const f = arm.fingers[id]
        let c = curl
        if (wavePhase !== null && id !== 'thumb') {
          c = clamp(curl + 0.32 * Math.sin(wavePhase + idx * 0.9), 0.05, 0.95)
        }
        if (id === 'index' && pointIndex > 0) {
          f.p1.angle = lerp(f.baseAng * spread, 0, pointIndex)
          f.p2.angle = lerp(sign * 0.4 * c, 0, pointIndex)
          return
        }
        if (id === 'thumb') {
          if (thumbUp > 0) {
            f.p1.angle = lerp(f.baseAng * spread + sign * c * 0.45, sign * -1.35, thumbUp)
            f.p2.angle = lerp(sign * c * 0.5, sign * -0.1, thumbUp)
          } else {
            f.p1.angle = f.baseAng * spread + sign * c * 0.55
            f.p2.angle = sign * c * 0.65
          }
        } else {
          // Fingers curl inward toward palm center
          const inward = sign * (0.35 + idx * 0.06) * c
          f.p1.angle = f.baseAng * spread + inward * 0.55
          f.p2.angle = inward * 0.85
        }
      })
      arm.hand.updateWorld()
    },

    /**
     * Solve arm IK so wrist reaches (tx, ty), with anatomical elbow bend direction
     * and hand world orientation `handWorldAngle` (or natural follow-through if null).
     */
    solveArmIK(side, tx, ty, { elbowDir = side === 'L' ? 1 : -1, handWorldAngle = null, wristOffset = 0 } = {}) {
      const arm = side === 'L' ? armL : armR
      solveTwoBoneIK(arm.upperArm, arm.forearm, tx, ty, elbowDir)
      if (handWorldAngle !== null) {
        arm.wrist.angle = clamp(normalizeAngle(handWorldAngle - arm.forearm.worldAngle), -1.1, 1.1)
      } else {
        arm.wrist.angle = clamp(wristOffset, -1.0, 1.0)
      }
      arm.wrist.updateWorld()
    },

    /**
     * Solve leg IK so ankle reaches (tx, ty) with anatomical knee bend direction
     * and foot world orientation `footWorldAngle` (0 = flat horizontal right, PI = left).
     */
    solveLegIK(side, tx, ty, { kneeDir = 1, footWorldAngle = 0, toeAngle = 0 } = {}) {
      const leg = side === 'L' ? legL : legR
      solveTwoBoneIK(leg.thigh, leg.shin, tx, ty, kneeDir)
      leg.ankle.angle = 0
      leg.foot.angle = normalizeAngle(footWorldAngle - leg.shin.worldAngle)
      leg.toe.angle = toeAngle
      leg.ankle.updateWorld()
    },
  }
}

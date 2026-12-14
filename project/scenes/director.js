/**
 * Master Director Timeline (0.0s – 44.0s)
 * Connects all 7 scenes + smooth scene transitions.
 */

import { createCharacterSkeleton } from '../rigs/boneRig.js'
import { renderScene1 } from './scene1_expensive.js'
import { renderScene2 } from './scene2_pockets.js'
import { renderScene3 } from './scene3_eureka.js'
import { renderScene4 } from './scene4_builder.js'
import { renderScene5 } from './scene5_publish.js'
import { renderScene6 } from './scene6_results.js'
import { renderScene7 } from './scene7_finale.js'
import { drawDiagonalWipeTransition } from '../effects/fx.js'
import { clamp } from '../rigs/boneRig.js'

export const TOTAL_DURATION = 44.0

export const SCENE_BOUNDS = [
  { id: 1, start: 0.0, end: 8.0, render: renderScene1 },
  { id: 2, start: 8.0, end: 13.0, render: renderScene2 },
  { id: 3, start: 13.0, end: 18.0, render: renderScene3 },
  { id: 4, start: 18.0, end: 29.0, render: renderScene4 },
  { id: 5, start: 29.0, end: 34.0, render: renderScene5 },
  { id: 6, start: 34.0, end: 41.0, render: renderScene6 },
  { id: 7, start: 41.0, end: 44.0, render: renderScene7 },
]

// Wipe transitions at scene cuts (skip 18.0s & 29.0s which use continuous camera zoom / UI continuity!)
const WIPE_CUTS = [8.0, 13.0, 34.0, 41.0]
const WIPE_HALF = 0.24

export function createDirector(assets) {
  const rig = createCharacterSkeleton()

  return {
    rig,
    renderFrame(ctx, timeSec) {
      const t = clamp(timeSec, 0, TOTAL_DURATION)
      ctx.clearRect(0, 0, 1920, 1080)

      // Find active scene
      let active = SCENE_BOUNDS[SCENE_BOUNDS.length - 1]
      for (const s of SCENE_BOUNDS) {
        if (t >= s.start && t < s.end) {
          active = s
          break
        }
      }

      const localT = t - active.start
      active.render(ctx, rig, localT, assets)

      // Overlay sleek diagonal brand wipe across cuts
      for (const cut of WIPE_CUTS) {
        if (Math.abs(t - cut) < WIPE_HALF) {
          const p = (t - (cut - WIPE_HALF)) / (WIPE_HALF * 2)
          drawDiagonalWipeTransition(ctx, p)
        }
      }

      // Gentle fade-in at 0.0..0.35s and fade-out hold at 43.75..44.0s
      if (t < 0.32) {
        ctx.fillStyle = `rgba(6, 6, 18, ${(1 - t / 0.32).toFixed(3)})`
        ctx.fillRect(0, 0, 1920, 1080)
      }
    },
  }
}

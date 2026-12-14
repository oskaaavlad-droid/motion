/**
 * SCENE 6 (34.0 – 41.0s, localT 0.0 – 7.0s): FIRST RESULTS — PAYMENT NOTIFICATIONS FRENZY!
 * Exact amounts & comedic progression required by spec:
 * 0.45s: Пополнение +6 000 ₽   -> Artem surprised!
 * 1.85s: Пополнение +112 000 ₽ -> Huge comedic jaw-drop shock + camera shake!
 * 2.95s: Пополнение +11 000 ₽  -> Disbelief turning into wide grin!
 * 3.65s: Пополнение +3 000 ₽   -> Notifications accelerate faster and faster!
 * 4.15..7.0s: Cascade of notifications fills the phone screen; Artem dances ecstatically!
 */

import { clamp, lerp, easeInOutCubic } from '../rigs/boneRig.js'
import { renderArtem } from '../characters/artem.js'
import { applyPhoneUseCycle, applyJoyCycle } from '../animations/cycles.js'
import { drawRoomBackground } from '../backgrounds/environments.js'
import { drawAnimatedPhoneNotifications } from '../props/items.js'
import { beginCamera, endCamera, drawConfettiBurst, drawCaptionPill } from '../effects/fx.js'

export function renderScene6(ctx, rig, localT) {
  // Comedic camera shake right when "+112 000 ₽" lands at 1.85s!
  let shake = 0
  if (localT >= 1.85 && localT < 2.35) {
    shake = (1 - (localT - 1.85) / 0.5) * 14
  }

  const camZoom = localT < 4.2 ? lerp(1.04, 1.1, localT / 4.2) : lerp(1.1, 1.02, (localT - 4.2) / 2.8)
  beginCamera(ctx, { cx: 960, cy: 540, zoom: camZoom, shake, t: localT })

  const celebrationGlow = clamp((localT - 1.8) / 3.0, 0, 0.85)
  drawRoomBackground(ctx, localT + 34, {
    floorY: 880,
    monitorGlow: 0.75,
    moodTint: celebrationGlow,
  })

  // Left-Center: Expressive Rigged Artem holding glowing smartphone & reacting!
  const artemX = 560
  const floorY = 880
  if (localT < 4.25) {
    let exc = 0.15
    if (localT >= 0.45 && localT < 1.85) exc = 0.32
    else if (localT >= 1.85 && localT < 2.95) exc = 0.55 // jaw-drop shock on +112 000 ₽!
    else if (localT >= 2.95) exc = 0.82
    const st = applyPhoneUseCycle(rig, localT, {
      rootX: artemX,
      groundY: floorY,
      excitement: exc,
    })
    renderArtem(ctx, rig, st)
  } else {
    // Full ecstatic celebratory jumping dance holding glowing phone!
    const st = applyJoyCycle(rig, localT, {
      rootX: artemX,
      groundY: floorY,
      intensity: 1.05,
      holdPhoneR: true,
    })
    renderArtem(ctx, rig, st)
  }

  // Right: Large Animated Smartphone Screen filling up with payment notifications!
  drawAnimatedPhoneNotifications(ctx, localT, {
    x: 1365,
    y: 515,
  })

  if (localT >= 4.25) {
    drawConfettiBurst(ctx, localT - 4.25, { originX: 560, originY: 360, count: 70 })
  }

  endCamera(ctx)

  if (localT >= 0.45 && localT < 1.85) {
    drawCaptionPill(ctx, 'Первый заказ с сайта: Пополнение +6 000 ₽!', {
      progress: (localT - 0.45) / 0.25,
      accent: '#22C55E',
    })
  } else if (localT >= 1.85 && localT < 3.65) {
    drawCaptionPill(ctx, 'Ничего себе! +112 000 ₽… +11 000 ₽… клиенты идут один за другим!', {
      progress: (localT - 1.85) / 0.25,
      accent: '#10B981',
    })
  } else if (localT >= 3.65) {
    drawCaptionPill(ctx, 'Телефон разрывается от заказов — идея выстрелила!', {
      progress: (localT - 3.65) / 0.25,
      accent: '#4ADE80',
    })
  }
}

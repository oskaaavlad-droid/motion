/**
 * SCENE 2 (8.0 – 13.0s, localT 0.0 – 5.0s): LAST MONEY — 10₽ COIN & KIRIESHKA CROUTON!
 * Artem turns out left pocket -> 10₽ coin drops, rings & rolls.
 * Turns out right pocket -> 1 rye crouton ("Кириешка") bounces out comically.
 * Comedic sad pause staring at his entire fortune!
 */

import { clamp, lerp, easeInOutCubic, easeOutBack } from '../rigs/boneRig.js'
import { renderArtem } from '../characters/artem.js'
import { applyCheckPocketsSequence } from '../animations/cycles.js'
import { drawRoomBackground } from '../backgrounds/environments.js'
import { drawRolling10RubleCoin, drawBouncingKirieshka } from '../props/items.js'
import { beginCamera, endCamera, drawCaptionPill } from '../effects/fx.js'

const FONT = "'Rubik', 'Inter', 'DejaVu Sans', sans-serif"

export function renderScene2(ctx, rig, localT) {
  // Camera slowly pushes in during comedic pause (3.0..5.0s)
  const pauseProg = clamp((localT - 2.95) / 1.8, 0, 1)
  const camZoom = lerp(1.12, 1.24, easeInOutCubic(pauseProg))
  const camX = lerp(960, 910, easeInOutCubic(pauseProg))
  const camY = lerp(605, 625, easeInOutCubic(pauseProg))

  beginCamera(ctx, { cx: camX, cy: camY, zoom: camZoom, t: localT })

  const gloom = clamp((localT - 2.7) / 1.2, 0, 0.85)
  drawRoomBackground(ctx, localT + 8, {
    floorY: 865,
    monitorGlow: 0.25,
    moodTint: -gloom,
  })

  // Artem in center turning pockets inside-out
  const st = applyCheckPocketsSequence(rig, localT, {
    rootX: 860,
    groundY: 865,
  })
  renderArtem(ctx, rig, st)

  // Physics-driven 10₽ coin & Kirieshka crouton on floor!
  drawRolling10RubleCoin(ctx, localT, {
    startX: 810,
    startY: 675,
    floorY: 865,
    macro: false,
  })
  drawBouncingKirieshka(ctx, localT, {
    startX: 912,
    startY: 675,
    floorY: 865,
    macro: false,
  })

  endCamera(ctx)

  // Magnified "Zoom-Loupe" Callout Circle on the right so viewer clearly sees "10 ₽" + "Сухарик «Кириешка»"!
  if (localT >= 1.15) {
    const loupePop = easeOutBack(clamp((localT - 1.15) / 0.35, 0, 1), 1.45)
    ctx.save()
    ctx.translate(1485, 520)
    ctx.scale(loupePop, loupePop)

    ctx.shadowColor = 'rgba(8, 6, 22, 0.55)'
    ctx.shadowBlur = 35
    ctx.fillStyle = '#2B2220'
    ctx.strokeStyle = '#FACC15'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.roundRect(-245, -205, 490, 410, 34)
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0

    // Clip interior of magnifier card
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-241, -201, 482, 402, 30)
    ctx.clip()

    // Parquet close-up inside loupe
    const fg = ctx.createLinearGradient(0, -205, 0, 205)
    fg.addColorStop(0, '#4E3831')
    fg.addColorStop(1, '#362520')
    ctx.fillStyle = fg
    ctx.fillRect(-245, -205, 490, 410)
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-245, 55)
    ctx.lineTo(245, 55)
    ctx.stroke()

    // Title tag inside loupe
    ctx.fillStyle = 'rgba(18, 15, 36, 0.85)'
    ctx.beginPath()
    ctx.roundRect(-210, -180, 420, 46, 23)
    ctx.fill()
    ctx.fillStyle = '#FDE047'
    ctx.font = `800 19px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('ВЕСЬ БЮДЖЕТ СТАРТАПА:', 0, -157)

    // Macro 10₽ coin inside loupe (settles cleanly at x = -112)
    drawRolling10RubleCoin(ctx, Math.min(localT, 3.2), {
      startX: 28,
      startY: -120,
      floorY: 48,
      macro: true,
    })

    // Macro Kirieshka crouton inside loupe (settles cleanly at x = +102)
    drawBouncingKirieshka(ctx, localT, {
      startX: 40,
      startY: -120,
      floorY: 48,
      macro: true,
    })

    // Labels under each treasure
    ctx.fillStyle = '#FEF08A'
    ctx.font = `800 22px ${FONT}`
    ctx.fillText('10 рублей', -112, 108)
    if (localT >= 2.35) {
      const kp = clamp((localT - 2.35) / 0.25, 0, 1)
      ctx.globalAlpha = kp
      ctx.fillStyle = '#FDBA74'
      ctx.fillText('+ 1 «Кириешка»', 102, 108)
      ctx.globalAlpha = 1
    }

    if (localT >= 3.05) {
      ctx.fillStyle = '#94A3B8'
      ctx.font = `600 18px ${FONT}`
      ctx.fillText('…и тишина.', 0, 158)
    }

    ctx.restore()
    ctx.restore()
  }

  if (localT < 2.2) {
    drawCaptionPill(ctx, 'Проверяем левый карман… целых 10 рублей!', {
      progress: localT / 0.3,
      accent: '#EAB308',
    })
  } else if (localT < 3.25) {
    drawCaptionPill(ctx, 'А в правом кармане — одна сухаринка «Кириешка»…', {
      progress: (localT - 2.2) / 0.28,
      accent: '#D97706',
    })
  } else {
    drawCaptionPill(ctx, 'Кажется, бюджет на разработку немного скромный…', {
      progress: (localT - 3.25) / 0.3,
      accent: '#64748B',
    })
  }
}

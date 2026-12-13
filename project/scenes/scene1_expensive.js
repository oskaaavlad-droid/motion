/**
 * SCENE 1 (0.0 – 8.0s): EXPENSIVE WEBSITE DEVELOPMENT
 * Artem searches web developers at his computer -> giant studio price cards pop up
 * (100 000 ₽, 150 000 ₽, 200 000 ₽) -> UBILART PRODUCTION honest offer appears
 * (5 000 – 40 000 ₽) -> Artem compares, brightens up, then realizes even 5 000 ₽ is too much right now!
 */

import { clamp, lerp, easeInOutCubic } from '../rigs/boneRig.js'
import { renderArtem } from '../characters/artem.js'
import { applyComputerWorkCycle } from '../animations/cycles.js'
import { drawRoomBackground, drawDeskChairBack, drawComputerDeskAndMonitor } from '../backgrounds/environments.js'
import { drawExpensivePriceCard, drawUbilartOfferCard } from '../props/items.js'
import { beginCamera, endCamera, drawCaptionPill } from '../effects/fx.js'

const FONT = "'Rubik', 'Inter', 'DejaVu Sans', sans-serif"

export function renderScene1(ctx, rig, localT, assets) {
  // Timeline inside Scene 1 (0..8.0s):
  // 0.0..1.3s: Artem typing search query at desk
  // 1.3..2.3s: Card 1 pops: "Разработка сайта — от 100 000 ₽"
  // 2.3..3.3s: Card 2 pops: "Интернет-магазин — от 150 000 ₽"
  // 3.3..4.7s: Card 3 pops: "Индивидуальный сайт — от 200 000 ₽" -> huge shock + screen shake!
  // 4.7..6.5s: UBILART PRODUCTION card appears ("от 5 000 до 40 000 ₽") -> Artem hopeful smile!
  // 6.5..8.0s: Artem checks wallet/head scratch -> comedic slump ("Но в кармане пусто…")

  let camZoom = 1.0
  let camX = 960
  let camY = 540
  let shake = 0

  if (localT < 1.3) {
    const p = easeInOutCubic(localT / 1.3)
    camZoom = lerp(1.08, 1.0, p)
    camX = lerp(780, 960, p)
  } else if (localT >= 3.3 && localT < 3.75) {
    shake = (1 - (localT - 3.3) / 0.45) * 12
  } else if (localT >= 6.4) {
    const p = easeInOutCubic((localT - 6.4) / 1.4)
    camZoom = lerp(1.0, 1.07, p)
    camX = lerp(960, 895, p)
    camY = lerp(540, 545, p)
  }

  let mood = 'focused'
  if (localT >= 1.4 && localT < 4.75) mood = 'shock'
  else if (localT >= 4.75 && localT < 6.45) mood = 'happy'
  else if (localT >= 6.45) mood = 'sad'

  beginCamera(ctx, { cx: camX, cy: camY, zoom: camZoom, shake, t: localT })

  drawRoomBackground(ctx, localT, {
    floorY: 880,
    monitorGlow: 0.75,
    moodTint: localT >= 6.5 ? -0.25 * clamp((localT - 6.5) / 1.0, 0, 1) : 0,
  })

  // Chair + Artem seated at desk
  const artemX = 430
  const deskY = 700
  const floorY = 880
  drawDeskChairBack(ctx, artemX - 18, floorY)

  const st = applyComputerWorkCycle(rig, localT, {
    rootX: artemX,
    deskY,
    floorY,
    facing: 0.42,
    mood,
  })
  renderArtem(ctx, rig, st)

  // Desk + Monitor showing search page or real Ubilart Production site1!
  drawComputerDeskAndMonitor(ctx, {
    deskX: 485,
    deskY,
    deskW: 880,
    floorY,
    monitorX: 835,
    monitorY: 325,
    monitorW: 515,
    monitorH: 325,
    drawScreen: (sctx, sx, sy, sw, sh) => {
      if (localT >= 4.75 && assets.site1) {
        sctx.drawImage(assets.site1, sx, sy, sw, sh)
      } else {
        sctx.fillStyle = '#F8FAFC'
        sctx.fillRect(sx, sy, sw, sh)
        // Search header bar
        sctx.fillStyle = '#EFF6FF'
        sctx.fillRect(sx, sy, sw, 52)
        sctx.fillStyle = '#FFFFFF'
        sctx.strokeStyle = '#7047EF'
        sctx.lineWidth = 2
        sctx.beginPath()
        sctx.roundRect(sx + 24, sy + 11, sw - 48, 30, 15)
        sctx.fill()
        sctx.stroke()
        // Crisp vector search icon + text
        sctx.strokeStyle = '#7047EF'
        sctx.lineWidth = 2.2
        sctx.beginPath()
        sctx.arc(sx + 42, sy + 25, 5.5, 0, Math.PI * 2)
        sctx.moveTo(sx + 46, sy + 29)
        sctx.lineTo(sx + 51, sy + 34)
        sctx.stroke()
        sctx.fillStyle = '#1E293B'
        sctx.font = `600 14px ${FONT}`
        sctx.textBaseline = 'middle'
        sctx.fillText('заказать разработку сайта цена', sx + 60, sy + 26)

        // Search result rows with red price tags
        const rows = [
          { t0: 0.5, y: 74, w: 320, col: '#EF4444', txt: 'Веб-студия: от 100 000 ₽' },
          { t0: 2.2, y: 142, w: 360, col: '#DC2626', txt: 'Магазин под ключ: от 150 000 ₽' },
          { t0: 3.2, y: 210, w: 390, col: '#B91C1C', txt: 'Индивидуальный сайт: от 200 000 ₽' },
        ]
        for (const r of rows) {
          if (localT < r.t0) continue
          sctx.fillStyle = '#FFFFFF'
          sctx.strokeStyle = '#E2E8F0'
          sctx.beginPath()
          sctx.roundRect(sx + 24, sy + r.y, sw - 48, 54, 10)
          sctx.fill()
          sctx.stroke()
          sctx.fillStyle = r.col
          sctx.font = `800 17px ${FONT}`
          sctx.fillText(r.txt, sx + 40, sy + r.y + 28)
        }
      }
    },
  })

  // Phase A (1.3..4.9s): Giant Floating Agency Price Cards!
  const fadeOutCards = localT >= 4.65 ? clamp(1 - (localT - 4.65) / 0.3, 0, 1) : 1
  if (fadeOutCards > 0.01) {
    ctx.save()
    ctx.globalAlpha = fadeOutCards
    if (localT >= 1.3) {
      drawExpensivePriceCard(ctx, {
        x: 1385,
        y: 165,
        w: 610,
        h: 146,
        badge: 'СТУДИЯ ВЕБ-ДИЗАЙНА #1',
        title: 'Разработка сайта',
        price: 'от 100 000 ₽',
        accent: '#EF4444',
        progress: (localT - 1.3) / 0.35,
        tilt: -0.025,
      })
    }
    if (localT >= 2.3) {
      drawExpensivePriceCard(ctx, {
        x: 1455,
        y: 355,
        w: 630,
        h: 148,
        badge: 'АГЕНТСТВО E-COMMERCE',
        title: 'Интернет-магазин',
        price: 'от 150 000 ₽',
        accent: '#DC2626',
        progress: (localT - 2.3) / 0.35,
        tilt: 0.02,
      })
    }
    if (localT >= 3.3) {
      drawExpensivePriceCard(ctx, {
        x: 1395,
        y: 555,
        w: 660,
        h: 156,
        badge: 'ПРЕМИУМ ДИДЖИТАЛ',
        title: 'Индивидуальный сайт',
        price: 'от 200 000 ₽',
        accent: '#B91C1C',
        progress: (localT - 3.3) / 0.35,
        tilt: -0.018,
      })
    }
    ctx.restore()
  }

  // Phase B (4.75..8.0s): Official UBILART PRODUCTION Card!
  if (localT >= 4.75) {
    drawUbilartOfferCard(ctx, {
      x: 1365,
      y: 235,
      w: 800,
      h: 236,
      progress: (localT - 4.75) / 0.42,
    })
  }

  // Comedic thought cloud when Artem realizes even 5 000 ₽ is out of budget right now (6.55..8.0s)
  if (localT >= 6.55) {
    const bp = clamp((localT - 6.55) / 0.35, 0, 1)
    ctx.save()
    ctx.translate(310, 315)
    ctx.scale(bp, bp)
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#1B1630'
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.roundRect(-165, -52, 330, 96, 28)
    ctx.fill()
    ctx.stroke()
    // Thought bubbles leading to head
    ctx.beginPath()
    ctx.arc(95, 62, 11, 0, Math.PI * 2)
    ctx.fill(); ctx.stroke()
    ctx.beginPath()
    ctx.arc(118, 84, 7, 0, Math.PI * 2)
    ctx.fill(); ctx.stroke()

    ctx.fillStyle = '#1E293B'
    ctx.font = `800 21px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('Уже выгодно… но сколько', 0, -14)
    ctx.fillStyle = '#EF4444'
    ctx.fillText('у меня сейчас в кармане?!', 0, 18)
    ctx.restore()
  }

  endCamera(ctx)

  // Clean story subtitle pill
  if (localT >= 1.3 && localT < 4.7) {
    drawCaptionPill(ctx, 'Цены у веб-студий кусаются: 100 000 — 200 000 ₽!', {
      progress: (localT - 1.3) / 0.3,
      accent: '#EF4444',
    })
  } else if (localT >= 4.8 && localT < 6.5) {
    drawCaptionPill(ctx, 'В Ubilart Production честные цены — от 5 000 до 40 000 ₽', {
      progress: (localT - 4.8) / 0.3,
      accent: '#70C0FA',
    })
  } else if (localT >= 6.5) {
    drawCaptionPill(ctx, 'Но когда стартуешь совсем с нуля… даже это пока не по карману!', {
      progress: (localT - 6.5) / 0.3,
      accent: '#F59E0B',
    })
  }
}

/**
 * Native Vertical 9:16 (1080x1920) Director & All 7 Scenes for YouTube Shorts / Reels / TikTok
 * Re-staged specifically for vertical smartphone viewing (NOT a cropped 16:9 frame!):
 * - Respects Shorts UI safe zones (top ~140px, bottom ~250px)
 * - Uses the exact same hierarchical Bone Rig + 2-Bone IK/FK character Artem (5 fingers per hand)
 * - Uses genuine UBILART Builder UI captures with smart focus-panning so every tool & button is crystal-clear on phone screens
 * - Uses clean domain text "builder.ubilart.ru" everywhere.
 */

import { createCharacterSkeleton, clamp, lerp, easeInOutCubic, easeOutBack } from '../rigs/boneRig.js'
import { renderArtem } from '../characters/artem.js'
import {
  applyComputerWorkCycle,
  applyCheckPocketsSequence,
  applyEurekaPose,
  applyRunCycle,
  applyPhoneUseCycle,
  applyJoyCycle,
  applyIdleHandsCycle,
} from '../animations/cycles.js'
import { drawDeskChairBack, drawComputerDeskAndMonitor } from '../backgrounds/environments.js'
import {
  drawUbilartProductionLogo,
  drawUbilartBuilderLogo,
  drawExpensivePriceCard,
  drawUbilartOfferCard,
  drawRolling10RubleCoin,
  drawBouncingKirieshka,
  drawGlowingLightbulb,
  drawBrowserAddressOverlay,
  drawAnimatedPhoneNotifications,
} from '../props/items.js'
import { drawAnimatedCursor } from '../effects/fx.js'

export const TOTAL_DURATION = 44.0
const W = 1080
const H = 1920
const FONT = "'Rubik', 'Inter', 'DejaVu Sans', sans-serif"

function beginVerticalCamera(ctx, { cx = 540, cy = 960, zoom = 1, shake = 0, t = 0 } = {}) {
  ctx.save()
  const sx = shake > 0 ? Math.sin(t * 73) * shake : 0
  const sy = shake > 0 ? Math.cos(t * 61) * shake * 0.75 : 0
  ctx.translate(W / 2 + sx, H / 2 + sy)
  ctx.scale(zoom, zoom)
  ctx.translate(-cx, -cy)
}

function endVerticalCamera(ctx) {
  ctx.restore()
}

function drawVerticalConfetti(ctx, elapsed, { originX = 540, originY = 720, count = 75 } = {}) {
  if (elapsed <= 0 || elapsed > 4.5) return
  ctx.save()
  const colors = ['#7047EF', '#70C0FA', '#4ADE80', '#FACC15', '#FB7185', '#A78BFA']
  for (let i = 0; i < count; i++) {
    const seed1 = Math.sin(i * 12.9898) * 43758.5453
    const r1 = seed1 - Math.floor(seed1)
    const seed2 = Math.sin(i * 78.233) * 24634.6345
    const r2 = seed2 - Math.floor(seed2)

    const angle = -Math.PI + r1 * Math.PI
    const speed = 240 + r2 * 620
    const vx = Math.cos(angle) * speed * 1.05
    const vy = Math.sin(angle) * speed - 180
    const gravity = 490

    const px = originX + vx * elapsed
    const py = originY + vy * elapsed + 0.5 * gravity * elapsed * elapsed
    const fade = clamp(1 - Math.max(0, elapsed - 2.6) / 1.8, 0, 1)
    if (fade <= 0.01 || py > 1960) continue

    ctx.save()
    ctx.globalAlpha = fade
    ctx.translate(px, py)
    ctx.rotate(elapsed * (4 + (i % 5)) + i)
    ctx.fillStyle = colors[i % colors.length]
    ctx.fillRect(-8, -5, 16, 10)
    ctx.restore()
  }
  ctx.restore()
}

/**
 * Multi-line Shorts Safe-Zone Subtitle Pill (sits cleanly at y=1640 above Shorts UI controls, max width 960px!)
 */
function drawShortsCaption(ctx, lines, { y = 1640, progress = 1, accent = '#7047EF' } = {}) {
  if (!lines || progress <= 0.01) return
  const arr = Array.isArray(lines) ? lines : [lines]
  const s = easeOutBack(clamp(progress, 0, 1), 1.35)

  ctx.save()
  ctx.translate(W / 2, y)
  ctx.scale(s, s)

  ctx.font = `800 30px ${FONT}`
  let maxW = 0
  for (const ln of arr) {
    maxW = Math.max(maxW, ctx.measureText(ln).width)
  }
  const pw = Math.min(980, maxW + 76)
  const lineH = 40
  const ph = arr.length * lineH + 38

  ctx.shadowColor = 'rgba(8, 6, 24, 0.58)'
  ctx.shadowBlur = 26
  ctx.fillStyle = 'rgba(16, 14, 36, 0.92)'
  ctx.strokeStyle = accent
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 32)
  ctx.fill()
  ctx.stroke()
  ctx.shadowBlur = 0

  ctx.fillStyle = '#FFFFFF'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const startY = -((arr.length - 1) * lineH) / 2 + 1
  for (let i = 0; i < arr.length; i++) {
    ctx.fillText(arr[i], 0, startY + i * lineH)
  }
  ctx.restore()
}

function drawVerticalWipeTransition(ctx, progress) {
  if (progress <= 0.001 || progress >= 0.999) return
  ctx.save()
  const p = easeInOutCubic(clamp(progress < 0.5 ? progress * 2 : (1 - progress) * 2, 0, 1))
  const slant = 220
  const span = (W + slant * 2) * p

  const grad = ctx.createLinearGradient(0, 0, W, H)
  grad.addColorStop(0, '#7047EF')
  grad.addColorStop(1, '#38BDF8')
  ctx.fillStyle = grad

  ctx.beginPath()
  if (progress < 0.5) {
    ctx.moveTo(-slant, 0)
    ctx.lineTo(-slant + span, 0)
    ctx.lineTo(-slant * 2 + span, H)
    ctx.lineTo(-slant * 2, H)
  } else {
    ctx.moveTo(W + slant - span, 0)
    ctx.lineTo(W + slant, 0)
    ctx.lineTo(W, H)
    ctx.lineTo(W - span, H)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/**
 * Custom Vertical Cozy Studio Room Background (1080x1920)
 */
function drawVerticalRoomBackground(ctx, t, { floorY = 1490, moodTint = 0, monitorGlow = 0.6 } = {}) {
  ctx.save()

  // Wall gradient covering [-260..1340] x [-160..floorY]
  const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY)
  if (moodTint < -0.2) {
    wallGrad.addColorStop(0, '#1A1E36')
    wallGrad.addColorStop(1, '#282E4E')
  } else if (moodTint > 0.3) {
    wallGrad.addColorStop(0, '#251C4F')
    wallGrad.addColorStop(1, '#3D2E7A')
  } else {
    wallGrad.addColorStop(0, '#201F40')
    wallGrad.addColorStop(1, '#322F5E')
  }
  ctx.fillStyle = wallGrad
  ctx.fillRect(-260, -160, 1600, floorY + 180)

  // Subtle geometric dot wallpaper
  ctx.fillStyle = 'rgba(255,255,255,0.025)'
  for (let x = 40; x < 1080; x += 130) {
    for (let y = 60; y < floorY - 50; y += 130) {
      ctx.beginPath()
      ctx.arc(x + ((y / 130) % 2) * 65, y, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Evening Window on Top-Left (x=75, y=180)
  const wx = 75, wy = 190, ww = 310, wh = 420
  ctx.save()
  ctx.fillStyle = '#0F152B'
  ctx.beginPath()
  ctx.roundRect(wx, wy, ww, wh, 16)
  ctx.fill()
  ctx.clip()

  const skyGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh)
  skyGrad.addColorStop(0, '#0D132A')
  skyGrad.addColorStop(0.65, '#1D2B57')
  skyGrad.addColorStop(1, '#3B3472')
  ctx.fillStyle = skyGrad
  ctx.fillRect(wx, wy, ww, wh)

  // Crescent moon
  ctx.fillStyle = '#FFF3B0'
  ctx.beginPath(); ctx.arc(wx + 230, wy + 78, 25, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#121A38'
  ctx.beginPath(); ctx.arc(wx + 241, wy + 71, 22, 0, Math.PI * 2); ctx.fill()

  // Twinkling stars
  for (const [sx, sy] of [[55, 55], [120, 92], [165, 48], [80, 155], [265, 140]]) {
    const alpha = 0.45 + 0.45 * Math.sin(t * 3 + sx)
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`
    ctx.beginPath(); ctx.arc(wx + sx, wy + sy, 2.4, 0, Math.PI * 2); ctx.fill()
  }

  // City buildings
  for (const [bx, by, bw, bh] of [[0, 285, 65, 145], [58, 240, 72, 190], [125, 300, 58, 130], [176, 220, 78, 210], [248, 265, 75, 165]]) {
    ctx.fillStyle = '#121732'
    ctx.fillRect(wx + bx, wy + by, bw, bh)
    ctx.fillStyle = 'rgba(255, 214, 120, 0.52)'
    for (let lx = bx + 12; lx < bx + bw - 14; lx += 18) {
      for (let ly = by + 16; ly < by + bh - 30; ly += 24) {
        if ((lx + ly) % 3 !== 0) ctx.fillRect(wx + lx, wy + ly, 8, 11)
      }
    }
  }
  ctx.restore()

  // Window frame & sill
  ctx.strokeStyle = '#47427A'
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.roundRect(wx, wy, ww, wh, 16)
  ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh)
  ctx.moveTo(wx, wy + wh * 0.58); ctx.lineTo(wx + ww, wy + wh * 0.58)
  ctx.stroke()
  ctx.fillStyle = '#534D8A'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(wx - 16, wy + wh - 4, ww + 32, 22, 8)
  ctx.fill(); ctx.stroke()

  // Framed geometric poster & bookshelf on right wall
  ctx.save()
  ctx.translate(770, 220)
  ctx.fillStyle = '#2B2852'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.beginPath(); ctx.roundRect(0, 0, 175, 225, 12); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#7047EF'
  ctx.beginPath(); ctx.roundRect(18, 18, 139, 189, 8); ctx.fill()
  ctx.fillStyle = '#70C0FA'
  ctx.beginPath(); ctx.arc(88, 96, 42, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#1B1630'
  ctx.beginPath(); ctx.moveTo(64, 148); ctx.lineTo(88, 92); ctx.lineTo(112, 148); ctx.closePath(); ctx.fill()
  ctx.restore()

  // Baseboard + Wooden Parquet Floor down to y=2080
  ctx.fillStyle = '#464175'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.fillRect(-260, floorY - 24, 1600, 24)
  ctx.beginPath()
  ctx.moveTo(-260, floorY - 24); ctx.lineTo(1340, floorY - 24)
  ctx.moveTo(-260, floorY); ctx.lineTo(1340, floorY)
  ctx.stroke()

  const floorGrad = ctx.createLinearGradient(0, floorY, 0, 2040)
  if (moodTint < -0.2) {
    floorGrad.addColorStop(0, '#3D3759')
    floorGrad.addColorStop(1, '#242038')
  } else {
    floorGrad.addColorStop(0, '#59423B')
    floorGrad.addColorStop(1, '#342420')
  }
  ctx.fillStyle = floorGrad
  ctx.fillRect(-260, floorY, 1600, 2080 - floorY)

  ctx.strokeStyle = 'rgba(27, 22, 48, 0.28)'
  ctx.lineWidth = 2.2
  for (let y = floorY + 48; y < 2040; y += 54) {
    ctx.beginPath(); ctx.moveTo(-260, y); ctx.lineTo(1340, y); ctx.stroke()
  }

  // Oval Studio Rug
  ctx.fillStyle = moodTint < -0.2 ? '#3A3A68' : '#4E3B8C'
  ctx.strokeStyle = '#6D57B8'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.ellipse(540, floorY + 95, 430, 58, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  if (monitorGlow > 0) {
    const glow = ctx.createRadialGradient(640, floorY - 360, 30, 640, floorY - 360, 520)
    glow.addColorStop(0, `rgba(112, 192, 250, ${(0.22 * monitorGlow).toFixed(3)})`)
    glow.addColorStop(1, 'rgba(112, 192, 250, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, floorY - 900, 1080, 900)
  }

  if (moodTint < -0.3) {
    const vig = ctx.createRadialGradient(540, 1180, 180, 540, 1180, 1100)
    vig.addColorStop(0, 'rgba(10, 12, 28, 0)')
    vig.addColorStop(1, `rgba(8, 10, 24, ${(Math.abs(moodTint) * 0.62).toFixed(3)})`)
    ctx.fillStyle = vig
    ctx.fillRect(-100, -100, 1280, 2120)
  }

  ctx.restore()
}

function drawVerticalFinaleBackground(ctx, t) {
  ctx.save()
  const g = ctx.createRadialGradient(540, 760, 80, 540, 960, 1250)
  g.addColorStop(0, '#1F194C')
  g.addColorStop(0.55, '#0F0D29')
  g.addColorStop(1, '#060612')
  ctx.fillStyle = g
  ctx.fillRect(-100, -100, 1280, 2120)

  const aura1 = ctx.createRadialGradient(540, 580, 20, 540, 580, 520)
  aura1.addColorStop(0, 'rgba(112, 71, 239, 0.38)')
  aura1.addColorStop(1, 'rgba(112, 71, 239, 0)')
  ctx.fillStyle = aura1
  ctx.fillRect(0, 0, W, H)

  const aura2 = ctx.createRadialGradient(540, 1280, 20, 540, 1280, 480)
  aura2.addColorStop(0, 'rgba(112, 192, 250, 0.25)')
  aura2.addColorStop(1, 'rgba(112, 192, 250, 0)')
  ctx.fillStyle = aura2
  ctx.fillRect(0, 0, W, H)

  ctx.strokeStyle = 'rgba(112, 192, 250, 0.055)'
  ctx.lineWidth = 1
  for (let x = 0; x < W; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke()
  }
  for (let y = 0; y < H; y += 80) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
  }

  for (let i = 0; i < 32; i++) {
    const px = ((i * 197 + Math.sin(t * 0.8 + i) * 35) % W + W) % W
    const py = ((i * 251 - t * 28) % H + H) % H
    const r = 2.2 + (i % 3) * 1.4
    ctx.fillStyle = i % 2 === 0 ? 'rgba(112, 192, 250, 0.58)' : 'rgba(167, 139, 250, 0.58)'
    ctx.beginPath()
    ctx.arc(px, py, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// ============================================================================
// SCENE 1 (0.0 – 8.0s): EXPENSIVE STUDIOS vs UBILART PRODUCTION
// ============================================================================
function renderVerticalScene1(ctx, rig, localT, assets) {
  let camZoom = 1.0
  let camX = 540
  let camY = 960
  let shake = 0

  if (localT < 1.2) {
    const p = easeInOutCubic(localT / 1.2)
    camZoom = lerp(1.08, 1.0, p)
    camY = lerp(1080, 960, p)
  } else if (localT >= 3.3 && localT < 3.75) {
    shake = (1 - (localT - 3.3) / 0.45) * 14
  } else if (localT >= 6.45) {
    const p = easeInOutCubic((localT - 6.45) / 1.35)
    camZoom = lerp(1.0, 1.10, p)
    camX = lerp(540, 440, p)
    camY = lerp(960, 1080, p)
  }

  let mood = 'focused'
  if (localT >= 1.4 && localT < 4.75) mood = 'shock'
  else if (localT >= 4.75 && localT < 6.45) mood = 'happy'
  else if (localT >= 6.45) mood = 'sad'

  beginVerticalCamera(ctx, { cx: camX, cy: camY, zoom: camZoom, shake, t: localT })

  const floorY = 1480
  const deskY = 1295
  drawVerticalRoomBackground(ctx, localT, {
    floorY,
    monitorGlow: 0.8,
    moodTint: localT >= 6.5 ? -0.3 * clamp((localT - 6.5) / 1.0, 0, 1) : 0,
  })

  // Artem seated at desk in bottom half
  const artemX = 245
  drawDeskChairBack(ctx, artemX - 18, floorY)
  const st = applyComputerWorkCycle(rig, localT, {
    rootX: artemX,
    deskY,
    floorY,
    facing: 0.42,
    mood,
  })
  renderArtem(ctx, rig, st)

  drawComputerDeskAndMonitor(ctx, {
    deskX: 295,
    deskY,
    deskW: 710,
    floorY,
    monitorX: 485,
    monitorY: 935,
    monitorW: 495,
    monitorH: 315,
    drawScreen: (sctx, sx, sy, sw, sh) => {
      if (localT >= 4.75 && assets.site1) {
        sctx.drawImage(assets.site1, sx, sy, sw, sh)
      } else {
        sctx.fillStyle = '#F8FAFC'
        sctx.fillRect(sx, sy, sw, sh)
        sctx.fillStyle = '#EFF6FF'
        sctx.fillRect(sx, sy, sw, 50)
        sctx.fillStyle = '#FFFFFF'
        sctx.strokeStyle = '#7047EF'
        sctx.lineWidth = 2
        sctx.beginPath()
        sctx.roundRect(sx + 20, sy + 10, sw - 40, 30, 15)
        sctx.fill(); sctx.stroke()

        sctx.strokeStyle = '#7047EF'
        sctx.lineWidth = 2.2
        sctx.beginPath()
        sctx.arc(sx + 38, sy + 24, 5.5, 0, Math.PI * 2)
        sctx.moveTo(sx + 42, sy + 28); sctx.lineTo(sx + 47, sy + 33)
        sctx.stroke()
        sctx.fillStyle = '#1E293B'
        sctx.font = `600 14px ${FONT}`
        sctx.textBaseline = 'middle'
        sctx.fillText('заказать разработку сайта цена', sx + 56, sy + 25)

        const rows = [
          { t0: 0.5, y: 72, col: '#EF4444', txt: 'Веб-студия: от 100 000 ₽' },
          { t0: 2.2, y: 138, col: '#DC2626', txt: 'Магазин под ключ: от 150 000 ₽' },
          { t0: 3.2, y: 204, col: '#B91C1C', txt: 'Индивидуальный сайт: от 200 000 ₽' },
        ]
        for (const r of rows) {
          if (localT < r.t0) continue
          sctx.fillStyle = '#FFFFFF'
          sctx.strokeStyle = '#E2E8F0'
          sctx.beginPath()
          sctx.roundRect(sx + 20, sy + r.y, sw - 40, 52, 10)
          sctx.fill(); sctx.stroke()
          sctx.fillStyle = r.col
          sctx.font = `800 17px ${FONT}`
          sctx.fillText(r.txt, sx + 36, sy + r.y + 27)
        }
      }
    },
  })

  // Upper half (y=240..780): Big Full-Width Price Cards!
  const fadeOutCards = localT >= 4.65 ? clamp(1 - (localT - 4.65) / 0.3, 0, 1) : 1
  if (fadeOutCards > 0.01) {
    ctx.save()
    ctx.globalAlpha = fadeOutCards
    if (localT >= 1.3) {
      drawExpensivePriceCard(ctx, {
        x: 540,
        y: 280,
        w: 880,
        h: 162,
        badge: 'СТУДИЯ ВЕБ-ДИЗАЙНА #1',
        title: 'Разработка сайта',
        price: 'от 100 000 ₽',
        accent: '#EF4444',
        progress: (localT - 1.3) / 0.35,
        tilt: -0.02,
      })
    }
    if (localT >= 2.3) {
      drawExpensivePriceCard(ctx, {
        x: 540,
        y: 485,
        w: 900,
        h: 164,
        badge: 'АГЕНТСТВО E-COMMERCE',
        title: 'Интернет-магазин',
        price: 'от 150 000 ₽',
        accent: '#DC2626',
        progress: (localT - 2.3) / 0.35,
        tilt: 0.018,
      })
    }
    if (localT >= 3.3) {
      drawExpensivePriceCard(ctx, {
        x: 540,
        y: 695,
        w: 920,
        h: 170,
        badge: 'ПРЕМИУМ ДИДЖИТАЛ',
        title: 'Индивидуальный сайт',
        price: 'от 200 000 ₽',
        accent: '#B91C1C',
        progress: (localT - 3.3) / 0.35,
        tilt: -0.015,
      })
    }
    ctx.restore()
  }

  // Honest UBILART PRODUCTION Card in upper-center!
  if (localT >= 4.75) {
    drawUbilartOfferCard(ctx, {
      x: 540,
      y: 440,
      w: 920,
      h: 252,
      progress: (localT - 4.75) / 0.42,
    })
  }

  // Thought bubble when Artem realizes his wallet is empty
  if (localT >= 6.55) {
    const bp = easeOutBack(clamp((localT - 6.55) / 0.35, 0, 1), 1.35)
    ctx.save()
    ctx.translate(360, 815)
    ctx.scale(bp, bp)
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#1B1630'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(-235, -66, 470, 124, 32)
    ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(-65, 82, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(-88, 112, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke()

    ctx.fillStyle = '#1E293B'
    ctx.font = `800 25px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('Уже выгодно… но сколько', 0, -18)
    ctx.fillStyle = '#EF4444'
    ctx.fillText('у меня сейчас в кармане?!', 0, 22)
    ctx.restore()
  }

  endVerticalCamera(ctx)

  if (localT >= 1.3 && localT < 4.7) {
    drawShortsCaption(ctx, ['Цены у веб-студий кусаются:', 'от 100 000 до 200 000 ₽!'], {
      progress: (localT - 1.3) / 0.3,
      accent: '#EF4444',
    })
  } else if (localT >= 4.8 && localT < 6.5) {
    drawShortsCaption(ctx, ['В Ubilart Production честные цены:', 'от 5 000 до 40 000 ₽'], {
      progress: (localT - 4.8) / 0.3,
      accent: '#70C0FA',
    })
  } else if (localT >= 6.5) {
    drawShortsCaption(ctx, ['Но когда стартуешь совсем с нуля…', 'даже этой суммы пока нет!'], {
      progress: (localT - 6.5) / 0.3,
      accent: '#F59E0B',
    })
  }
}

// ============================================================================
// SCENE 2 (8.0 – 13.0s): POCKETS — 10₽ COIN & KIRIESHKA CROUTON
// ============================================================================
function renderVerticalScene2(ctx, rig, localT) {
  const pauseProg = clamp((localT - 2.95) / 1.8, 0, 1)
  const camZoom = lerp(1.06, 1.15, easeInOutCubic(pauseProg))
  const camY = lerp(980, 1020, easeInOutCubic(pauseProg))

  beginVerticalCamera(ctx, { cx: 540, cy: camY, zoom: camZoom, t: localT })

  const gloom = clamp((localT - 2.7) / 1.2, 0, 0.85)
  const floorY = 1495
  drawVerticalRoomBackground(ctx, localT + 8, {
    floorY,
    monitorGlow: 0.25,
    moodTint: -gloom,
  })

  // Big expressive Artem in lower half turning both pockets inside-out!
  ctx.save()
  ctx.translate(540, floorY)
  ctx.scale(1.22, 1.22)
  const st = applyCheckPocketsSequence(rig, localT, {
    rootX: 0,
    groundY: 0,
  })
  renderArtem(ctx, rig, st)
  ctx.restore()

  drawRolling10RubleCoin(ctx, localT, {
    startX: 480,
    startY: 1260,
    floorY,
    macro: false,
  })
  drawBouncingKirieshka(ctx, localT, {
    startX: 605,
    startY: 1260,
    floorY,
    macro: false,
  })

  endVerticalCamera(ctx)

  // Upper half: Giant Magnifier Card showing 10 ₽ + 1 «Кириешка» in crisp macro!
  if (localT >= 1.1) {
    const loupePop = easeOutBack(clamp((localT - 1.1) / 0.35, 0, 1), 1.4)
    ctx.save()
    ctx.translate(540, 480)
    ctx.scale(loupePop, loupePop)

    const lw = 820, lh = 460
    ctx.shadowColor = 'rgba(8, 6, 22, 0.58)'
    ctx.shadowBlur = 38
    ctx.fillStyle = '#2B2220'
    ctx.strokeStyle = '#FACC15'
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.roundRect(-lw / 2, -lh / 2, lw, lh, 38)
    ctx.fill(); ctx.stroke()
    ctx.shadowBlur = 0

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-lw / 2 + 4, -lh / 2 + 4, lw - 8, lh - 8, 34)
    ctx.clip()

    const fg = ctx.createLinearGradient(0, -lh / 2, 0, lh / 2)
    fg.addColorStop(0, '#4E3831')
    fg.addColorStop(1, '#362520')
    ctx.fillStyle = fg
    ctx.fillRect(-lw / 2, -lh / 2, lw, lh)

    ctx.strokeStyle = 'rgba(0,0,0,0.28)'
    ctx.lineWidth = 3.5
    ctx.beginPath(); ctx.moveTo(-lw / 2, 62); ctx.lineTo(lw / 2, 62); ctx.stroke()

    // Header tag
    ctx.fillStyle = 'rgba(18, 15, 36, 0.88)'
    ctx.beginPath()
    ctx.roundRect(-260, -198, 520, 52, 26)
    ctx.fill()
    ctx.fillStyle = '#FDE047'
    ctx.font = `800 23px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('ВЕСЬ БЮДЖЕТ СТАРТАПА:', 0, -171)

    // Macro 10₽ coin (settles at x = -175)
    ctx.save()
    ctx.translate(-63, 0)
    drawRolling10RubleCoin(ctx, Math.min(localT, 3.2), {
      startX: 28,
      startY: -125,
      floorY: 54,
      macro: true,
    })
    ctx.restore()

    // Macro Kirieshka crouton (settles at x = +165)
    ctx.save()
    ctx.translate(63, 0)
    drawBouncingKirieshka(ctx, localT, {
      startX: 40,
      startY: -125,
      floorY: 54,
      macro: true,
    })
    ctx.restore()

    ctx.fillStyle = '#FEF08A'
    ctx.font = `800 28px ${FONT}`
    ctx.fillText('10 рублей', -175, 122)

    if (localT >= 2.35) {
      ctx.globalAlpha = clamp((localT - 2.35) / 0.25, 0, 1)
      ctx.fillStyle = '#FDBA74'
      ctx.fillText('+ 1 «Кириешка»', 165, 122)
      ctx.globalAlpha = 1
    }

    if (localT >= 3.05) {
      ctx.fillStyle = '#94A3B8'
      ctx.font = `600 22px ${FONT}`
      ctx.fillText('…и тишина.', 0, 180)
    }

    ctx.restore()
    ctx.restore()
  }

  if (localT < 2.2) {
    drawShortsCaption(ctx, ['Проверяем левый карман…', 'целых 10 рублей!'], {
      progress: localT / 0.3,
      accent: '#EAB308',
    })
  } else if (localT < 3.25) {
    drawShortsCaption(ctx, ['А в правом кармане —', 'одна сухаринка «Кириешка»…'], {
      progress: (localT - 2.2) / 0.28,
      accent: '#D97706',
    })
  } else {
    drawShortsCaption(ctx, ['Кажется, бюджет на разработку', 'пока немного скромный…'], {
      progress: (localT - 3.25) / 0.3,
      accent: '#64748B',
    })
  }
}

// ============================================================================
// SCENE 3 (13.0 – 18.0s): EUREKA LIGHTBULB -> SPRINT -> builder.ubilart.ru
// ============================================================================
function renderVerticalScene3(ctx, rig, localT, assets) {
  const floorY = 1495

  if (localT < 2.75) {
    const isRunning = localT >= 1.75
    const runProg = clamp((localT - 1.75) / 0.95, 0, 1)
    const camZoom = isRunning ? lerp(1.06, 1.0, runProg) : lerp(1.12, 1.06, localT / 1.75)

    beginVerticalCamera(ctx, { cx: 540, cy: 960, zoom: camZoom, t: localT })
    drawVerticalRoomBackground(ctx, localT + 13, { floorY, monitorGlow: 0.7, moodTint: 0.28 })

    if (!isRunning) {
      // Big centered Artem + Glowing Lightbulb + Giant Idea Cloud above!
      ctx.save()
      ctx.translate(540, floorY)
      ctx.scale(1.22, 1.22)
      const st = applyEurekaPose(rig, localT, { rootX: 0, groundY: 0 })
      renderArtem(ctx, rig, st)
      const headTopY = rig.bones.neck.worldEnd.y - 126
      drawGlowingLightbulb(ctx, 5, headTopY, (localT - 0.06) / 0.42, localT)
      ctx.restore()

      if (localT >= 0.28) {
        const tp = easeOutBack(clamp((localT - 0.28) / 0.35, 0, 1), 1.45)
        ctx.save()
        ctx.translate(540, 440)
        ctx.scale(tp, tp)
        ctx.shadowColor = 'rgba(112, 71, 239, 0.52)'
        ctx.shadowBlur = 38
        ctx.fillStyle = '#FFFFFF'
        ctx.strokeStyle = '#7047EF'
        ctx.lineWidth = 4.5
        ctx.beginPath()
        ctx.roundRect(-410, -135, 820, 270, 36)
        ctx.fill(); ctx.stroke()
        ctx.shadowBlur = 0

        ctx.beginPath(); ctx.arc(0, 168, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        ctx.beginPath(); ctx.arc(0, 206, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke()

        drawUbilartBuilderLogo(ctx, -350, -76, 92)
        ctx.fillStyle = '#1E1B4B'
        ctx.font = `900 42px ${FONT}`
        ctx.textBaseline = 'middle'
        ctx.fillText('UBILART BUILDER!', -230, -40)
        ctx.fillStyle = '#7047EF'
        ctx.font = `800 30px ${FONT}`
        ctx.fillText('Создам крутой сайт сам —', -230, 18)
        ctx.fillStyle = '#475569'
        ctx.font = `700 26px ${FONT}`
        ctx.fillText('бесплатно прямо в браузере!', -230, 66)
        ctx.restore()
      }
    } else {
      // Energetic sprint across studio toward computer desk!
      drawDeskChairBack(ctx, 790, floorY)
      drawComputerDeskAndMonitor(ctx, {
        deskX: 620,
        deskY: 1300,
        deskW: 480,
        floorY,
        monitorX: 685,
        monitorY: 960,
        monitorW: 360,
        monitorH: 250,
        drawScreen: (sctx, sx, sy, sw, sh) => {
          sctx.fillStyle = '#1E1B4B'
          sctx.fillRect(sx, sy, sw, sh)
          drawUbilartBuilderLogo(sctx, sx + sw / 2 - 26, sy + sh / 2 - 26, 52)
        },
      })

      const curX = lerp(220, 740, easeInOutCubic(runProg))
      ctx.strokeStyle = 'rgba(112, 192, 250, 0.75)'
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      for (const [dy, len] of [[-220, 120], [-155, 155], [-90, 110]]) {
        ctx.beginPath()
        ctx.moveTo(curX - 75, floorY + dy)
        ctx.lineTo(curX - 75 - len, floorY + dy)
        ctx.stroke()
      }
      ctx.save()
      ctx.translate(curX, floorY)
      ctx.scale(1.12, 1.12)
      const st = applyRunCycle(rig, localT, { rootX: 0, groundY: 0, speed: 3.6, dir: 1 })
      renderArtem(ctx, rig, st)
      ctx.restore()
    }

    endVerticalCamera(ctx)
  } else {
    // Typing "builder.ubilart.ru" in prominent browser window + zoom into real editor!
    const subT = localT - 2.75
    const typedRatio = clamp(subT / 1.35, 0, 1)
    const enterPressed = subT >= 1.48
    const zoomIntoEditor = clamp((subT - 1.68) / 0.57, 0, 1)
    const zEase = easeInOutCubic(zoomIntoEditor)

    const camZoom = lerp(1.0, 1.55, zEase)
    const camY = lerp(960, 660, zEase)

    beginVerticalCamera(ctx, { cx: 540, cy: camY, zoom: camZoom, t: localT })
    drawVerticalRoomBackground(ctx, localT + 13, { floorY, monitorGlow: 0.9, moodTint: 0.3 })

    // Artem typing enthusiastically below the floating browser window
    drawDeskChairBack(ctx, 290, floorY)
    const st = applyComputerWorkCycle(rig, localT, {
      rootX: 310,
      deskY: 1320,
      floorY,
      facing: 0.45,
      mood: enterPressed ? 'happy' : 'focused',
      typingSpeed: 18,
      urlTyping: !enterPressed,
    })
    renderArtem(ctx, rig, st)

    // Floating Browser Overlay centered in upper/middle screen!
    drawBrowserAddressOverlay(ctx, {
      x: 540,
      y: 640,
      w: 980,
      h: 720,
      typedRatio,
      enterPressed,
      previewImg: assets.ubb01,
    })

    endVerticalCamera(ctx)
  }

  if (localT < 1.8) {
    drawShortsCaption(ctx, ['Стоп! Ведь есть новый конструктор', 'UBILART Builder!'], {
      progress: localT / 0.28,
      accent: '#FACC15',
    })
  } else {
    drawShortsCaption(ctx, ['Открываем builder.ubilart.ru'], {
      progress: (localT - 1.8) / 0.28,
      accent: '#7047EF',
    })
  }
}

// ============================================================================
// HELPER: Draw Genuine UBILART Builder Card with Smart Focus Panning for 9:16!
// ============================================================================
function drawFocusedBuilderViewport(ctx, {
  img,
  nextImg = null,
  crossfade = 0,
  cardX = 540,
  cardY = 720,
  cardW = 980,
  cardH = 920,
  focusUX = 800, // target X in 1600x960 UI space
  focusUY = 480, // target Y in 1600x960 UI space
  uiScale = 1.05, // 1.0 = fit height, >1.0 = crisp zoom into active panel!
  cursorUX = null,
  cursorUY = null,
  clickProg = 0,
  highlightRect = null, // [ux, uy, uw, uh]
}) {
  ctx.save()
  const left = cardX - cardW / 2
  const top = cardY - cardH / 2

  ctx.shadowColor = 'rgba(8, 6, 24, 0.65)'
  ctx.shadowBlur = 46
  ctx.fillStyle = '#FFFFFF'
  ctx.strokeStyle = '#7047EF'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.roundRect(left - 4, top - 4, cardW + 8, cardH + 8, 28)
  ctx.fill(); ctx.stroke()
  ctx.shadowBlur = 0

  ctx.beginPath()
  ctx.roundRect(left, top, cardW, cardH, 24)
  ctx.clip()

  ctx.fillStyle = '#F8FAFC'
  ctx.fillRect(left, top, cardW, cardH)

  // Render 1600x960 UI space scaled so its height is cardH * uiScale, clamped to never show empty edges!
  const renderH = cardH * uiScale
  const renderW = renderH * (1600 / 960)
  const scaleFactor = renderW / 1600

  let drawX = cardX - focusUX * scaleFactor
  let drawY = cardY - focusUY * scaleFactor
  drawX = clamp(drawX, left + cardW - renderW, left)
  drawY = clamp(drawY, top + cardH - renderH, top)

  if (img) ctx.drawImage(img, drawX, drawY, renderW, renderH)
  if (nextImg && crossfade > 0) {
    ctx.globalAlpha = crossfade
    ctx.drawImage(nextImg, drawX, drawY, renderW, renderH)
    ctx.globalAlpha = 1
  }

  if (highlightRect) {
    const [hx, hy, hw, hh] = highlightRect
    ctx.strokeStyle = 'rgba(112, 71, 239, 0.92)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.roundRect(
      drawX + hx * scaleFactor - hw / 2,
      drawY + hy * scaleFactor - hh / 2,
      hw,
      hh,
      16
    )
    ctx.stroke()
  }

  if (cursorUX !== null && cursorUY !== null) {
    const cx = drawX + cursorUX * scaleFactor
    const cy = drawY + cursorUY * scaleFactor
    drawAnimatedCursor(ctx, cx, cy, { clicking: clamp(clickProg, 0, 1), scale: 1.65 })
  }

  ctx.restore()
}

// ============================================================================
// SCENE 4 (18.0 – 29.0s): BUILDING THE WEBSITE IN REAL UBILART BUILDER (9:16)
// ============================================================================
function renderVerticalScene4(ctx, rig, localT, assets) {
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#14112E')
  bg.addColorStop(1, '#261F52')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  let currentImg = assets.ubb01
  let nextImg = null
  let crossfade = 0
  let focusUX = 760, focusUY = 450, uiScale = 1.0
  let cursorUX = 620, cursorUY = 420
  let clickProg = 0
  let badgeTxt = 'ШАГ 1 · ВИЗУАЛЬНЫЙ ХОЛСТ'
  let captionLines = ['Настоящий интерфейс UBILART Builder:', 'Слои, Холст и Инспектор']
  let artemMood = 'focused'

  if (localT < 2.1) {
    const p = easeInOutCubic(localT / 2.1)
    currentImg = assets.ubb01
    focusUX = lerp(780, 620, p)
    focusUY = 430
    uiScale = lerp(0.95, 1.06, p)
    cursorUX = lerp(820, 530, p)
    cursorUY = lerp(480, 420, p)
    if (localT > 1.65) clickProg = (localT - 1.65) / 0.4
  } else if (localT < 4.5) {
    const sub = localT - 2.1
    currentImg = sub < 1.15 ? assets.ubb03 : assets.ubb04
    if (sub >= 0.95 && sub < 1.35) {
      currentImg = assets.ubb03
      nextImg = assets.ubb04
      crossfade = clamp((sub - 0.95) / 0.4, 0, 1)
    }
    const pan = easeInOutCubic(clamp(sub / 0.75, 0, 1))
    focusUX = lerp(620, 1180, pan)
    focusUY = lerp(430, 560, pan)
    uiScale = lerp(1.06, 1.12, pan)
    const m = easeInOutCubic(clamp((sub - 0.5) / 0.8, 0, 1))
    cursorUX = lerp(1430, 1395, m)
    cursorUY = lerp(845, 742, m)
    if (sub > 1.1 && sub < 1.55) clickProg = (sub - 1.1) / 0.45
    badgeTxt = 'ШАГ 2 · ДИЗАЙН И СТИЛИ'
    captionLines = ['Меняем заголовок и фирменный', 'цвет кнопки #7047EF']
    artemMood = 'happy'
  } else if (localT < 6.8) {
    const sub = localT - 4.5
    currentImg = sub < 1.25 ? assets.ubb05 : assets.ubb06
    if (sub >= 1.05 && sub < 1.4) {
      currentImg = assets.ubb05
      nextImg = assets.ubb06
      crossfade = clamp((sub - 1.05) / 0.35, 0, 1)
    }
    const pan = easeInOutCubic(clamp(sub / 0.65, 0, 1))
    focusUX = lerp(1180, 360, pan)
    focusUY = lerp(560, 420, pan)
    uiScale = 1.10
    const m = easeInOutCubic(clamp((sub - 0.65) / 0.65, 0, 1))
    cursorUX = lerp(112, 22, m)
    cursorUY = lerp(515, 165, m)
    if (sub > 0.35 && sub < 0.75) clickProg = (sub - 0.35) / 0.4
    if (sub > 1.2 && sub < 1.6) clickProg = (sub - 1.2) / 0.4
    badgeTxt = 'ШАГ 3 · ГОТОВЫЕ СЕКЦИИ И ЭЛЕМЕНТЫ'
    captionLines = ['Добавляем готовые секции', 'и элементы прямо на страницу']
  } else if (localT < 9.0) {
    const sub = localT - 6.8
    currentImg = assets.ubb07
    const pan = easeInOutCubic(clamp(sub / 0.65, 0, 1))
    focusUX = lerp(360, 1260, pan)
    focusUY = lerp(420, 360, pan)
    uiScale = 1.14
    const m = easeInOutCubic(clamp(sub / 0.75, 0, 1))
    cursorUX = lerp(1418, 1435, m)
    cursorUY = lerp(92, 342, m)
    if (sub > 0.7 && sub < 1.15) clickProg = (sub - 0.7) / 0.45
    badgeTxt = 'ШАГ 4 · ПЛАВНАЯ АНИМАЦИЯ'
    captionLines = ['Включаем эффект появления', 'во вкладке «Анимация»']
    artemMood = 'happy'
  } else {
    const sub = localT - 9.0
    currentImg = assets.ubb08
    const pan = easeInOutCubic(clamp(sub / 0.6, 0, 1))
    focusUX = lerp(1260, 800, pan)
    focusUY = lerp(360, 480, pan)
    uiScale = lerp(1.14, 1.0, pan)
    cursorUX = lerp(1476, 820, pan)
    cursorUY = lerp(30, 490, pan)
    if (sub < 0.4) clickProg = sub / 0.4
    badgeTxt = 'ПРЕДПРОСМОТР ГОТОВОГО САЙТА'
    captionLines = ['Проверяем сайт в режиме «Предпросмотр» —', 'выглядит как студийный проект!']
    artemMood = 'thumbsUp'
  }

  // Top Header Step Pill (y=175)
  ctx.save()
  ctx.translate(W / 2, 175)
  ctx.fillStyle = 'rgba(112, 71, 239, 0.24)'
  ctx.strokeStyle = '#70C0FA'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(-310, -32, 620, 64, 32)
  ctx.fill(); ctx.stroke()
  drawUbilartBuilderLogo(ctx, -285, -22, 44)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 22px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(badgeTxt, 22, 1)
  ctx.restore()

  // Main Smart-Panned Real Builder Window (y=245..1175 -> center y=710, 980x910)
  drawFocusedBuilderViewport(ctx, {
    img: currentImg,
    nextImg,
    crossfade,
    cardX: 540,
    cardY: 710,
    cardW: 980,
    cardH: 910,
    focusUX,
    focusUY,
    uiScale,
    cursorUX,
    cursorUY,
    clickProg,
  })

  // Live Rigged Artem Creator Cam in lower center (y=1365, r=142)
  const pipX = 540, pipY = 1365, pipR = 142
  ctx.save()
  ctx.shadowColor = 'rgba(10, 8, 28, 0.58)'
  ctx.shadowBlur = 28
  ctx.fillStyle = '#231E4B'
  ctx.strokeStyle = '#70C0FA'
  ctx.lineWidth = 5.5
  ctx.beginPath()
  ctx.arc(pipX, pipY, pipR, 0, Math.PI * 2)
  ctx.fill(); ctx.stroke()
  ctx.shadowBlur = 0

  ctx.beginPath()
  ctx.arc(pipX, pipY, pipR - 3, 0, Math.PI * 2)
  ctx.clip()

  const pg = ctx.createRadialGradient(pipX, pipY - 20, 15, pipX, pipY, pipR)
  pg.addColorStop(0, '#3D317A')
  pg.addColorStop(1, '#1E1940')
  ctx.fillStyle = pg
  ctx.fillRect(pipX - pipR, pipY - pipR, pipR * 2, pipR * 2)

  ctx.save()
  ctx.translate(pipX - 18, pipY + 96)
  ctx.scale(0.90, 0.90)
  const st = applyComputerWorkCycle(rig, localT, {
    rootX: 0,
    deskY: -22,
    floorY: 165,
    facing: 0.35,
    mood: artemMood,
    typingSpeed: 15,
  })
  renderArtem(ctx, rig, st)
  ctx.fillStyle = '#6B4E45'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 4
  ctx.fillRect(-170, -22, 340, 28)
  ctx.strokeRect(-170, -22, 340, 28)
  ctx.restore()
  ctx.restore()

  drawShortsCaption(ctx, captionLines, { progress: 1, accent: '#7047EF' })
}

// ============================================================================
// SCENE 5 (29.0 – 34.0s): REAL EXPORT ZIP & PUBLISHED LIVE SITE (9:16)
// ============================================================================
function renderVerticalScene5(ctx, rig, localT, assets) {
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#171436')
  bg.addColorStop(1, '#2B2161')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  if (localT < 3.15) {
    const inModal = localT >= 1.35
    let focusUX = 1480, focusUY = 140, uiScale = 1.22
    let cursorUX = 1548, cursorUY = 28, clickProg = 0
    let highlightRect = null

    if (!inModal) {
      const z = easeInOutCubic(clamp(localT / 0.9, 0, 1))
      focusUX = lerp(1100, 1520, z)
      focusUY = lerp(320, 120, z)
      uiScale = lerp(1.02, 1.32, z)
      cursorUX = lerp(1280, 1548, z)
      cursorUY = lerp(240, 28, z)
      highlightRect = [1548, 28, 148, 56]
      if (localT >= 0.98) clickProg = (localT - 0.98) / 0.36
    } else {
      const z = easeInOutCubic(clamp((localT - 1.35) / 0.55, 0, 1))
      focusUX = lerp(1520, 800, z)
      focusUY = lerp(120, 440, z)
      uiScale = lerp(1.32, 1.18, z)
      cursorUX = lerp(1548, 800, z)
      cursorUY = lerp(28, 412, z)
      if (localT >= 2.08 && localT < 2.55) clickProg = (localT - 2.08) / 0.45
    }

    drawFocusedBuilderViewport(ctx, {
      img: inModal ? assets.ubb09 : assets.ubb04,
      cardX: 540,
      cardY: 710,
      cardW: 980,
      cardH: 940,
      focusUX,
      focusUY,
      uiScale,
      cursorUX,
      cursorUY,
      clickProg,
      highlightRect,
    })

    if (inModal && localT >= 2.22) {
      const dp = easeOutBack(clamp((localT - 2.22) / 0.32, 0, 1), 1.45)
      ctx.save()
      ctx.translate(540, 1275)
      ctx.scale(dp, dp)
      ctx.fillStyle = '#0F172A'
      ctx.strokeStyle = '#22C55E'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.roundRect(-430, -44, 860, 88, 28)
      ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#4ADE80'
      ctx.font = `800 26px ${FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('✓ Архив собран: index.html + CSS + медиа!', 0, 1)
      ctx.restore()
    }

    drawShortsCaption(
      ctx,
      !inModal
        ? ['Нажимаем кнопку «Экспорт»', 'в правом верхнем углу…']
        : ['Скачиваем готовый автономный', 'ZIP-архив сайта в один клик!'],
      { progress: 1, accent: !inModal ? '#7047EF' : '#22C55E' }
    )
  } else {
    // Published Live Site in Browser (top) + Celebrating Artem & Confetti (bottom)!
    const sub = localT - 3.15
    const pop = easeOutBack(clamp(sub / 0.45, 0, 1), 1.25)

    // Upper card: Live Published Site!
    ctx.save()
    ctx.translate(540, 595)
    ctx.scale(pop, pop)
    const bw = 980, bh = 740

    ctx.shadowColor = 'rgba(34, 197, 94, 0.42)'
    ctx.shadowBlur = 48
    ctx.fillStyle = '#1E1E2E'
    ctx.strokeStyle = '#22C55E'
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 26)
    ctx.fill(); ctx.stroke()
    ctx.shadowBlur = 0

    ctx.fillStyle = '#28283E'
    ctx.beginPath()
    ctx.roundRect(-bw / 2 + 2, -bh / 2 + 2, bw - 4, 68, [24, 24, 0, 0])
    ctx.fill()

    for (const [col, dx] of [['#EF4444', 28], ['#F59E0B', 54], ['#22C55E', 80]]) {
      ctx.fillStyle = col
      ctx.beginPath(); ctx.arc(-bw / 2 + dx, -bh / 2 + 36, 8, 0, Math.PI * 2); ctx.fill()
    }

    ctx.fillStyle = '#121220'
    ctx.strokeStyle = '#22C55E'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.roundRect(-bw / 2 + 112, -bh / 2 + 13, bw - 370, 44, 22)
    ctx.fill(); ctx.stroke()

    ctx.fillStyle = '#22C55E'
    ctx.beginPath(); ctx.arc(-bw / 2 + 140, -bh / 2 + 35, 7, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#4ADE80'
    ctx.font = `700 22px ${FONT}`
    ctx.textBaseline = 'middle'
    ctx.fillText('forma-studio.ru', -bw / 2 + 160, -bh / 2 + 36)

    ctx.fillStyle = '#16A34A'
    ctx.beginPath()
    ctx.roundRect(bw / 2 - 242, -bh / 2 + 13, 222, 44, 22)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 17px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('✓ САЙТ В СЕТИ', bw / 2 - 131, -bh / 2 + 36)
    ctx.textAlign = 'left'

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-bw / 2 + 2, -bh / 2 + 70, bw - 4, bh - 72, [0, 0, 24, 24])
    ctx.clip()
    if (assets.ubb11) ctx.drawImage(assets.ubb11, -bw / 2 + 2, -bh / 2 + 70, bw - 4, bh - 72)
    ctx.restore()
    ctx.restore()

    // Celebrating Artem jumping below!
    ctx.save()
    ctx.translate(540, 1510)
    ctx.scale(1.12, 1.12)
    const st = applyJoyCycle(rig, sub, { rootX: 0, groundY: 0, intensity: 0.98 })
    renderArtem(ctx, rig, st)
    ctx.restore()

    drawVerticalConfetti(ctx, sub, { originX: 540, originY: 620, count: 80 })
    drawShortsCaption(ctx, ['Готово! Полноценный быстрый сайт', 'открыт и готов принимать клиентов!'], {
      progress: sub / 0.28,
      accent: '#22C55E',
    })
  }
}

// ============================================================================
// SCENE 6 (34.0 – 41.0s): INCOMING PAYMENT NOTIFICATIONS CASCADE (9:16)
// ============================================================================
function renderVerticalScene6(ctx, rig, localT) {
  let shake = 0
  if (localT >= 1.85 && localT < 2.35) {
    shake = (1 - (localT - 1.85) / 0.5) * 15
  }

  beginVerticalCamera(ctx, { cx: 540, cy: 960, zoom: 1.0, shake, t: localT })

  const celebrationGlow = clamp((localT - 1.8) / 3.0, 0, 0.88)
  const floorY = 1525
  drawVerticalRoomBackground(ctx, localT + 34, {
    floorY,
    monitorGlow: 0.8,
    moodTint: celebrationGlow,
  })

  // Upper/Center: Giant Smartphone Screen showing +6 000 ₽, +112 000 ₽, +11 000 ₽, +3 000 ₽...
  ctx.save()
  ctx.translate(685, 650)
  ctx.scale(0.98, 0.98)
  drawAnimatedPhoneNotifications(ctx, localT, { x: 0, y: 0 })
  ctx.restore()

  // Lower-Left foreground: Expressive Rigged Artem reacting & dancing ecstatically!
  ctx.save()
  ctx.translate(225, floorY)
  ctx.scale(1.12, 1.12)
  if (localT < 4.25) {
    let exc = 0.15
    if (localT >= 0.45 && localT < 1.85) exc = 0.32
    else if (localT >= 1.85 && localT < 2.95) exc = 0.55
    else if (localT >= 2.95) exc = 0.82
    const st = applyPhoneUseCycle(rig, localT, { rootX: 0, groundY: 0, excitement: exc })
    renderArtem(ctx, rig, st)
  } else {
    const st = applyJoyCycle(rig, localT, { rootX: 0, groundY: 0, intensity: 1.05, holdPhoneR: true })
    renderArtem(ctx, rig, st)
  }
  ctx.restore()

  if (localT >= 4.25) {
    drawVerticalConfetti(ctx, localT - 4.25, { originX: 540, originY: 880, count: 80 })
  }

  endVerticalCamera(ctx)

  if (localT >= 0.45 && localT < 1.85) {
    drawShortsCaption(ctx, ['Первый заказ с сайта:', 'Пополнение +6 000 ₽!'], {
      progress: (localT - 0.45) / 0.25,
      accent: '#22C55E',
    })
  } else if (localT >= 1.85 && localT < 3.65) {
    drawShortsCaption(ctx, ['Ничего себе! +112 000 ₽… +11 000 ₽…', 'клиенты идут один за другим!'], {
      progress: (localT - 1.85) / 0.25,
      accent: '#10B981',
    })
  } else if (localT >= 3.65) {
    drawShortsCaption(ctx, ['Телефон разрывается от заказов —', 'идея выстрелила!'], {
      progress: (localT - 3.65) / 0.25,
      accent: '#4ADE80',
    })
  }
}

// ============================================================================
// SCENE 7 (41.0 – 44.0s): VERTICAL COMMERCIAL FINALE PACKSHOT (9:16)
// ============================================================================
function renderVerticalScene7(ctx, rig, localT, assets) {
  const pull = easeInOutCubic(clamp(localT / 1.8, 0, 1))
  const camZoom = lerp(1.10, 1.0, pull)

  beginVerticalCamera(ctx, { cx: 540, cy: 960, zoom: camZoom, t: localT })
  drawVerticalFinaleBackground(ctx, localT + 41)

  // 1) Top Studio Attribution Pill (y=235)
  const topP = easeOutBack(clamp((localT - 0.08) / 0.45, 0, 1), 1.3)
  ctx.save()
  ctx.translate(540, 235)
  ctx.scale(topP, topP)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'
  ctx.strokeStyle = 'rgba(112, 192, 250, 0.55)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(-295, -40, 590, 80, 40)
  ctx.fill(); ctx.stroke()
  drawUbilartProductionLogo(ctx, -270, -26, 52)
  ctx.fillStyle = '#70C0FA'
  ctx.font = `800 22px ${FONT}`
  ctx.textBaseline = 'middle'
  ctx.fillText('UBILART PRODUCTION ПРЕДСТАВЛЯЕТ', -198, 1)
  ctx.restore()

  // 2) Hero Logo + Title "UBILART BUILDER" (y=505)
  const titleP = easeOutBack(clamp((localT - 0.22) / 0.52, 0, 1), 1.35)
  ctx.save()
  ctx.translate(540, 505)
  ctx.scale(titleP, titleP)
  drawUbilartBuilderLogo(ctx, -52, -155, 104)

  const tg = ctx.createLinearGradient(-420, 0, 420, 0)
  tg.addColorStop(0, '#FFFFFF')
  tg.addColorStop(0.55, '#DDD6FE')
  tg.addColorStop(1, '#70C0FA')
  ctx.fillStyle = tg
  ctx.shadowColor = 'rgba(112, 71, 239, 0.68)'
  ctx.shadowBlur = 34
  ctx.font = `900 88px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('UBILART BUILDER', 0, 26)
  ctx.shadowBlur = 0
  ctx.restore()

  // 3) Subtitle "Создавай сайты. Воплощай идеи." (y=640)
  const subP = clamp((localT - 0.48) / 0.45, 0, 1)
  if (subP > 0.01) {
    ctx.save()
    ctx.globalAlpha = subP
    ctx.translate(540, lerp(665, 640, easeInOutCubic(subP)))
    ctx.fillStyle = '#E2E8F0'
    ctx.font = `700 42px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Создавай сайты. Воплощай идеи.', 0, 0)
    ctx.restore()
  }

  // 4) Prominent Action Domain Button: builder.ubilart.ru (y=790)
  const urlP = easeOutBack(clamp((localT - 0.68) / 0.48, 0, 1), 1.4)
  if (urlP > 0.01) {
    ctx.save()
    ctx.translate(540, 790)
    ctx.scale(urlP, urlP)

    const pulse = 0.5 + 0.5 * Math.sin(localT * 6)
    ctx.shadowColor = `rgba(112, 71, 239, ${(0.58 + pulse * 0.32).toFixed(2)})`
    ctx.shadowBlur = 40

    const btnGrad = ctx.createLinearGradient(-340, -52, 340, 52)
    btnGrad.addColorStop(0, '#7047EF')
    btnGrad.addColorStop(1, '#4F46E5')
    ctx.fillStyle = btnGrad
    ctx.strokeStyle = '#70C0FA'
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.roundRect(-340, -52, 680, 104, 52)
    ctx.fill(); ctx.stroke()
    ctx.shadowBlur = 0

    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 44px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('builder.ubilart.ru', 0, 2)
    ctx.restore()
  }

  if (localT > 0.9) {
    ctx.save()
    ctx.globalAlpha = clamp((localT - 0.9) / 0.4, 0, 1)
    ctx.fillStyle = '#94A3B8'
    ctx.font = `600 24px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('Бесплатно · Прямо в браузере · Без регистрации', 540, 915)
    ctx.restore()
  }

  // 5) Lower Showcase: Floating UI Card on right + Waving Artem on left!
  if (assets.ubb04) {
    const cardP = easeOutBack(clamp((localT - 0.18) / 0.55, 0, 1), 1.25)
    ctx.save()
    ctx.translate(715, 1295)
    ctx.rotate(0.04)
    ctx.scale(cardP, cardP)
    ctx.shadowColor = 'rgba(112, 71, 239, 0.48)'
    ctx.shadowBlur = 42
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#7047EF'
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.roundRect(-290, -182, 580, 364, 22)
    ctx.fill(); ctx.stroke()
    ctx.shadowBlur = 0
    ctx.beginPath()
    ctx.roundRect(-286, -178, 572, 356, 18)
    ctx.clip()
    ctx.drawImage(assets.ubb04, -286, -178, 572, 356)
    ctx.restore()
  }

  ctx.save()
  const artemPop = easeOutBack(clamp(localT / 0.45, 0, 1), 1.2)
  ctx.translate(235, 1615)
  ctx.scale(artemPop * 1.18, artemPop * 1.18)
  const st = applyIdleHandsCycle(rig, localT, { rootX: 0, groundY: 0, waveRight: true })
  renderArtem(ctx, rig, st)
  ctx.restore()

  endVerticalCamera(ctx)
}

// ============================================================================
// VERTICAL DIRECTOR TIMELINE
// ============================================================================
const VERTICAL_SCENES = [
  { id: 1, start: 0.0, end: 8.0, render: renderVerticalScene1 },
  { id: 2, start: 8.0, end: 13.0, render: renderVerticalScene2 },
  { id: 3, start: 13.0, end: 18.0, render: renderVerticalScene3 },
  { id: 4, start: 18.0, end: 29.0, render: renderVerticalScene4 },
  { id: 5, start: 29.0, end: 34.0, render: renderVerticalScene5 },
  { id: 6, start: 34.0, end: 41.0, render: renderVerticalScene6 },
  { id: 7, start: 41.0, end: 44.0, render: renderVerticalScene7 },
]

const WIPE_CUTS = [8.0, 13.0, 34.0, 41.0]
const WIPE_HALF = 0.24

export function createShortsDirector(assets) {
  const rig = createCharacterSkeleton()

  return {
    rig,
    renderFrame(ctx, timeSec) {
      const t = clamp(timeSec, 0, TOTAL_DURATION)
      ctx.clearRect(0, 0, W, H)

      let active = VERTICAL_SCENES[VERTICAL_SCENES.length - 1]
      for (const s of VERTICAL_SCENES) {
        if (t >= s.start && t < s.end) {
          active = s
          break
        }
      }

      active.render(ctx, rig, t - active.start, assets)

      for (const cut of WIPE_CUTS) {
        if (Math.abs(t - cut) < WIPE_HALF) {
          const p = (t - (cut - WIPE_HALF)) / (WIPE_HALF * 2)
          drawVerticalWipeTransition(ctx, p)
        }
      }

      if (t < 0.32) {
        ctx.fillStyle = `rgba(6, 6, 18, ${(1 - t / 0.32).toFixed(3)})`
        ctx.fillRect(0, 0, W, H)
      }
    },
  }
}

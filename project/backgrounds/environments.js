/**
 * 2D Cartoon Environments & Backgrounds for UBILART Builder Commercial
 * Crafted with rich layered depth, warm-vs-cool lighting contrast, and unified art style.
 */

import { clamp, lerp } from '../rigs/boneRig.js'

/**
 * Cozy Creative Studio / Bedroom of Artem (used in Scenes 1, 2, 3, 6)
 */
export function drawRoomBackground(ctx, t, {
  floorY = 860,
  monitorGlow = 0.6,
  moodTint = 0, // -1 gloomy blue (empty pockets), 0 cozy normal, +1 golden/vibrant celebration
} = {}) {
  ctx.save()

  // 1) Wall gradient (extended horizontally to [-360..2280] so camera pans never expose black edges!)
  const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY)
  if (moodTint < -0.2) {
    wallGrad.addColorStop(0, '#1C2038')
    wallGrad.addColorStop(1, '#292F4F')
  } else if (moodTint > 0.3) {
    wallGrad.addColorStop(0, '#271E52')
    wallGrad.addColorStop(1, '#3D2E78')
  } else {
    wallGrad.addColorStop(0, '#222142')
    wallGrad.addColorStop(1, '#33305E')
  }
  ctx.fillStyle = wallGrad
  ctx.fillRect(-360, -120, 2640, floorY + 120)

  // Subtle decorative wallpaper geometric pattern
  ctx.fillStyle = 'rgba(255,255,255,0.025)'
  for (let x = 60; x < 1920; x += 140) {
    for (let y = 50; y < floorY - 40; y += 140) {
      ctx.beginPath()
      ctx.arc(x + ((y / 140) % 2) * 70, y, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // 2) Large Evening Window on Left-Center with Night Skyline & Twinkling Stars
  const wx = 120, wy = 110, ww = 340, wh = 430
  ctx.save()
  ctx.fillStyle = '#0F152B'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 5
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

  // Crescent Moon
  ctx.fillStyle = '#FFF3B0'
  ctx.beginPath()
  ctx.arc(wx + 255, wy + 82, 26, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#121A38'
  ctx.beginPath()
  ctx.arc(wx + 266, wy + 75, 23, 0, Math.PI * 2)
  ctx.fill()

  // Twinkling stars
  const stars = [[60, 55], [125, 95], [180, 48], [85, 160], [295, 145], [150, 130]]
  for (const [sx, sy] of stars) {
    const alpha = 0.45 + 0.45 * Math.sin(t * 3 + sx)
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`
    ctx.beginPath()
    ctx.arc(wx + sx, wy + sy, 2.3, 0, Math.PI * 2)
    ctx.fill()
  }

  // City silhouette
  const buildings = [
    [0, 290, 68, 150],
    [62, 245, 74, 195],
    [130, 310, 60, 130],
    [184, 225, 82, 215],
    [260, 270, 90, 170],
  ]
  for (const [bx, by, bw, bh] of buildings) {
    ctx.fillStyle = '#121732'
    ctx.fillRect(wx + bx, wy + by, bw, bh)
    ctx.fillStyle = 'rgba(255, 214, 120, 0.55)'
    for (let lx = bx + 12; lx < bx + bw - 14; lx += 18) {
      for (let ly = by + 16; ly < by + bh - 30; ly += 24) {
        if ((lx + ly) % 3 !== 0) ctx.fillRect(wx + lx, wy + ly, 8, 11)
      }
    }
  }
  ctx.restore()

  // Window frame Mullions + Sill
  ctx.strokeStyle = '#47427A'
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.roundRect(wx, wy, ww, wh, 16)
  ctx.moveTo(wx + ww / 2, wy)
  ctx.lineTo(wx + ww / 2, wy + wh)
  ctx.moveTo(wx, wy + wh * 0.58)
  ctx.lineTo(wx + ww, wy + wh * 0.58)
  ctx.stroke()
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.strokeRect(wx - 1, wy - 1, ww + 2, wh + 2)

  // Window sill
  ctx.fillStyle = '#534D8A'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(wx - 18, wy + wh - 4, ww + 36, 22, 8)
  ctx.fill()
  ctx.stroke()

  // 3) Framed Design Poster & Floating Bookshelf on Wall
  // Poster
  ctx.save()
  ctx.translate(610, 145)
  ctx.fillStyle = '#2A2650'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(0, 0, 155, 205, 10)
  ctx.fill()
  ctx.stroke()
  const pGrad = ctx.createLinearGradient(14, 14, 141, 191)
  pGrad.addColorStop(0, '#7047EF')
  pGrad.addColorStop(1, '#70C0FA')
  ctx.fillStyle = pGrad
  ctx.beginPath()
  ctx.roundRect(14, 14, 127, 145, 6)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.beginPath()
  ctx.arc(77, 86, 32, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#2A2650'
  ctx.beginPath()
  ctx.moveTo(64, 98)
  ctx.lineTo(77, 68)
  ctx.lineTo(90, 98)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // Floating shelf with books & small plant (right side wall)
  ctx.save()
  ctx.translate(1470, 195)
  ctx.fillStyle = '#5C4438'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(0, 85, 310, 18, 6)
  ctx.fill()
  ctx.stroke()

  const books = [
    [22, 22, 24, 63, '#FF6B8B'],
    [48, 12, 28, 73, '#7047EF'],
    [78, 28, 22, 57, '#38BDF8'],
    [104, 18, 26, 67, '#FBBF24'],
  ]
  for (const [bx, by, bw, bh, col] of books) {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.roundRect(bx, by, bw, bh, 4)
    ctx.fill()
    ctx.stroke()
  }
  // Cute potted succulent on shelf
  ctx.fillStyle = '#E07A5F'
  ctx.beginPath()
  ctx.moveTo(225, 85)
  ctx.lineTo(265, 85)
  ctx.lineTo(272, 52)
  ctx.lineTo(218, 52)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#34D399'
  for (const ang of [-0.5, 0, 0.5]) {
    ctx.save()
    ctx.translate(245, 52)
    ctx.rotate(ang + Math.sin(t * 2) * 0.03)
    ctx.beginPath()
    ctx.ellipse(0, -18, 9, 20, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()

  // 4) Baseboard + Warm Wooden Parquet Floor (extended [-360..2280])
  ctx.fillStyle = '#464175'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.fillRect(-360, floorY - 22, 2640, 22)
  ctx.beginPath()
  ctx.moveTo(-360, floorY - 22)
  ctx.lineTo(2280, floorY - 22)
  ctx.moveTo(-360, floorY)
  ctx.lineTo(2280, floorY)
  ctx.stroke()

  const floorGrad = ctx.createLinearGradient(0, floorY, 0, 1080)
  if (moodTint < -0.2) {
    floorGrad.addColorStop(0, '#3D3759')
    floorGrad.addColorStop(1, '#2A2540')
  } else {
    floorGrad.addColorStop(0, '#59423B')
    floorGrad.addColorStop(1, '#3E2C28')
  }
  ctx.fillStyle = floorGrad
  ctx.fillRect(-360, floorY, 2640, 1240 - floorY)

  // Perspective floorboard lines
  ctx.strokeStyle = 'rgba(27, 22, 48, 0.28)'
  ctx.lineWidth = 2
  for (let y = floorY + 42; y < 1180; y += 48) {
    ctx.beginPath()
    ctx.moveTo(-360, y)
    ctx.lineTo(2280, y)
    ctx.stroke()
  }

  // Cozy oval rug in center
  ctx.fillStyle = moodTint < -0.2 ? '#3A3A68' : '#4E3B8C'
  ctx.strokeStyle = '#6D57B8'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.ellipse(960, floorY + 95, 520, 56, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Ambient monitor glow in room if desk is present
  if (monitorGlow > 0) {
    const glow = ctx.createRadialGradient(1180, 540, 30, 1180, 540, 540)
    glow.addColorStop(0, `rgba(112, 192, 250, ${(0.22 * monitorGlow).toFixed(3)})`)
    glow.addColorStop(1, 'rgba(112, 192, 250, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(500, 80, 1350, 850)
  }

  // Gloomy spotlight vignette if empty pockets comedic pause!
  if (moodTint < -0.3) {
    const vig = ctx.createRadialGradient(960, 620, 180, 960, 620, 980)
    vig.addColorStop(0, 'rgba(10, 12, 28, 0)')
    vig.addColorStop(1, `rgba(8, 10, 24, ${(Math.abs(moodTint) * 0.62).toFixed(3)})`)
    ctx.fillStyle = vig
    ctx.fillRect(0, 0, 1920, 1080)
  }

  ctx.restore()
}

/**
 * Ergonomic Studio Chair (drawn behind seated character)
 */
export function drawDeskChairBack(ctx, chairX, floorY) {
  ctx.save()
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.lineJoin = 'round'

  // Base pedestal & wheels
  ctx.fillStyle = '#2C2F48'
  ctx.fillRect(chairX - 8, floorY - 95, 16, 72)
  ctx.strokeRect(chairX - 8, floorY - 95, 16, 72)

  ctx.beginPath()
  ctx.moveTo(chairX - 58, floorY - 18)
  ctx.lineTo(chairX, floorY - 28)
  ctx.lineTo(chairX + 58, floorY - 18)
  ctx.lineWidth = 7
  ctx.stroke()

  for (const wx of [-58, 0, 58]) {
    ctx.fillStyle = '#191B2B'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(chairX + wx, floorY - 10, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  // Seat cushion & curved backrest
  ctx.fillStyle = '#383D63'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(chairX - 64, floorY - 295, 76, 165, 24)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#4B5282'
  ctx.beginPath()
  ctx.roundRect(chairX - 52, floorY - 120, 118, 26, 12)
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

/**
 * Studio Computer Desk + Keyboard + Mouse + Warm Lamp + Widescreen Monitor
 * Monitor can display either custom Canvas callback `drawScreen(ctx, sx, sy, sw, sh)` or a captured image!
 */
export function drawComputerDeskAndMonitor(ctx, {
  deskX = 560,
  deskY = 700,
  deskW = 860,
  floorY = 890,
  monitorX = 930,
  monitorY = 315,
  monitorW = 540,
  monitorH = 335,
  drawScreen = null,
} = {}) {
  ctx.save()
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.lineJoin = 'round'

  // Desk legs
  ctx.fillStyle = '#2B2F4A'
  ctx.fillRect(deskX + 38, deskY + 22, 20, floorY - deskY - 22)
  ctx.strokeRect(deskX + 38, deskY + 22, 20, floorY - deskY - 22)
  ctx.fillRect(deskX + deskW - 64, deskY + 22, 20, floorY - deskY - 22)
  ctx.strokeRect(deskX + deskW - 64, deskY + 22, 20, floorY - deskY - 22)

  // Warm oak tabletop
  const topGrad = ctx.createLinearGradient(deskX, deskY, deskX, deskY + 26)
  topGrad.addColorStop(0, '#B57B52')
  topGrad.addColorStop(1, '#8D5A38')
  ctx.fillStyle = topGrad
  ctx.beginPath()
  ctx.roundRect(deskX, deskY, deskW, 26, 9)
  ctx.fill()
  ctx.stroke()

  // Warm Desk Lamp on right side of desk
  const lx = deskX + deskW - 95, ly = deskY
  ctx.save()
  // Soft warm cone of light
  const lampGlow = ctx.createRadialGradient(lx - 35, ly - 150, 10, lx - 35, ly - 90, 220)
  lampGlow.addColorStop(0, 'rgba(255, 224, 130, 0.25)')
  lampGlow.addColorStop(1, 'rgba(255, 224, 130, 0)')
  ctx.fillStyle = lampGlow
  ctx.beginPath()
  ctx.arc(lx - 35, ly - 110, 220, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#4B5282'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(lx, ly - 6)
  ctx.lineTo(lx + 18, ly - 105)
  ctx.lineTo(lx - 26, ly - 172)
  ctx.stroke()

  ctx.fillStyle = '#FBBF24'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.ellipse(lx, ly - 4, 28, 7, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(lx - 18, ly - 182)
  ctx.lineTo(lx - 58, ly - 152)
  ctx.lineTo(lx - 14, ly - 140)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // Coffee mug on desk
  ctx.fillStyle = '#7047EF'
  ctx.beginPath()
  ctx.roundRect(deskX + deskW - 195, deskY - 38, 32, 38, 6)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(deskX + deskW - 163, deskY - 19, 9, -Math.PI / 2, Math.PI / 2)
  ctx.stroke()

  // Low-profile Keyboard & Mouse (positioned right where Artem's IK hands type & glide!)
  ctx.fillStyle = '#E2E8F0'
  ctx.beginPath()
  ctx.roundRect(deskX + 115, deskY - 10, 128, 11, 4)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#F8FAFC'
  ctx.beginPath()
  ctx.ellipse(deskX + 278, deskY - 6, 18, 8, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Widescreen Monitor Stand
  const mCenterX = monitorX + monitorW / 2
  ctx.fillStyle = '#323859'
  ctx.beginPath()
  ctx.moveTo(mCenterX - 18, monitorY + monitorH)
  ctx.lineTo(mCenterX + 18, monitorY + monitorH)
  ctx.lineTo(mCenterX + 26, deskY)
  ctx.lineTo(mCenterX - 26, deskY)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#474F7A'
  ctx.beginPath()
  ctx.roundRect(mCenterX - 68, deskY - 9, 136, 10, 5)
  ctx.fill()
  ctx.stroke()

  // Monitor Bezel
  ctx.fillStyle = '#171A2E'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(monitorX, monitorY, monitorW, monitorH, 18)
  ctx.fill()
  ctx.stroke()

  // Inner Screen Viewport
  const pad = 12
  const sx = monitorX + pad
  const sy = monitorY + pad
  const sw = monitorW - pad * 2
  const sh = monitorH - pad * 2 - 8

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(sx, sy, sw, sh, 10)
  ctx.clip()
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(sx, sy, sw, sh)
  if (drawScreen) {
    drawScreen(ctx, sx, sy, sw, sh)
  }
  ctx.restore()

  // Power LED on bottom bezel
  ctx.fillStyle = '#38BDF8'
  ctx.beginPath()
  ctx.arc(mCenterX, monitorY + monitorH - 9, 3, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

/**
 * Macro Floor Close-Up Background for Scene 2 (Coin & Kirieshka Crouton bounce!)
 */
export function drawFloorCloseUpBackground(ctx, t) {
  ctx.save()
  const bg = ctx.createLinearGradient(0, 0, 0, 1080)
  bg.addColorStop(0, '#23203F')
  bg.addColorStop(0.54, '#2F2A54')
  bg.addColorStop(0.55, '#5C443C')
  bg.addColorStop(1, '#3B2924')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1920, 1080)

  // Baseboard
  ctx.fillStyle = '#464175'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 4
  ctx.fillRect(0, 565, 1920, 32)
  ctx.strokeRect(-2, 565, 1924, 32)

  // Parquet planks
  ctx.strokeStyle = 'rgba(24, 16, 36, 0.32)'
  ctx.lineWidth = 2.5
  for (let y = 655; y < 1080; y += 72) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(1920, y)
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * Finale Brand Packshot Background (Scene 7 — Deep Ubilart Cosmic Indigo + Floating Particles)
 */
export function drawFinaleBrandBackground(ctx, t) {
  ctx.save()
  const g = ctx.createRadialGradient(960, 480, 80, 960, 540, 1180)
  g.addColorStop(0, '#1D1847')
  g.addColorStop(0.52, '#0F0D29')
  g.addColorStop(1, '#060612')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 1920, 1080)

  // Soft purple + cyanbrand aura blobs
  const aura1 = ctx.createRadialGradient(620, 420, 20, 620, 420, 480)
  aura1.addColorStop(0, 'rgba(112, 71, 239, 0.34)')
  aura1.addColorStop(1, 'rgba(112, 71, 239, 0)')
  ctx.fillStyle = aura1
  ctx.fillRect(0, 0, 1920, 1080)

  const aura2 = ctx.createRadialGradient(1340, 580, 20, 1340, 580, 460)
  aura2.addColorStop(0, 'rgba(112, 192, 250, 0.25)')
  aura2.addColorStop(1, 'rgba(112, 192, 250, 0)')
  ctx.fillStyle = aura2
  ctx.fillRect(0, 0, 1920, 1080)

  // Subtle grid + glowing particles (inspired by Ubilart Production site1!)
  ctx.strokeStyle = 'rgba(112, 192, 250, 0.055)'
  ctx.lineWidth = 1
  for (let x = 0; x < 1920; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1080); ctx.stroke()
  }
  for (let y = 0; y < 1080; y += 80) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1920, y); ctx.stroke()
  }

  for (let i = 0; i < 28; i++) {
    const px = ((i * 271 + Math.sin(t * 0.8 + i) * 40) % 1920 + 1920) % 1920
    const py = ((i * 163 - t * 24) % 1080 + 1080) % 1080
    const r = 2 + (i % 3) * 1.3
    ctx.fillStyle = i % 2 === 0 ? 'rgba(112, 192, 250, 0.55)' : 'rgba(167, 139, 250, 0.55)'
    ctx.beginPath()
    ctx.arc(px, py, r, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}

/**
 * Props, UI Cards, Physics Items (10₽ Coin & Kirieshka Crouton), Lightbulb,
 * Browser URL Bar, Animated Smartphone Notifications, and Authentic Brand Logos.
 */

import { clamp, lerp, easeOutBack, easeOutElastic, easeInOutCubic } from '../rigs/boneRig.js'

const FONT = "'Rubik', 'Inter', 'DejaVu Sans', sans-serif"

/**
 * Authentic UBILART Production Logo (from site1/public/favicon.svg)
 */
export function drawUbilartProductionLogo(ctx, x, y, size = 64) {
  ctx.save()
  ctx.translate(x, y)
  const s = size / 64
  ctx.scale(s, s)

  ctx.fillStyle = '#070B14'
  ctx.strokeStyle = 'rgba(112, 192, 250, 0.45)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(0, 0, 64, 64, 16)
  ctx.fill()
  ctx.stroke()

  const g = ctx.createLinearGradient(8, 8, 56, 56)
  g.addColorStop(0, '#70C0FA')
  g.addColorStop(1, '#60A0F8')
  ctx.fillStyle = g
  const p = new Path2D('M16 14h9.4v21.4c0 4.9 2.3 7.3 6.6 7.3s6.6-2.4 6.6-7.3V14H48v22c0 9.6-5.9 14.5-16 14.5S16 45.6 16 36V14Z')
  ctx.fill(p)
  ctx.restore()
}

/**
 * Authentic UBILART Builder Logo (from svoikastomer/public/ubilart.svg)
 */
export function drawUbilartBuilderLogo(ctx, x, y, size = 64) {
  ctx.save()
  ctx.translate(x, y)
  const s = size / 44
  ctx.scale(s, s)

  ctx.fillStyle = '#FFFFFF'
  ctx.shadowColor = 'rgba(112, 71, 239, 0.45)'
  ctx.shadowBlur = 18
  ctx.beginPath()
  ctx.roundRect(0, 0, 44, 44, 12)
  ctx.fill()
  ctx.shadowBlur = 0

  ctx.translate(6, 6)
  ctx.fillStyle = '#7047EF'
  const p = new Path2D('M2 3h8v14c0 9 12 9 12 0V3h8v14C30 35 2 35 2 17zM12 3h8v13a4 4 0 0 1-8 0z')
  ctx.fill(p)
  ctx.restore()
}

/**
 * Scene 1: Giant Expensive Web Agency Ad Card (100 000 ₽ / 150 000 ₽ / 200 000 ₽)
 */
export function drawExpensivePriceCard(ctx, {
  x,
  y,
  w = 560,
  h = 148,
  title = 'Разработка сайта',
  price = 'от 100 000 ₽',
  badge = 'ВЕБ-СТУДИЯ «ЛЮКС»',
  accent = '#EF4444',
  progress = 1,
  tilt = 0,
}) {
  if (progress <= 0.01) return
  const scale = easeOutBack(clamp(progress, 0, 1), 1.65)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(scale, scale)

  ctx.shadowColor = 'rgba(12, 10, 28, 0.45)'
  ctx.shadowBlur = 28
  ctx.shadowOffsetY = 12

  ctx.fillStyle = '#FFFFFF'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h / 2, w, h, 22)
  ctx.fill()
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0

  // Red warning stripe on left
  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.roundRect(-w / 2 + 12, -h / 2 + 14, 12, h - 28, 6)
  ctx.fill()

  // Agency pill badge
  ctx.fillStyle = '#FEE2E2'
  ctx.beginPath()
  ctx.roundRect(-w / 2 + 38, -h / 2 + 16, 210, 28, 14)
  ctx.fill()
  ctx.fillStyle = '#B91C1C'
  ctx.font = `700 14px ${FONT}`
  ctx.textBaseline = 'middle'
  ctx.fillText(badge, -w / 2 + 52, -h / 2 + 30)

  // Service title
  ctx.fillStyle = '#1E293B'
  ctx.font = `700 25px ${FONT}`
  ctx.fillText(title, -w / 2 + 38, -h / 2 + 66)

  // HUGE INTENTIONALLY LARGE PRICE!
  ctx.fillStyle = accent
  ctx.font = `900 46px ${FONT}`
  ctx.fillText(price, -w / 2 + 38, -h / 2 + 114)

  ctx.restore()
}

/**
 * Scene 1: Official UBILART PRODUCTION Offer Card (5 000 – 40 000 ₽)
 */
export function drawUbilartOfferCard(ctx, { x, y, w = 740, h = 230, progress = 1 }) {
  if (progress <= 0.01) return
  const scale = easeOutBack(clamp(progress, 0, 1), 1.45)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  // Glowing cyan-blue aura matching site1!
  ctx.shadowColor = 'rgba(96, 160, 248, 0.55)'
  ctx.shadowBlur = 38

  const bg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2)
  bg.addColorStop(0, '#09111E')
  bg.addColorStop(1, '#111E36')
  ctx.fillStyle = bg
  ctx.strokeStyle = '#70C0FA'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h / 2, w, h, 26)
  ctx.fill()
  ctx.stroke()
  ctx.shadowBlur = 0

  drawUbilartProductionLogo(ctx, -w / 2 + 32, -h / 2 + 28, 56)

  ctx.fillStyle = '#70C0FA'
  ctx.font = `800 24px ${FONT}`
  ctx.textBaseline = 'middle'
  ctx.fillText('UBILART PRODUCTION', -w / 2 + 104, -h / 2 + 46)

  ctx.fillStyle = '#94A3B8'
  ctx.font = `500 15px ${FONT}`
  ctx.fillText('Студия веб-разработки и цифрового дизайна', -w / 2 + 104, -h / 2 + 72)

  // Honest studio price range
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 36px ${FONT}`
  ctx.fillText('Разработка сайтов от 5 000 до 40 000 ₽', -w / 2 + 34, -h / 2 + 132)

  ctx.fillStyle = '#CBD5E1'
  ctx.font = `500 18px ${FONT}`
  ctx.fillText('Стоимость зависит от сложности проекта, требований и сроков.', -w / 2 + 34, -h / 2 + 182)

  ctx.restore()
}

/**
 * Scene 2: Physics-Animated 10 Ruble Coin (drops from left pocket, bounces, rings & rolls!)
 */
export function drawRolling10RubleCoin(ctx, localT, { startX = 885, startY = 675, floorY = 865, macro = false } = {}) {
  // Drop starts at localT = 0.82s
  const dt = localT - 0.82
  if (dt < 0) return

  // Multi-bounce damped gravity + horizontal roll
  let y = startY
  let x = startX - Math.min(dt, 1.8) * 78
  let spin = dt * 14
  let ringWave = 0

  const t1 = 0.42
  if (dt < t1) {
    const p = dt / t1
    y = lerp(startY, floorY - 22, p * p)
  } else if (dt < t1 + 0.30) {
    const p = (dt - t1) / 0.30
    y = floorY - 22 - Math.sin(p * Math.PI) * 58
    if (p < 0.35) ringWave = 1 - p / 0.35
  } else if (dt < t1 + 0.52) {
    const p = (dt - (t1 + 0.30)) / 0.22
    y = floorY - 22 - Math.sin(p * Math.PI) * 24
    if (p < 0.4) ringWave = (1 - p / 0.4) * 0.6
  } else {
    const rollT = clamp((dt - (t1 + 0.52)) / 0.65, 0, 1)
    y = floorY - 22 - Math.sin(rollT * Math.PI * 2) * 3 * (1 - rollT)
    spin = (t1 + 0.52) * 14 + easeInOutCubic(rollT) * 5.2
  }

  const r = macro ? 46 : 23

  ctx.save()
  // Contact shadow on floor
  const shadowScale = clamp(1 - (floorY - 22 - y) / 220, 0.3, 1)
  ctx.fillStyle = 'rgba(15, 10, 28, 0.35)'
  ctx.beginPath()
  ctx.ellipse(x, floorY - 3, r * 1.05 * shadowScale, r * 0.28 * shadowScale, 0, 0, Math.PI * 2)
  ctx.fill()

  // Comic sonic "ДЗЫНЬ!" ring arcs on bounce
  if (ringWave > 0.05) {
    ctx.strokeStyle = `rgba(253, 224, 71, ${ringWave.toFixed(2)})`
    ctx.lineWidth = 3
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(x, y - 6, r + 12 + (1 - ringWave) * 18, s > 0 ? -0.9 : Math.PI - 0.5, s > 0 ? -0.2 : Math.PI + 0.2)
      ctx.stroke()
    }
  }

  ctx.translate(x, y)
  ctx.rotate(spin * 0.25)

  // Brass-Gold 10₽ Coin Body
  const cg = ctx.createLinearGradient(-r, -r, r, r)
  cg.addColorStop(0, '#FEF08A')
  cg.addColorStop(0.5, '#EAB308')
  cg.addColorStop(1, '#CA8A04')
  ctx.fillStyle = cg
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = macro ? 4 : 2.8
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Inner milled rim
  ctx.strokeStyle = '#92400E'
  ctx.lineWidth = macro ? 2.4 : 1.5
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2)
  ctx.stroke()

  // Crisp "10 ₽" denomination
  ctx.rotate(-spin * 0.25) // keep text readable once settled!
  ctx.fillStyle = '#451A03'
  ctx.font = `900 ${Math.round(r * 0.72)}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('10₽', 0, 1)

  ctx.restore()
}

/**
 * Scene 2: Physics-Animated Rye Crouton "Кириешка" (drops from right pocket, funny squash-and-stretch bounce!)
 */
export function drawBouncingKirieshka(ctx, localT, { startX = 1035, startY = 675, floorY = 865, macro = false } = {}) {
  const dt = localT - 2.18
  if (dt < 0) return

  let y = startY
  const x = startX + Math.min(dt, 1.1) * 56
  let rot = 0.2
  let sx = 1, sy = 1
  let crumbBurst = 0

  const t1 = 0.38
  if (dt < t1) {
    const p = dt / t1
    y = lerp(startY, floorY - 15, p * p)
    rot = p * 3.4
  } else if (dt < t1 + 0.32) {
    const p = (dt - t1) / 0.32
    y = floorY - 15 - Math.sin(p * Math.PI) * 52
    rot = 3.4 + p * 1.9
    if (p < 0.22) { sx = 1.28; sy = 0.76 }
    crumbBurst = 1 - p
  } else if (dt < t1 + 0.54) {
    const p = (dt - (t1 + 0.32)) / 0.22
    y = floorY - 15 - Math.sin(p * Math.PI) * 22
    rot = 5.3 + p * 0.9
    if (p < 0.25) { sx = 1.16; sy = 0.86 }
  } else {
    y = floorY - 14
    rot = 6.22 // settled flatish!
  }

  const w = macro ? 48 : 26
  const h = macro ? 34 : 18

  ctx.save()
  // Floor shadow
  const shScale = clamp(1 - (floorY - 14 - y) / 200, 0.35, 1)
  ctx.fillStyle = 'rgba(15, 10, 28, 0.32)'
  ctx.beginPath()
  ctx.ellipse(x, floorY - 3, w * 0.72 * shScale, h * 0.28 * shScale, 0, 0, Math.PI * 2)
  ctx.fill()

  // Tiny flying seasoning crumbs on first bounce!
  if (crumbBurst > 0.05) {
    ctx.fillStyle = '#B45309'
    for (const [cx, cy] of [[-18, -22], [16, -26], [-26, -8], [24, -12]]) {
      ctx.beginPath()
      ctx.arc(x + cx * (1.3 - crumbBurst * 0.5), floorY - 12 + cy * (1.2 - crumbBurst * 0.4), 2.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.translate(x, y)
  ctx.scale(sx, sy)
  ctx.rotate(rot)

  // 3D Toasted Rye Crouton Cube ("Кириешка")
  ctx.fillStyle = '#92400E' // darker toasted side
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = macro ? 3.6 : 2.6
  ctx.beginPath()
  ctx.roundRect(-w / 2 + 4, -h / 2 + 4, w, h, 5)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#D97706' // golden crispy face
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h / 2, w, h, 5)
  ctx.fill()
  ctx.stroke()

  // Bread pores & herb seasoning specks
  ctx.fillStyle = '#78350F'
  for (const [px, py, pr] of [[-7, -4, 2.1], [5, -3, 1.8], [-2, 4, 2.2], [8, 4, 1.5]]) {
    const scaleF = macro ? 1.8 : 1
    ctx.beginPath()
    ctx.arc(px * scaleF, py * scaleF, pr * scaleF, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#65A30D' // tiny green herb flecks!
  ctx.beginPath()
  ctx.arc(2, -1, macro ? 2.4 : 1.4, 0, Math.PI * 2)
  ctx.arc(-5, 3, macro ? 2.2 : 1.3, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

/**
 * Scene 3: Glowing Idea Lightbulb above Character's Head!
 */
export function drawGlowingLightbulb(ctx, x, y, progress, t) {
  if (progress <= 0.01) return
  const s = easeOutElastic(clamp(progress, 0, 1))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)

  // Warm radial halo
  const glow = ctx.createRadialGradient(0, -10, 6, 0, -10, 95)
  glow.addColorStop(0, 'rgba(254, 240, 138, 0.92)')
  glow.addColorStop(0.5, 'rgba(250, 204, 21, 0.35)')
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(0, -10, 95, 0, Math.PI * 2)
  ctx.fill()

  // Animated rays around bulb
  ctx.strokeStyle = '#FDE047'
  ctx.lineWidth = 4.5
  ctx.lineCap = 'round'
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.92 + (i / 6) * Math.PI * 0.84
    const r1 = 44 + Math.sin(t * 10 + i) * 3
    const r2 = 62 + Math.sin(t * 10 + i) * 6
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * r1, -12 + Math.sin(a) * r1)
    ctx.lineTo(Math.cos(a) * r2, -12 + Math.sin(a) * r2)
    ctx.stroke()
  }

  // Bulb glass
  const bg = ctx.createRadialGradient(-6, -20, 4, 0, -12, 34)
  bg.addColorStop(0, '#FFFFFF')
  bg.addColorStop(0.45, '#FEF08A')
  bg.addColorStop(1, '#FACC15')
  ctx.fillStyle = bg
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.arc(0, -14, 28, Math.PI * 0.78, Math.PI * 0.22, false)
  ctx.quadraticCurveTo(14, 14, 12, 22)
  ctx.lineTo(-12, 22)
  ctx.quadraticCurveTo(-14, 14, Math.cos(Math.PI * 0.78) * 28, -14 + Math.sin(Math.PI * 0.78) * 28)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Glowing filament
  ctx.strokeStyle = '#EA580C'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-7, 20)
  ctx.lineTo(-7, -6)
  ctx.lineTo(-2, -13)
  ctx.lineTo(3, -6)
  ctx.lineTo(7, -13)
  ctx.lineTo(7, 20)
  ctx.stroke()

  // Screw base
  ctx.fillStyle = '#94A3B8'
  ctx.beginPath()
  ctx.roundRect(-12, 22, 24, 14, 4)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#475569'
  ctx.beginPath()
  ctx.arc(0, 38, 6, 0, Math.PI)
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

/**
 * Scene 3: Browser Window with Real Address Typing:
 * https://oskaaavlad-droid.github.io/svoikastomer/
 */
export function drawBrowserAddressOverlay(ctx, {
  x = 960,
  y = 540,
  w = 1320,
  h = 780,
  typedRatio = 1,
  enterPressed = false,
  previewImg = null,
}) {
  const fullUrl = 'https://oskaaavlad-droid.github.io/svoikastomer/'
  const chars = Math.floor(clamp(typedRatio, 0, 1) * fullUrl.length)
  const visibleUrl = fullUrl.slice(0, chars)

  ctx.save()
  ctx.translate(x - w / 2, y - h / 2)

  ctx.shadowColor = 'rgba(8, 6, 24, 0.55)'
  ctx.shadowBlur = 45
  ctx.fillStyle = '#1E1E2E'
  ctx.strokeStyle = '#7047EF'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(0, 0, w, h, 22)
  ctx.fill()
  ctx.stroke()
  ctx.shadowBlur = 0

  // Top browser chrome bar
  ctx.fillStyle = '#28283E'
  ctx.beginPath()
  ctx.roundRect(2, 2, w - 4, 74, [20, 20, 0, 0])
  ctx.fill()

  // Traffic lights
  const dots = [['#EF4444', 32], ['#F59E0B', 58], ['#22C55E', 84]]
  for (const [col, dx] of dots) {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(dx, 39, 8, 0, Math.PI * 2)
    ctx.fill()
  }

  // Prominent URL Omnibox
  const barX = 126, barY = 15, barW = w - 270, barH = 48
  ctx.fillStyle = '#121220'
  ctx.strokeStyle = enterPressed ? '#22C55E' : '#7047EF'
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.roundRect(barX, barY, barW, barH, 24)
  ctx.fill()
  ctx.stroke()

  // Vector HTTPS Padlock icon (zero emoji tofu!)
  ctx.save()
  ctx.translate(barX + 27, barY + barH / 2)
  ctx.strokeStyle = '#22C55E'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.arc(0, -4, 5, Math.PI, 0)
  ctx.stroke()
  ctx.fillStyle = '#22C55E'
  ctx.beginPath()
  ctx.roundRect(-7, -3, 14, 11, 3)
  ctx.fill()
  ctx.restore()

  // Typed URL text + blinking caret
  ctx.fillStyle = '#F8FAFC'
  ctx.font = `600 22px ${FONT}`
  ctx.fillText(visibleUrl, barX + 48, barY + barH / 2 + 1)

  if (typedRatio < 1) {
    const tw = ctx.measureText(visibleUrl).width
    ctx.fillStyle = '#70C0FA'
    ctx.fillRect(barX + 57 + tw, barY + 12, 3, 24)
  }

  // Enter button badge
  ctx.fillStyle = enterPressed ? '#22C55E' : '#7047EF'
  ctx.beginPath()
  ctx.roundRect(w - 128, 17, 106, 44, 22)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 18px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('Перейти ↵', w - 75, 40)
  ctx.textAlign = 'left'

  // Viewport content
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(2, 76, w - 4, h - 78, [0, 0, 20, 20])
  ctx.clip()
  if (enterPressed && previewImg) {
    ctx.drawImage(previewImg, 2, 76, w - 4, h - 78)
  } else {
    ctx.fillStyle = '#F8FAFC'
    ctx.fillRect(2, 76, w - 4, h - 78)
    drawUbilartBuilderLogo(ctx, w / 2 - 36, h / 2 - 40, 72)
    ctx.fillStyle = '#373549'
    ctx.font = `800 30px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('UBILART Builder', w / 2, h / 2 + 64)
    ctx.fillStyle = '#64748B'
    ctx.font = `500 20px ${FONT}`
    ctx.fillText('Открываем визуальный конструктор сайтов…', w / 2, h / 2 + 102)
  }
  ctx.restore()

  ctx.restore()
}

/**
 * Scene 6: Large Animated Smartphone Overlay with Incoming Payment Notifications!
 * Exact amounts from spec:
 * 1) Пополнение +6 000 ₽
 * 2) Пополнение +112 000 ₽
 * 3) Пополнение +11 000 ₽
 * 4) Пополнение +3 000 ₽
 * + Accelerating cascade of new notifications filling the screen!
 */
export const PAYMENT_NOTIFICATIONS = [
  { time: 0.45, amount: '+6 000 ₽', num: 6000, note: 'Предоплата за лендинг с сайта', highlight: false },
  { time: 1.85, amount: '+112 000 ₽', num: 112000, note: 'Корпоративный заказ · полный пакет!', highlight: true },
  { time: 2.95, amount: '+11 000 ₽', num: 11000, note: 'Дизайн и вёрстка страницы', highlight: false },
  { time: 3.65, amount: '+3 000 ₽', num: 3000, note: 'Экспресс-консультация с сайта', highlight: false },
  { time: 4.15, amount: '+24 500 ₽', num: 24500, note: 'Новый клиент · заявка с сайта', highlight: false },
  { time: 4.52, amount: '+18 000 ₽', num: 18000, note: 'Редизайн главной страницы', highlight: false },
  { time: 4.84, amount: '+45 000 ₽', num: 45000, note: 'Заказ промо-сайта компании', highlight: true },
  { time: 5.12, amount: '+9 500 ₽', num: 9500, note: 'Оплата по форме заказа', highlight: false },
  { time: 5.38, amount: '+32 000 ₽', num: 32000, note: 'Интернет-витрина под ключ', highlight: false },
  { time: 5.62, amount: '+67 000 ₽', num: 67000, note: 'Годовая поддержка проекта', highlight: true },
  { time: 5.86, amount: '+15 000 ₽', num: 15000, note: 'Оплата нового заказа', highlight: false },
]

export function drawAnimatedPhoneNotifications(ctx, localT, { x = 1340, y = 535 } = {}) {
  const pw = 490
  const ph = 880

  // Compute live total balance from arrived notifications (+ initial 10 ₽!)
  let balance = 10
  const arrived = []
  for (const item of PAYMENT_NOTIFICATIONS) {
    if (localT >= item.time) {
      balance += item.num
      arrived.push({ ...item, age: localT - item.time })
    }
  }

  // Slight excited phone buzz vibration on each fresh notification
  let shakeX = 0, shakeY = 0
  const newest = arrived[arrived.length - 1]
  if (newest && newest.age < 0.25) {
    const mag = (1 - newest.age / 0.25) * (newest.highlight ? 10 : 5)
    shakeX = Math.sin(localT * 90) * mag
    shakeY = Math.cos(localT * 75) * mag * 0.6
  }

  ctx.save()
  ctx.translate(x + shakeX, y + shakeY)

  // Glowing aura behind phone
  const glow = ctx.createRadialGradient(0, 0, 60, 0, 0, 420)
  glow.addColorStop(0, 'rgba(34, 197, 94, 0.34)')
  glow.addColorStop(0.55, 'rgba(112, 71, 239, 0.24)')
  glow.addColorStop(1, 'rgba(112, 71, 239, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(0, 0, 420, 0, Math.PI * 2)
  ctx.fill()

  // Outer Titanium Phone Frame
  ctx.fillStyle = '#141728'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 5
  ctx.shadowColor = 'rgba(8, 6, 22, 0.55)'
  ctx.shadowBlur = 36
  ctx.beginPath()
  ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 54)
  ctx.fill()
  ctx.stroke()
  ctx.shadowBlur = 0

  // Inner OLED Screen
  const sx = -pw / 2 + 18, sy = -ph / 2 + 18, sw = pw - 36, sh = ph - 36
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(sx, sy, sw, sh, 40)
  ctx.clip()

  const scrGrad = ctx.createLinearGradient(0, sy, 0, sy + sh)
  scrGrad.addColorStop(0, '#1A1443')
  scrGrad.addColorStop(0.5, '#121836')
  scrGrad.addColorStop(1, '#0C1226')
  ctx.fillStyle = scrGrad
  ctx.fillRect(sx, sy, sw, sh)

  // Dynamic Island + Status Bar
  ctx.fillStyle = '#070811'
  ctx.beginPath()
  ctx.roundRect(-62, sy + 14, 124, 28, 14)
  ctx.fill()

  ctx.fillStyle = '#CBD5E1'
  ctx.font = `700 15px ${FONT}`
  ctx.textBaseline = 'middle'
  ctx.fillText('19:42', sx + 28, sy + 28)
  ctx.textAlign = 'right'
  ctx.fillText('5G · 100%', sx + sw - 26, sy + 28)
  ctx.textAlign = 'left'

  // Live Balance Header Card
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
  ctx.strokeStyle = 'rgba(112, 192, 250, 0.25)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(sx + 20, sy + 58, sw - 40, 108, 22)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#94A3B8'
  ctx.font = `600 16px ${FONT}`
  ctx.fillText('Мой баланс · Заказы с сайта', sx + 40, sy + 86)

  const formattedBal = balance.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'
  ctx.fillStyle = balance > 10 ? '#4ADE80' : '#F8FAFC'
  ctx.font = `900 38px ${FONT}`
  ctx.fillText(formattedBal, sx + 40, sy + 132)

  // Stack of animated push notifications (newest slides in at top, pushing older ones down!)
  const visibleStack = arrived.slice(-6).reverse()
  let curY = sy + 184
  for (let i = 0; i < visibleStack.length; i++) {
    const n = visibleStack[i]
    const pop = easeOutBack(clamp(n.age / 0.28, 0, 1), 1.45)
    const cardH = 96
    ctx.save()
    ctx.translate(0, curY + cardH / 2)
    ctx.scale(lerp(0.82, 1, pop), lerp(0.82, 1, pop))

    ctx.fillStyle = n.highlight ? '#ECFDF5' : 'rgba(255, 255, 255, 0.96)'
    ctx.strokeStyle = n.highlight ? '#10B981' : '#E2E8F0'
    ctx.lineWidth = n.highlight ? 3.2 : 2
    ctx.beginPath()
    ctx.roundRect(sx + 18, -cardH / 2, sw - 36, cardH, 20)
    ctx.fill()
    ctx.stroke()

    // Green bank icon circle
    ctx.fillStyle = '#16A34A'
    ctx.beginPath()
    ctx.arc(sx + 54, 0, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `900 22px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('₽', sx + 54, 1)
    ctx.textAlign = 'left'

    // Exact Title: "Пополнение +6 000 ₽" / "+112 000 ₽" / etc.
    ctx.fillStyle = '#0F172A'
    ctx.font = `800 ${n.highlight ? 23 : 21}px ${FONT}`
    ctx.fillText(`Пополнение ${n.amount}`, sx + 88, -12)

    ctx.fillStyle = '#475569'
    ctx.font = `500 15px ${FONT}`
    ctx.fillText(n.note, sx + 88, 17)

    ctx.restore()
    curY += cardH + 11
  }

  ctx.restore() // end screen clip

  // Overflow floating mini-toasts bursting to the LEFT of the phone during frenzy (localT > 4.25s)!
  if (localT > 4.25) {
    const extras = [
      { t0: 4.3, dx: -435, dy: -215, txt: 'Пополнение +19 000 ₽', rot: -0.05 },
      { t0: 4.7, dx: -445, dy: 25, txt: 'Пополнение +38 000 ₽', rot: 0.04 },
      { t0: 5.1, dx: -430, dy: 245, txt: 'Пополнение +54 000 ₽', rot: -0.04 },
    ]
    for (const ex of extras) {
      if (localT < ex.t0) continue
      const p = easeOutBack(clamp((localT - ex.t0) / 0.32, 0, 1), 1.6)
      ctx.save()
      ctx.translate(ex.dx, ex.dy)
      ctx.rotate(ex.rot)
      ctx.scale(p, p)
      ctx.shadowColor = 'rgba(16, 185, 129, 0.4)'
      ctx.shadowBlur = 20
      ctx.fillStyle = '#FFFFFF'
      ctx.strokeStyle = '#10B981'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.roundRect(-168, -32, 336, 64, 18)
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0
      // Crisp green ruble circle badge
      ctx.fillStyle = '#16A34A'
      ctx.beginPath()
      ctx.arc(-134, 0, 16, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#FFFFFF'
      ctx.font = `900 17px ${FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('₽', -134, 1)

      ctx.fillStyle = '#15803D'
      ctx.font = `800 20px ${FONT}`
      ctx.textAlign = 'left'
      ctx.fillText(ex.txt, -108, 1)
      ctx.restore()
    }
  }

  ctx.restore()
}

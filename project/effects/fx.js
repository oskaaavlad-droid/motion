/**
 * Camera Rig, Scene Transitions, Cursor Click Ripples, Confetti & Callout Badges
 */

import { clamp, lerp, easeInOutCubic, easeOutBack } from '../rigs/boneRig.js'

const FONT = "'Rubik', 'Inter', 'DejaVu Sans', sans-serif"

/**
 * Applies a 2D virtual camera transform centered on (cx, cy) with zoom and optional comedic screen shake.
 */
export function beginCamera(ctx, { cx = 960, cy = 540, zoom = 1, shake = 0, t = 0 } = {}) {
  ctx.save()
  const sx = shake > 0 ? Math.sin(t * 73) * shake : 0
  const sy = shake > 0 ? Math.cos(t * 61) * shake * 0.75 : 0
  ctx.translate(960 + sx, 540 + sy)
  ctx.scale(zoom, zoom)
  ctx.translate(-cx, -cy)
}

export function endCamera(ctx) {
  ctx.restore()
}

/**
 * Crisp Animated Vector Cursor + Click Ripple Ring (for interacting with real UBILART Builder UI!)
 */
export function drawAnimatedCursor(ctx, x, y, { clicking = 0, scale = 1.35 } = {}) {
  ctx.save()
  ctx.translate(x, y)

  // Click ripple ring
  if (clicking > 0.02) {
    const r = lerp(8, 52, clicking)
    const alpha = (1 - clicking) * 0.85
    ctx.strokeStyle = `rgba(112, 71, 239, ${alpha.toFixed(2)})`
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = `rgba(112, 192, 250, ${(alpha * 0.35).toFixed(2)})`
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2)
    ctx.fill()
  }

  const pressScale = clicking > 0 && clicking < 0.35 ? 0.86 : 1.0
  ctx.scale(scale * pressScale, scale * pressScale)

  ctx.shadowColor = 'rgba(15, 12, 34, 0.45)'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 4

  ctx.fillStyle = '#FFFFFF'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 2.6
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, 26)
  ctx.lineTo(7, 20)
  ctx.lineTo(12, 31)
  ctx.lineTo(17, 28.5)
  ctx.lineTo(12, 18)
  ctx.lineTo(20, 18)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

/**
 * Celebration Confetti Burst (deterministic particle system for Scene 5 & Scene 6!)
 */
export function drawConfettiBurst(ctx, elapsed, { originX = 960, originY = 380, count = 65 } = {}) {
  if (elapsed <= 0 || elapsed > 4.5) return
  ctx.save()
  const colors = ['#7047EF', '#70C0FA', '#4ADE80', '#FACC15', '#FB7185', '#A78BFA']
  for (let i = 0; i < count; i++) {
    const seed1 = Math.sin(i * 12.9898) * 43758.5453
    const r1 = seed1 - Math.floor(seed1)
    const seed2 = Math.sin(i * 78.233) * 24634.6345
    const r2 = seed2 - Math.floor(seed2)

    const angle = -Math.PI + r1 * Math.PI // upward hemisphere + wide spread
    const speed = 220 + r2 * 560
    const vx = Math.cos(angle) * speed * 1.15
    const vy = Math.sin(angle) * speed - 140
    const gravity = 460

    const px = originX + vx * elapsed
    const py = originY + vy * elapsed + 0.5 * gravity * elapsed * elapsed
    const fade = clamp(1 - Math.max(0, elapsed - 2.6) / 1.8, 0, 1)
    if (fade <= 0.01 || py > 1120) continue

    ctx.save()
    ctx.globalAlpha = fade
    ctx.translate(px, py)
    ctx.rotate(elapsed * (4 + (i % 5)) + i)
    ctx.fillStyle = colors[i % colors.length]
    ctx.fillRect(-7, -4, 14, 8)
    ctx.restore()
  }
  ctx.restore()
}

/**
 * Sleek Diagonal / Iris Wipe Transition Between Scenes
 */
export function drawDiagonalWipeTransition(ctx, progress) {
  // progress: 0 -> 0.5 covers screen, 0.5 -> 1.0 uncovers next scene
  if (progress <= 0.001 || progress >= 0.999) return
  ctx.save()
  const p = easeInOutCubic(clamp(progress < 0.5 ? progress * 2 : (1 - progress) * 2, 0, 1))
  const slant = 240
  const span = (1920 + slant * 2) * p

  const grad = ctx.createLinearGradient(0, 0, 1920, 1080)
  grad.addColorStop(0, '#7047EF')
  grad.addColorStop(1, '#38BDF8')
  ctx.fillStyle = grad

  ctx.beginPath()
  if (progress < 0.5) {
    ctx.moveTo(-slant, 0)
    ctx.lineTo(-slant + span, 0)
    ctx.lineTo(-slant * 2 + span, 1080)
    ctx.lineTo(-slant * 2, 1080)
  } else {
    ctx.moveTo(1920 + slant - span, 0)
    ctx.lineTo(1920 + slant, 0)
    ctx.lineTo(1920, 1080)
    ctx.lineTo(1920 - span, 1080)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/**
 * Floating UI Pill Caption / Story Subtitle Banner (clean, readable, non-intrusive)
 */
export function drawCaptionPill(ctx, text, { x = 960, y = 995, progress = 1, accent = '#7047EF' } = {}) {
  if (!text || progress <= 0.01) return
  const s = easeOutBack(clamp(progress, 0, 1), 1.35)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)

  ctx.font = `700 24px ${FONT}`
  const tw = ctx.measureText(text).width
  const pw = tw + 64
  const ph = 56

  ctx.shadowColor = 'rgba(10, 8, 26, 0.48)'
  ctx.shadowBlur = 22
  ctx.fillStyle = 'rgba(18, 16, 38, 0.90)'
  ctx.strokeStyle = accent
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 28)
  ctx.fill()
  ctx.stroke()
  ctx.shadowBlur = 0

  ctx.fillStyle = '#FFFFFF'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 0, 1)
  ctx.restore()
}

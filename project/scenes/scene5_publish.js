/**
 * SCENE 5 (29.0 – 34.0s, localT 0.0 – 5.0s): EXPORTING & PUBLISHING THE FINISHED WEBSITE
 * Strictly uses the REAL UBILART Builder workflow (no fake menus!):
 * 0.0..1.4s: Camera zooms toward the real purple "Экспорт" button in top-right of UBILART Builder;
 *            cursor moves onto "Экспорт" with glowing highlight ring & clicks it!
 * 1.4..3.1s: Real "Экспорт" modal opens (09_export_modal.png) showing "Скачать ZIP сайта",
 *            "Сохранить проект (.ubbx)", "Проект JSON", "Посмотреть код".
 *            Cursor clicks "Скачать ZIP сайта" -> ZIP archive builds & downloads cleanly!
 * 3.1..5.0s: The finished live website opens in the browser at its published address
 *            (11_published_live_site.png) with celebration confetti & ecstatic Artem!
 */

import { clamp, lerp, easeInOutCubic, easeOutBack } from '../rigs/boneRig.js'
import { renderArtem } from '../characters/artem.js'
import { applyComputerWorkCycle, applyJoyCycle } from '../animations/cycles.js'
import { beginCamera, endCamera, drawAnimatedCursor, drawConfettiBurst, drawCaptionPill } from '../effects/fx.js'

const FONT = "'Rubik', 'Inter', 'DejaVu Sans', sans-serif"

export function renderScene5(ctx, rig, localT, assets) {
  const fx = 110, fy = 46, fw = 1700, fh = 940
  const mapUI = (ux, uy) => [fx + (ux / 1600) * fw, fy + (uy / 960) * fh]

  const bg = ctx.createLinearGradient(0, 0, 1920, 1080)
  bg.addColorStop(0, '#171436')
  bg.addColorStop(1, '#2B2161')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1920, 1080)

  if (localT < 3.15) {
    // Phase 1 (0..1.35s): Zoom in on real top-right "Экспорт" button & click!
    // Phase 2 (1.35..3.15s): Real Export Modal opens -> click "Скачать ZIP сайта"!
    const inModal = localT >= 1.35
    let camX = 960, camY = 515, camZoom = 1.0

    if (!inModal) {
      const z = easeInOutCubic(clamp(localT / 0.95, 0, 1))
      camZoom = lerp(1.02, 1.52, z)
      camX = lerp(960, 1380, z)
      camY = lerp(515, 255, z)
    } else {
      const z = easeInOutCubic(clamp((localT - 1.35) / 0.55, 0, 1))
      camZoom = lerp(1.52, 1.28, z)
      camX = lerp(1380, 960, z)
      camY = lerp(255, 480, z)
    }

    beginCamera(ctx, { cx: camX, cy: camY, zoom: camZoom, t: localT })

    ctx.save()
    ctx.shadowColor = 'rgba(8, 6, 24, 0.62)'
    ctx.shadowBlur = 46
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#7047EF'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(fx - 4, fy - 4, fw + 8, fh + 8, 20)
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(fx, fy, fw, fh, 16)
    ctx.clip()
    const img = inModal ? assets.ubb09 : assets.ubb04
    if (img) ctx.drawImage(img, fx, fy, fw, fh)
    ctx.restore()

    // Glowing visual emphasis around the real "Экспорт" button before click!
    const [expX, expY] = mapUI(1548, 28)
    if (!inModal) {
      const pulse = 0.5 + 0.5 * Math.sin(localT * 14)
      ctx.strokeStyle = `rgba(112, 71, 239, ${(0.55 + pulse * 0.4).toFixed(2)})`
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.roundRect(expX - 62, expY - 24, 124, 48, 14)
      ctx.stroke()
    }

    // Cursor movement & clicks
    let cx = expX, cy = expY, clickProg = 0
    if (!inModal) {
      const p = easeInOutCubic(clamp(localT / 0.9, 0, 1))
      cx = lerp(expX - 240, expX, p)
      cy = lerp(expY + 180, expY, p)
      if (localT >= 0.98) clickProg = (localT - 0.98) / 0.36
    } else {
      const [zipX, zipY] = mapUI(800, 412) // Real "Скачать ZIP сайта" primary button inside Export modal!
      const p = easeInOutCubic(clamp((localT - 1.35) / 0.65, 0, 1))
      cx = lerp(expX, zipX, p)
      cy = lerp(expY, zipY, p)
      if (localT >= 2.08 && localT < 2.55) clickProg = (localT - 2.08) / 0.45

      // Authentic browser download pill confirmation after clicking "Скачать ZIP сайта" (2.25..3.15s)
      if (localT >= 2.22) {
        const dp = easeOutBack(clamp((localT - 2.22) / 0.32, 0, 1), 1.5)
        ctx.save()
        ctx.translate(960, 695)
        ctx.scale(dp, dp)
        ctx.fillStyle = '#0F172A'
        ctx.strokeStyle = '#22C55E'
        ctx.lineWidth = 3.5
        ctx.beginPath()
        ctx.roundRect(-310, -36, 620, 72, 22)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#4ADE80'
        ctx.font = `800 21px ${FONT}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('✓ Архив сайта собран: index.html + CSS + медиа!', 0, 1)
        ctx.restore()
      }
    }

    drawAnimatedCursor(ctx, cx, cy, { clicking: clamp(clickProg, 0, 1), scale: 1.45 })
    ctx.restore()
    endCamera(ctx)
  } else {
    // Phase 3 (3.15..5.0s): Published Live Website in Browser + Confetti + Celebrating Artem!
    const sub = localT - 3.15
    const pop = easeOutBack(clamp(sub / 0.45, 0, 1), 1.25)

    // Left: Celebrating Artem jumping with joy!
    const st = applyJoyCycle(rig, sub, { rootX: 315, groundY: 915, intensity: 0.95 })
    renderArtem(ctx, rig, st)

    // Right: Published Live Site Browser Window showing real exported index.html!
    ctx.save()
    ctx.translate(1195, 510)
    ctx.scale(pop, pop)
    const bw = 1220, bh = 790

    ctx.shadowColor = 'rgba(34, 197, 94, 0.38)'
    ctx.shadowBlur = 48
    ctx.fillStyle = '#1E1E2E'
    ctx.strokeStyle = '#22C55E'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 22)
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0

    // Browser address bar with green "САЙТ ОПУБЛИКОВАН" badge
    ctx.fillStyle = '#28283E'
    ctx.beginPath()
    ctx.roundRect(-bw / 2 + 2, -bh / 2 + 2, bw - 4, 66, [20, 20, 0, 0])
    ctx.fill()

    for (const [col, dx] of [['#EF4444', 28], ['#F59E0B', 52], ['#22C55E', 76]]) {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(-bw / 2 + dx, -bh / 2 + 35, 7.5, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = '#121220'
    ctx.strokeStyle = '#22C55E'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(-bw / 2 + 112, -bh / 2 + 13, bw - 375, 42, 21)
    ctx.fill()
    ctx.stroke()

    // Online status dot + live URL
    ctx.fillStyle = '#22C55E'
    ctx.beginPath()
    ctx.arc(-bw / 2 + 138, -bh / 2 + 34, 6.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#4ADE80'
    ctx.font = `700 18px ${FONT}`
    ctx.textBaseline = 'middle'
    ctx.fillText('https://artem-design.github.io/', -bw / 2 + 156, -bh / 2 + 35)

    // Published green pill
    ctx.fillStyle = '#16A34A'
    ctx.beginPath()
    ctx.roundRect(bw / 2 - 245, -bh / 2 + 13, 224, 42, 21)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 16px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('✓ САЙТ В СЕТИ', bw / 2 - 133, -bh / 2 + 35)
    ctx.textAlign = 'left'

    // Real exported live website screenshot inside browser viewport!
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-bw / 2 + 2, -bh / 2 + 68, bw - 4, bh - 70, [0, 0, 20, 20])
    ctx.clip()
    if (assets.ubb11) {
      ctx.drawImage(assets.ubb11, -bw / 2 + 2, -bh / 2 + 68, bw - 4, bh - 70)
    }
    ctx.restore()

    ctx.restore()

    // Celebration Confetti Burst!
    drawConfettiBurst(ctx, sub, { originX: 1150, originY: 320, count: 75 })
  }

  if (localT < 1.4) {
    drawCaptionPill(ctx, 'Нажимаем кнопку «Экспорт» в правом верхнем углу…', {
      progress: localT / 0.25,
      accent: '#7047EF',
    })
  } else if (localT < 3.15) {
    drawCaptionPill(ctx, 'Скачиваем готовый автономный ZIP сайта в один клик!', {
      progress: (localT - 1.4) / 0.25,
      accent: '#22C55E',
    })
  } else {
    drawCaptionPill(ctx, 'Готово! Собственный сайт опубликован и открыт для клиентов!', {
      progress: (localT - 3.15) / 0.25,
      accent: '#22C55E',
    })
  }
}

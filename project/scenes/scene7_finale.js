/**
 * SCENE 7 (41.0 – 44.0s, localT 0.0 – 3.0s): COMMERCIAL FINALE PACKSHOT
 * Balanced broadcast-grade layout with zero overlaps:
 * - Left (x=255): Happy Artem waving warmly
 * - Center (x=835): Ubilart Production badge + UBILART BUILDER hero title + subtitle + URL button
 * - Right (x=1615): Sleek floating preview card of real UBILART Builder
 */

import { clamp, lerp, easeInOutCubic, easeOutBack } from '../rigs/boneRig.js'
import { renderArtem } from '../characters/artem.js'
import { applyIdleHandsCycle } from '../animations/cycles.js'
import { drawFinaleBrandBackground } from '../backgrounds/environments.js'
import { drawUbilartProductionLogo, drawUbilartBuilderLogo } from '../props/items.js'
import { beginCamera, endCamera } from '../effects/fx.js'

const FONT = "'Rubik', 'Inter', 'DejaVu Sans', sans-serif"

export function renderScene7(ctx, rig, localT, assets) {
  const pull = easeInOutCubic(clamp(localT / 1.8, 0, 1))
  const camZoom = lerp(1.12, 1.0, pull)

  beginCamera(ctx, { cx: 960, cy: 540, zoom: camZoom, t: localT })
  drawFinaleBrandBackground(ctx, localT + 41)

  // Right: Floating angled preview card of real UBILART Builder (cleanly clear of center typography!)
  if (assets.ubb04) {
    const cardP = easeOutBack(clamp((localT - 0.18) / 0.55, 0, 1), 1.25)
    ctx.save()
    ctx.translate(1615, 525)
    ctx.rotate(0.05)
    ctx.scale(cardP * 0.84, cardP * 0.84)
    ctx.shadowColor = 'rgba(112, 71, 239, 0.45)'
    ctx.shadowBlur = 40
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#7047EF'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(-295, -185, 590, 370, 20)
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.beginPath()
    ctx.roundRect(-291, -181, 582, 362, 16)
    ctx.clip()
    ctx.drawImage(assets.ubb04, -291, -181, 582, 362)
    ctx.restore()
  }

  // Left: Happy Artem waving warmly to viewer!
  ctx.save()
  const artemPop = easeOutBack(clamp(localT / 0.45, 0, 1), 1.2)
  ctx.translate(235, 885)
  ctx.scale(artemPop * 1.05, artemPop * 1.05)
  const st = applyIdleHandsCycle(rig, localT, { rootX: 0, groundY: 0, waveRight: true })
  renderArtem(ctx, rig, st)
  ctx.restore()

  const heroX = 835

  // Top Studio Attribution Badge: Ubilart Production (generous pill width!)
  const topP = easeOutBack(clamp((localT - 0.08) / 0.45, 0, 1), 1.3)
  ctx.save()
  ctx.translate(heroX, 145)
  ctx.scale(topP, topP)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)'
  ctx.strokeStyle = 'rgba(112, 192, 250, 0.5)'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.roundRect(-265, -36, 530, 72, 36)
  ctx.fill()
  ctx.stroke()
  drawUbilartProductionLogo(ctx, -244, -24, 48)
  ctx.fillStyle = '#70C0FA'
  ctx.font = `800 20px ${FONT}`
  ctx.textBaseline = 'middle'
  ctx.fillText('UBILART PRODUCTION ПРЕДСТАВЛЯЕТ', -180, 1)
  ctx.restore()

  // Center Hero Title Lockup: Logo + "UBILART BUILDER"
  const titleP = easeOutBack(clamp((localT - 0.22) / 0.52, 0, 1), 1.35)
  ctx.save()
  ctx.translate(heroX, 390)
  ctx.scale(titleP, titleP)

  drawUbilartBuilderLogo(ctx, -45, -135, 90)

  const tg = ctx.createLinearGradient(-360, 0, 360, 0)
  tg.addColorStop(0, '#FFFFFF')
  tg.addColorStop(0.55, '#DDD6FE')
  tg.addColorStop(1, '#70C0FA')
  ctx.fillStyle = tg
  ctx.shadowColor = 'rgba(112, 71, 239, 0.65)'
  ctx.shadowBlur = 32
  ctx.font = `900 84px ${FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('UBILART BUILDER', 0, 22)
  ctx.shadowBlur = 0
  ctx.restore()

  // Subtitle: "Создавай сайты. Воплощай идеи."
  const subP = clamp((localT - 0.48) / 0.45, 0, 1)
  if (subP > 0.01) {
    ctx.save()
    ctx.globalAlpha = subP
    ctx.translate(heroX, lerp(530, 508, easeInOutCubic(subP)))
    ctx.fillStyle = '#E2E8F0'
    ctx.font = `700 38px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Создавай сайты. Воплощай идеи.', 0, 0)
    ctx.restore()
  }

  // Prominent Action URL Pill: https://oskaaavlad-droid.github.io/svoikastomer/
  const urlP = easeOutBack(clamp((localT - 0.68) / 0.48, 0, 1), 1.4)
  if (urlP > 0.01) {
    ctx.save()
    ctx.translate(heroX, 650)
    ctx.scale(urlP, urlP)

    const pulse = 0.5 + 0.5 * Math.sin(localT * 6)
    ctx.shadowColor = `rgba(112, 71, 239, ${(0.55 + pulse * 0.3).toFixed(2)})`
    ctx.shadowBlur = 36

    const btnGrad = ctx.createLinearGradient(-410, -44, 410, 44)
    btnGrad.addColorStop(0, '#7047EF')
    btnGrad.addColorStop(1, '#4F46E5')
    ctx.fillStyle = btnGrad
    ctx.strokeStyle = '#70C0FA'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(-420, -44, 840, 88, 44)
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0

    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 27px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('https://oskaaavlad-droid.github.io/svoikastomer/', 0, 1)
    ctx.restore()
  }

  if (localT > 0.9) {
    ctx.save()
    ctx.globalAlpha = clamp((localT - 0.9) / 0.4, 0, 1)
    ctx.fillStyle = '#94A3B8'
    ctx.font = `600 20px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('Бесплатно · Прямо в браузере · Без регистрации и серверов', heroX, 770)
    ctx.restore()
  }

  endCamera(ctx)
}

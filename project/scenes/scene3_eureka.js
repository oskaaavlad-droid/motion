/**
 * SCENE 3 (13.0 – 18.0s, localT 0.0 – 5.0s): UNEXPECTED SOLUTION — EUREKA!
 * Clean unobstructed staging:
 * 0.0..1.75s: Artem stands in clear center-left space (rootX=690) with glowing lightbulb above his head
 *             and UBILART BUILDER thought bubble cleanly to his right (x=1220)!
 * 1.75..2.75s: Artem sprints briskly to his computer desk on the right!
 * 2.75..5.0s: Seated at desk, types exact URL https://oskaaavlad-droid.github.io/svoikastomer/
 *             and camera zooms smoothly into the real UBILART Builder interface!
 */

import { clamp, lerp, easeInOutCubic, easeOutBack } from '../rigs/boneRig.js'
import { renderArtem } from '../characters/artem.js'
import { applyEurekaPose, applyRunCycle, applyComputerWorkCycle } from '../animations/cycles.js'
import { drawRoomBackground, drawDeskChairBack, drawComputerDeskAndMonitor } from '../backgrounds/environments.js'
import { drawGlowingLightbulb, drawUbilartBuilderLogo, drawBrowserAddressOverlay } from '../props/items.js'
import { beginCamera, endCamera, drawCaptionPill } from '../effects/fx.js'

const FONT = "'Rubik', 'Inter', 'DejaVu Sans', sans-serif"

export function renderScene3(ctx, rig, localT, assets) {
  if (localT < 2.75) {
    const isRunning = localT >= 1.75
    const runProg = clamp((localT - 1.75) / 0.95, 0, 1)
    const camZoom = isRunning ? lerp(1.12, 1.0, runProg) : lerp(1.18, 1.12, localT / 1.75)
    const camX = isRunning ? lerp(880, 960, runProg) : 880

    beginCamera(ctx, { cx: camX, cy: 575, zoom: camZoom, t: localT })
    drawRoomBackground(ctx, localT + 13, { floorY: 875, monitorGlow: 0.65, moodTint: 0.28 })

    if (!isRunning) {
      // Unobstructed Eureka Spotlight Shot!
      const st = applyEurekaPose(rig, localT, { rootX: 650, groundY: 875 })
      renderArtem(ctx, rig, st)

      const headTopY = rig.bones.neck.worldEnd.y - 126
      drawGlowingLightbulb(ctx, 655, headTopY, (localT - 0.06) / 0.42, localT)

      if (localT >= 0.30) {
        const tp = easeOutBack(clamp((localT - 0.30) / 0.35, 0, 1), 1.45)
        ctx.save()
        ctx.translate(1155, 455)
        ctx.scale(tp, tp)
        ctx.shadowColor = 'rgba(112, 71, 239, 0.48)'
        ctx.shadowBlur = 34
        ctx.fillStyle = '#FFFFFF'
        ctx.strokeStyle = '#7047EF'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.roundRect(-240, -90, 480, 180, 28)
        ctx.fill()
        ctx.stroke()
        ctx.shadowBlur = 0

        // Thought connector bubbles
        ctx.beginPath(); ctx.arc(-275, 42, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        ctx.beginPath(); ctx.arc(-312, 62, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke()

        drawUbilartBuilderLogo(ctx, -206, -54, 68)
        ctx.fillStyle = '#1E1B4B'
        ctx.font = `900 30px ${FONT}`
        ctx.textBaseline = 'middle'
        ctx.fillText('UBILART BUILDER!', -118, -28)
        ctx.fillStyle = '#7047EF'
        ctx.font = `700 21px ${FONT}`
        ctx.fillText('Создам крутой сайт сам —', -118, 14)
        ctx.fillStyle = '#475569'
        ctx.font = `600 18px ${FONT}`
        ctx.fillText('бесплатно прямо в браузере!', -118, 46)
        ctx.restore()
      }
    } else {
      // Energetic sprint toward computer desk on right!
      drawDeskChairBack(ctx, 1110, 875)
      drawComputerDeskAndMonitor(ctx, {
        deskX: 1155,
        deskY: 700,
        deskW: 680,
        floorY: 875,
        monitorX: 1320,
        monitorY: 330,
        monitorW: 460,
        monitorH: 300,
        drawScreen: (sctx, sx, sy, sw, sh) => {
          sctx.fillStyle = '#1E1B4B'
          sctx.fillRect(sx, sy, sw, sh)
          drawUbilartBuilderLogo(sctx, sx + sw / 2 - 26, sy + sh / 2 - 26, 52)
        },
      })

      const curX = lerp(650, 1095, easeInOutCubic(runProg))
      ctx.strokeStyle = 'rgba(112, 192, 250, 0.7)'
      ctx.lineWidth = 4.5
      ctx.lineCap = 'round'
      for (const [dy, len] of [[-195, 105], [-135, 135], [-75, 95]]) {
        ctx.beginPath()
        ctx.moveTo(curX - 68, 875 + dy)
        ctx.lineTo(curX - 68 - len, 875 + dy)
        ctx.stroke()
      }
      const st = applyRunCycle(rig, localT, { rootX: curX, groundY: 875, speed: 3.6, dir: 1 })
      renderArtem(ctx, rig, st)
    }

    endCamera(ctx)
  } else {
    // Phase 3 (2.75..5.0s): Typing real URL + smooth zoom into real UBILART Builder!
    const subT = localT - 2.75
    const typedRatio = clamp(subT / 1.35, 0, 1)
    const enterPressed = subT >= 1.48
    const zoomIntoEditor = clamp((subT - 1.68) / 0.57, 0, 1)
    const zEase = easeInOutCubic(zoomIntoEditor)

    const camZoom = lerp(1.0, 1.42, zEase)
    const camX = lerp(960, 1145, zEase)
    const camY = lerp(540, 525, zEase)

    beginCamera(ctx, { cx: camX, cy: camY, zoom: camZoom, t: localT })
    drawRoomBackground(ctx, localT + 13, { floorY: 880, monitorGlow: 0.9, moodTint: 0.3 })

    drawDeskChairBack(ctx, 252, 880)
    const st = applyComputerWorkCycle(rig, localT, {
      rootX: 270,
      deskY: 715,
      floorY: 880,
      facing: 0.45,
      mood: enterPressed ? 'happy' : 'focused',
      typingSpeed: 18,
      urlTyping: !enterPressed,
    })
    renderArtem(ctx, rig, st)

    drawBrowserAddressOverlay(ctx, {
      x: 1145,
      y: 525,
      w: 1310,
      h: 810,
      typedRatio,
      enterPressed,
      previewImg: assets.ubb01,
    })

    endCamera(ctx)
  }

  if (localT < 1.8) {
    drawCaptionPill(ctx, 'Стоп! Ведь есть новый конструктор UBILART Builder!', {
      progress: localT / 0.28,
      accent: '#FACC15',
    })
  } else {
    drawCaptionPill(ctx, 'Открываем https://oskaaavlad-droid.github.io/svoikastomer/', {
      progress: (localT - 1.8) / 0.28,
      accent: '#7047EF',
    })
  }
}

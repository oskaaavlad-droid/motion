/**
 * SCENE 4 (18.0 – 29.0s, localT 0.0 – 11.0s): BUILDING THE SITE IN REAL UBILART BUILDER
 * Uses 100% genuine captured screens of https://oskaaavlad-droid.github.io/svoikastomer/
 * combined with dynamic camera pans/zooms, animated cursor clicks, and live rigged Artem!
 *
 * Sub-beats:
 * 0.0..2.1s: Real Editor opens (01_editor_open.png) — Layers tree, Canvas, Design Inspector
 * 2.1..4.5s: Editing Heading ("Артём Дизайн") + styling CTA button #7047EF (03 -> 04_styled_hero.png)
 * 4.5..6.8s: Switching to "Секции" mode & adding "Преимущества" + "Элементы" library (05 -> 06)
 * 6.8..9.0s: Adding smooth "Fade" ("Затухание") animation in "Анимация" tab (07_animation_tab.png)
 * 9.0..11.0s: Checking finished site in real "Предпросмотр" modal (08_preview_modal.png) + Artem thumbs-up!
 */

import { clamp, lerp, easeInOutCubic, easeOutBack } from '../rigs/boneRig.js'
import { renderArtem } from '../characters/artem.js'
import { applyComputerWorkCycle } from '../animations/cycles.js'
import { beginCamera, endCamera, drawAnimatedCursor, drawCaptionPill } from '../effects/fx.js'

const FONT = "'Rubik', 'Inter', 'DejaVu Sans', sans-serif"

export function renderScene4(ctx, rig, localT, assets) {
  // Determine active real UBILART Builder screen & camera focus
  let currentImg = assets.ubb01
  let nextImg = null
  let crossfade = 0

  let camX = 960
  let camY = 515
  let camZoom = 1.0

  // Cursor keyframes in 1600x960 mapped onto monitor canvas (frameX=110, frameY=55, frameW=1700, frameH=920)
  const fx = 110, fy = 46, fw = 1700, fh = 940
  const mapUI = (ux, uy) => [fx + (ux / 1600) * fw, fy + (uy / 960) * fh]

  let cursorPos = mapUI(620, 420)
  let clickProg = 0
  let stepLabel = '1. Открываем визуальный редактор UBILART Builder в браузере'
  let artemMood = 'focused'

  if (localT < 2.1) {
    currentImg = assets.ubb01
    const p = easeInOutCubic(localT / 2.1)
    camZoom = lerp(1.06, 1.0, p)
    const [cx1, cy1] = mapUI(800, 480)
    const [cx2, cy2] = mapUI(530, 420)
    cursorPos = [lerp(cx1, cx2, p), lerp(cy1, cy2, p)]
    if (localT > 1.65) clickProg = (localT - 1.65) / 0.4
    stepLabel = 'Настоящий интерфейс UBILART Builder: Слои, Холст и Инспектор'
  } else if (localT < 4.5) {
    // Editing heading & purple button in right inspector
    const sub = localT - 2.1
    currentImg = sub < 1.15 ? assets.ubb03 : assets.ubb04
    if (sub >= 0.95 && sub < 1.35) {
      currentImg = assets.ubb03
      nextImg = assets.ubb04
      crossfade = clamp((sub - 0.95) / 0.4, 0, 1)
    }
    const zIn = easeInOutCubic(clamp(sub / 0.7, 0, 1))
    camZoom = lerp(1.0, 1.18, zIn)
    camX = lerp(960, 1135, zIn)
    camY = lerp(515, 535, zIn)

    const [p1x, p1y] = mapUI(1430, 845) // Content textarea
    const [p2x, p2y] = mapUI(1395, 742) // Fill #7047EF swatch
    const moveP = easeInOutCubic(clamp((sub - 0.5) / 0.8, 0, 1))
    cursorPos = [lerp(p1x, p2x, moveP), lerp(p1y, p2y, moveP)]
    if (sub > 1.1 && sub < 1.55) clickProg = (sub - 1.1) / 0.45
    stepLabel = 'Меняем текст заголовка и фирменный цвет кнопки #7047EF'
    artemMood = 'happy'
  } else if (localT < 6.8) {
    // Switching to "Секции" & "Элементы" panels on left
    const sub = localT - 4.5
    currentImg = sub < 1.25 ? assets.ubb05 : assets.ubb06
    if (sub >= 1.05 && sub < 1.4) {
      currentImg = assets.ubb05
      nextImg = assets.ubb06
      crossfade = clamp((sub - 1.05) / 0.35, 0, 1)
    }
    const panLeft = easeInOutCubic(clamp(sub / 0.65, 0, 1))
    camZoom = lerp(1.18, 1.16, panLeft)
    camX = lerp(1135, 745, panLeft)
    camY = lerp(535, 495, panLeft)

    const [s1x, s1y] = mapUI(112, 515) // "Преимущества" section card
    const [s2x, s2y] = mapUI(22, 165)  // "Элементы" sidebar icon
    const m = easeInOutCubic(clamp((sub - 0.65) / 0.65, 0, 1))
    cursorPos = [lerp(s1x, s2x, m), lerp(s1y, s2y, m)]
    if (sub > 0.35 && sub < 0.75) clickProg = (sub - 0.35) / 0.4
    if (sub > 1.2 && sub < 1.6) clickProg = (sub - 1.2) / 0.4
    stepLabel = 'Добавляем готовые секции и элементы прямо на страницу'
  } else if (localT < 9.0) {
    // Opening "Анимация" tab in right inspector -> Fade ("Затухание")
    const sub = localT - 6.8
    currentImg = assets.ubb07
    const panRight = easeInOutCubic(clamp(sub / 0.65, 0, 1))
    camZoom = lerp(1.16, 1.18, panRight)
    camX = lerp(745, 1140, panRight)
    camY = lerp(495, 460, panRight)

    const [a1x, a1y] = mapUI(1418, 92)  // "Анимация" tab
    const [a2x, a2y] = mapUI(1435, 342) // Effect dropdown ("Затухание")
    const m = easeInOutCubic(clamp(sub / 0.75, 0, 1))
    cursorPos = [lerp(a1x, a2x, m), lerp(a1y, a2y, m)]
    if (sub > 0.7 && sub < 1.15) clickProg = (sub - 0.7) / 0.45
    stepLabel = 'Настраиваем плавную анимацию появления во вкладке «Анимация»'
    artemMood = 'happy'
  } else {
    // Real "Предпросмотр" (Preview) modal + Artem proud thumbs-up!
    const sub = localT - 9.0
    currentImg = assets.ubb08
    const pullBack = easeInOutCubic(clamp(sub / 0.6, 0, 1))
    camZoom = lerp(1.18, 1.02, pullBack)
    camX = lerp(1140, 960, pullBack)
    camY = lerp(460, 515, pullBack)

    const [pvX, pvY] = mapUI(1476, 30)
    cursorPos = [lerp(pvX, 980, pullBack), lerp(pvY, 510, pullBack)]
    if (sub < 0.4) clickProg = sub / 0.4
    stepLabel = 'Проверяем готовый сайт в режиме «Предпросмотр» — всё работает!'
    artemMood = 'thumbsUp'
  }

  // Deep studio backdrop behind floating UBILART Builder window
  const bg = ctx.createLinearGradient(0, 0, 1920, 1080)
  bg.addColorStop(0, '#161332')
  bg.addColorStop(1, '#261F52')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1920, 1080)

  beginCamera(ctx, { cx: camX, cy: camY, zoom: camZoom, t: localT })

  // Draw crisp browser/window frame around REAL UBILART Builder UI
  ctx.save()
  ctx.shadowColor = 'rgba(8, 6, 24, 0.62)'
  ctx.shadowBlur = 48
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
  if (currentImg) ctx.drawImage(currentImg, fx, fy, fw, fh)
  if (nextImg && crossfade > 0) {
    ctx.globalAlpha = crossfade
    ctx.drawImage(nextImg, fx, fy, fw, fh)
    ctx.globalAlpha = 1
  }
  ctx.restore()

  // Animated cursor interacting with real tools!
  drawAnimatedCursor(ctx, cursorPos[0], cursorPos[1], { clicking: clamp(clickProg, 0, 1), scale: 1.45 })
  ctx.restore()

  endCamera(ctx)

  // Live Character Picture-in-Scene Cam (Bottom-Left Corner — Rigged Artem actively building the site!)
  ctx.save()
  const pipX = 185, pipY = 855, pipR = 138
  ctx.shadowColor = 'rgba(10, 8, 28, 0.55)'
  ctx.shadowBlur = 26
  ctx.fillStyle = '#231E4B'
  ctx.strokeStyle = '#70C0FA'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(pipX, pipY, pipR, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.shadowBlur = 0

  ctx.beginPath()
  ctx.arc(pipX, pipY, pipR - 3, 0, Math.PI * 2)
  ctx.clip()

  // Warm studio glow inside Artem cam
  const pg = ctx.createRadialGradient(pipX, pipY - 20, 15, pipX, pipY, pipR)
  pg.addColorStop(0, '#3D317A')
  pg.addColorStop(1, '#1E1940')
  ctx.fillStyle = pg
  ctx.fillRect(pipX - pipR, pipY - pipR, pipR * 2, pipR * 2)

  ctx.save()
  ctx.translate(pipX - 18, pipY + 92)
  ctx.scale(0.86, 0.86)
  const st = applyComputerWorkCycle(rig, localT, {
    rootX: 0,
    deskY: -22,
    floorY: 165,
    facing: 0.35,
    mood: artemMood,
    typingSpeed: 15,
  })
  renderArtem(ctx, rig, st)
  // Mini desk edge inside cam
  ctx.fillStyle = '#9E6843'
  ctx.strokeStyle = '#1B1630'
  ctx.lineWidth = 3.5
  ctx.fillRect(-140, -18, 320, 26)
  ctx.strokeRect(-140, -18, 320, 26)
  ctx.restore()
  ctx.restore()

  // Step indicator pill at bottom
  drawCaptionPill(ctx, stepLabel, {
    x: 1030,
    y: 1018,
    progress: 1,
    accent: '#7047EF',
  })
}

# UBILART BUILDER — Рекламный 2D-мультфильм (Ubilart Production)

Готовые рекламные 2D-мультфильмы:
- **Горизонтальная версия (16:9 Full HD):** **`ubilart-builder-commercial.mp4`** (`1920×1080`, 30 FPS, 44.0 с, стереозвук H.264 + AAC 48 kHz)
- **Вертикальная Shorts / Reels / TikTok версия (9:16):** **`ubilart-builder-shorts.mp4`** (`1080×1920`, 30 FPS, 44.0 с, нативная вертикальная раскадровка всех 7 сцен, H.264 + AAC 48 kHz)

- **Студия:** [Ubilart Production](https://oskaaavlad-droid.github.io/site1/)
- **Рекламируемый продукт:** UBILART Builder (`builder.ubilart.ru`)

---

## Структура проекта (`project/`)

Проект полностью разделён на независимые редактируемые модули:

- **`project/STORYBOARD.md`** — посекундная раскадровка всех 7 сцен (0–44 с).
- **`project/rigs/boneRig.js`** — полноценная иерархическая костная система (`pelvis` → `spine` → `chest` → `neck` → `head`; `shoulder` → `upperArm` → `forearm` → `wrist` → `hand` → 5 отдельных двухфаланговых пальцев на каждой кисти; `hip` → `thigh` → `shin` → `ankle` → `foot` → `toe`) и аналитический 2-bone IK/FK солвер с анатомическими ограничениями углов.
- **`project/characters/artem.js`** — единая модель главного персонажа Артёма (двухпроходный бесшовный скиннинг рукавов, запястий, ладоней и 5 пальцев, выворачиваемые карманы брюк, мимика глаз/бровей/рта) и диагностический лист поз `project/characters/rig_audit_sheet.png`.
- **`project/animations/cycles.js`** — 9 переиспользуемых скелетных анимационных циклов (`walk`, `run`, `joy`, `surprise`, `disappointment`, `talk`, `computerWork`, `phoneUse`, `idleHands`) + сюжетные секвенции (`checkPockets`, `eureka`).
- **`project/backgrounds/environments.js`** — многослойные 2D-фоны вечерней комнаты-студии, рабочего места с монитором и финального бренд-пэкшота.
- **`project/props/items.js`** — реквизит и физика объектов: монетка `10 ₽`, ржаной сухарик «Кириешка», светящаяся лампочка идеи, карточки цен (`от 100 000 ₽`, `от 150 000 ₽`, `от 200 000 ₽`), карточка `UBILART PRODUCTION` (`от 5 000 до 40 000 ₽`), анимированный смартфон с каскадом уведомлений (`+6 000 ₽`, `+112 000 ₽`, `+11 000 ₽`, `+3 000 ₽` и др.) и оригинальные логотипы из репозиториев `site1` и `svoikastomer`.
- **`project/effects/fx.js`** — виртуальная камера (панорамирование, зум, комедийный шейк), диагональные переходы между сценами, анимированный курсор с волнами кликов и конфетти.
- **`project/captures/`** — реальные захваты работающего интерфейса **UBILART Builder** (`01_editor_open.png` … `11_published_live_site.png`), распакованный экспортированный сайт (`exported_site/`) и захват настоящего сайта **Ubilart Production** (`12_ubilart_production_site.png`).
- **`project/scenes/`** — отдельные модули всех 7 сцен (`scene1_expensive.js` … `scene7_finale.js`) и мастер-таймлайн `director.js`.
- **`project/audio/`** — генератор и микшер саунд-дизайна `build_audio.py`, музыкальная подложка `music/score_bed.wav`, отдельные звуковые эффекты `sfx/*.wav` и финальный сведённый мастер `master_mix.wav`.
- **`project/build/render_video.mjs`** — покадровый Full-HD рендерер и кодировщик FFmpeg MP4.

---

## Пересборка звука и видео

```bash
# 1. Пересобрать звуковую дорожку и SFX (48 kHz Stereo WAV)
python3 project/audio/build_audio.py

# 2. Отрендерить все 1320 кадров 1920x1080 @ 30 FPS и собрать MP4
node project/build/render_video.mjs
```

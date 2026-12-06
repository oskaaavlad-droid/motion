# MARK — I CREATE DIGITAL EXPERIENCES

**Cinematic motion design film · 1920×1080 · 16:9 · 60 FPS · 32s · H.264**

A premium, studio-grade motion design reel for **MARK** — a 14-year-old creative web designer.
Websites should not merely work — they should inspire.

> MARK — I CREATE DIGITAL EXPERIENCES.

---

## 📦 Deliverables

| File | Description |
|------|-------------|
| `output/mark-cinematic-60fps.mp4` | Final film — H.264, 1920×1080, 60 FPS, AAC stereo |
| `output/mark-cinematic-60fps.mov` | MOV version (H.264 in QuickTime container) |
| `player/index.html` | Local site-player — play / pause / replay / fullscreen / seek / chapters |
| `render.py` | Full source project (Python + Pillow + numpy → ffmpeg) |
| `assets/fonts/` | Licensed open fonts used by the film (Syne, Space Grotesk, JetBrains Mono, Inter…) |

## 🎬 Watch it

```bash
# Option A — local HTTP server (recommended, fonts load via file:// may be blocked)
cd player && python3 -m http.server 8080
# open http://localhost:8080

# Option B — just double-click player/index.html
```

Player shows the film with a custom cinematic UI: chapter markers for all five scenes,
timecode, buffer bar, keyboard shortcuts (`Space` play/pause · `R` replay · `F` fullscreen · `←/→` seek · `M` mute).

## 🎞 Scenes

| # | Timecode | Scene | Content |
|---|----------|-------|---------|
| 01 | 00.0–05.0s | **THE BEGINNING** | Dark void → pulsing 3D octahedron with orbital rings → kinetic reveal of **MARK** with letter tracking and light sweep |
| 02 | 05.0–10.5s | **WHO AM I?** | Giant kinetic type: **MY NAME IS MARK.** → **14 YEARS OLD.** — perspective, masks, chromatic splits, mono annotations |
| 03 | 10.5–18.5s | **WHAT I CREATE** | Six orbiting browser windows (code / layout / 3D) assemble in 3D space — **I DESIGN. / I CREATE. / I INSPIRE.** |
| 04 | 18.5–26.0s | **MY PHILOSOPHY** | Cinematic multi-layer climax: volumetric beams, gold orb, extruded 3D type — **I CREATE WEBSITES THAT INSPIRE.** |
| 05 | 26.0–32.0s | **FINAL** | Minimal end card: **MARK / CREATIVE WEB DESIGNER / DIGITAL EXPERIENCES THAT INSPIRE** — letterbox fade to black |

## 🎨 Art direction

- **Palette** — near-black `#060709`, warm off-white `#F8F6F1`, champagne gold `#D8B782`, electric cyan `#7BE1FF`
- **Typography** — Syne (display, 800), Space Grotesk (sub), JetBrains Mono (technical annotations)
- **Look** — premium minimalism, deep-space contrast, gold volumetric light, film grain + vignette, letterboxed frame
- **Motion language** — ease-out-expo entrances, staggered word reveals, chromatic aberration glitches, slow orbital 3D, cross-dissolve transitions synced to risers/impacts in the score
- **Sound** — generative score: 55 Hz detuned drone, sub impacts at every scene cut, off-beat hats, transition risers (mastered to −1 dBFS-ish headroom, tanh saturation)

## 🔧 Reproduce the render

```bash
python3 -m venv .venv
.venv/bin/pip install pillow numpy imageio imageio-ffmpeg
.venv/bin/python render.py     # ~10 min on a modern CPU — writes output/*.mp4 and *.mov
```

Everything (type, 3D, light, audio) is generated procedurally — no stock assets.

## ✅ Quality control

- Frame-stepped visual pass at 13+ timecodes (text clipping, overlap, contrast)
- Fixed: split-color composite offset bug (scene 04), phrase overlap collisions (scene 03), broken reflection mask
- Verified: 1920×1080, 60 FPS, 32.00 s duration, H.264 High profile, yuv420p, AAC-LC 48 kHz stereo, `+faststart`
- Letterbox bars (18 px), text stays inside safe area — no cropped type
- Audio/video stream check via ffmpeg (`Duration: 00:00:32.00`)

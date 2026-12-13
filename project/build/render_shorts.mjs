/**
 * Deterministic Full-HD Vertical Shorts Renderer + FFmpeg H.264/AAC Encoder
 * Resolution: 1080x1920 (9:16 Vertical Shorts/Reels/TikTok) | Frame Rate: 30 FPS | Duration: 44.0s (1320 frames)
 */

import { chromium } from '/tmp/svoikastomer/node_modules/playwright-core/index.mjs'
import { createServer } from 'node:http'
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { extname, join } from 'node:path'

const FPS = 30
const DURATION = 44.0
const TOTAL_FRAMES = Math.round(FPS * DURATION) // 1320 frames
const FRAMES_DIR = '/tmp/ubb_shorts_frames'
const OUT_MP4 = '/home/user/motion/ubilart-builder-shorts.mp4'
const AUDIO_WAV = '/home/user/motion/project/audio/master_mix.wav'

await rm(FRAMES_DIR, { recursive: true, force: true })
await mkdir(FRAMES_DIR, { recursive: true })

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
}

const server = createServer(async (req, res) => {
  const urlPath = req.url.split('?')[0]
  const p = urlPath === '/' ? '/home/user/motion/project/shorts/index.html' : join('/home/user/motion', urlPath)
  try {
    const b = await readFile(p)
    res.writeHead(200, { 'Content-Type': mime[extname(p)] || 'application/octet-stream' })
    res.end(b)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
await new Promise((r) => server.listen(5215, '127.0.0.1', r))

console.log(`Rendering Vertical Shorts: ${TOTAL_FRAMES} frames @ 1080x1920 (${FPS} FPS)...`)
const t0 = Date.now()

const browser = await chromium.launch({
  executablePath: '/usr/local/bin/google-chrome-stable',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader'],
})

const WORKERS = 2
let nextFrame = 0

async function runWorker(workerId) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  await page.goto('http://127.0.0.1:5215/')
  await page.waitForFunction(() => window.__STAGE_READY__, null, { timeout: 20000 })

  while (true) {
    const f = nextFrame++
    if (f >= TOTAL_FRAMES) break
    const timeSec = f / FPS
    const b64 = await page.evaluate((t) => {
      window.renderAtTime(t)
      const c = document.getElementById('stage')
      return c.toDataURL('image/jpeg', 0.96).split(',')[1]
    }, timeSec)
    const pad = String(f).padStart(5, '0')
    await writeFile(join(FRAMES_DIR, `frame_${pad}.jpg`), Buffer.from(b64, 'base64'))
    if (f % 150 === 0) {
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1)
      console.log(`  [Worker ${workerId}] Frame ${f}/${TOTAL_FRAMES} (${elapsed}s)`)
    }
  }
  await page.close()
}

await Promise.all(Array.from({ length: WORKERS }, (_, i) => runWorker(i + 1)))
await browser.close()
server.close()

const renderSec = ((Date.now() - t0) / 1000).toFixed(1)
console.log(`All ${TOTAL_FRAMES} vertical frames rendered in ${renderSec}s! Encoding H.264 + AAC MP4...`)

await new Promise((resolve, reject) => {
  const ff = spawn('ffmpeg', [
    '-y',
    '-framerate', String(FPS),
    '-i', join(FRAMES_DIR, 'frame_%05d.jpg'),
    '-i', AUDIO_WAV,
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '17',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-shortest',
    '-movflags', '+faststart',
    OUT_MP4,
  ], { stdio: 'inherit' })
  ff.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))))
})

await rm(FRAMES_DIR, { recursive: true, force: true })
console.log(`SUCCESS! Saved vertical Shorts commercial to ${OUT_MP4}`)

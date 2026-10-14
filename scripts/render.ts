#!/usr/bin/env node
/**
 * التصدير: درس ← mp4.
 *
 * نفس فكرة الاستوديو الأصلي: بنفتح صفحة المعاينة، وبدل ما نسيب الساعة
 * تمشي لوحدها بنحطّها بإيدنا على `i/fps`، ناخد لقطة، ونزوّد `i`.
 * مافيش «تسجيل شاشة» — لو الجهاز بطّأ الفيديو مايتأثرش.
 *
 * ومافيش app.qumra.cloud هنا خالص: اللقطات على القرص من `pnpm capture`،
 * فالتصدير مابيلمسش الشبكة وبيطلع نفس الفيديو كل مرة.
 *
 *   pnpm render login
 *   pnpm render login --out ~/Desktop/login.mp4 --crf 14
 *   pnpm render login --fps 6        ← معاينة سريعة
 */
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ffmpegStatic from 'ffmpeg-static'
import { createServer, type ViteDevServer } from 'vite'
import type { Browser } from 'playwright-core'
import { DEVICES } from '../src/engine/devices.ts'
import { LESSONS } from '../src/lessons/index.ts'
import { launch } from './browser.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ffmpeg = (ffmpegStatic as unknown as string | null) ?? 'ffmpeg'

const argv = process.argv.slice(2)
const flag = (name: string, fallback: string | null) => {
  const i = argv.indexOf(`--${name}`)
  return i === -1 || i === argv.length - 1 ? fallback : argv[i + 1]
}
const id = argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--'))
const lesson = LESSONS.find((l) => l.id === id)
if (!lesson) {
  console.error(`مافيش درس بالاسم «${id ?? ''}». الموجود: ${LESSONS.map((l) => l.id).join(' · ')}`)
  process.exit(1)
}
if (!existsSync(resolve(ROOT, 'public/shots', lesson.id, 'manifest.json'))) {
  console.warn(`⚠︎  مافيش لقطات — الفيديو هيطلع من غير اللوحة. شغّل الأول:  pnpm capture ${lesson.id}`)
}

/* فحص النطق — تحذير بس، التصدير بيكمّل (`pnpm voice:check`) */
{
  const read = (p: string) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null)
  const voice = read(resolve(ROOT, 'public/voice', lesson.id, 'manifest.json'))
  const check = read(resolve(ROOT, 'public/voice', lesson.id, 'check.json'))
  const review = read(resolve(ROOT, 'content/voice-review.json'))?.[lesson.id] ?? {}
  if (voice && (!check || check.stamp !== voice.stamp)) {
    console.warn(`⚠︎  الصوت ماتفحصش نطقه — شغّل:  pnpm voice:check ${lesson.id}`)
  } else if (check) {
    const pending = (check.lines as { text: string; issues: unknown[] }[]).filter((l) => l.issues.length && review[l.text] !== 'ok')
    if (pending.length) console.warn(`⚠︎  ${pending.length} سطر في فحص النطق لسه ماتراجعش — صفحة الكورس`)
  }
}

const dev = DEVICES[lesson.device ?? 'laptop']
const outPath = resolve(process.cwd(), flag('out', `out/${lesson.id}.mp4`)!)
const crf = flag('crf', '16')!
const scale = Number(flag('scale', String(dev.out)))
const fpsOverride = flag('fps', null)

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

declare global {
  interface Window {
    __ready?: boolean
    __meta?: {
      title: string
      w: number
      h: number
      fps: number
      duration: number
      audio: string | null
      speech: { t0: number; from: number; to: number }[]
    }
    __setFrame?: (t: number) => Promise<void>
  }
}

let server: ViteDevServer | undefined
let browser: Browser | undefined
try {
  /* منفذ عشوائي عشان مايتخانقش مع `pnpm dev` لو شغّال */
  /* سيرفر للتصدير بس: من غير مراقبة ملفات ولا HMR — أي تعديل في
     `src/` وقت التصدير كان بيعيد تحميل الصفحة والتصدير بيقف مستني
     `__setFrame` للأبد. وكاش التبعيات لوحده عشان مايتخانقش مع سيرفر
     المراجعة (٥١٩٠) على `node_modules/.vite` */
  server = await createServer({
    root: ROOT,
    cacheDir: resolve(ROOT, 'node_modules/.vite-render'),
    server: { port: 0, host: '127.0.0.1', hmr: false, watch: null },
    logLevel: 'warn',
  })
  await server.listen()
  const base = server.resolvedUrls!.local[0].replace(/\/$/, '')

  browser = await launch()
  const page = await browser.newPage({ deviceScaleFactor: scale })
  await page.goto(`${base}/?render=1&lesson=${lesson.id}`, { waitUntil: 'load' })
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60_000 })
  const meta = (await page.evaluate(() => window.__meta))!
  await page.setViewportSize({ width: meta.w, height: meta.h })

  const W = Math.round(meta.w * scale)
  const H = Math.round(meta.h * scale)
  if (W % 2 || H % 2) throw new Error(`المقاس لازم يكون زوجي: ${W}×${H} — جرّب --scale تاني`)

  const fps = fpsOverride ? Number(fpsOverride) : meta.fps
  const frames = Math.round(meta.duration * fps)
  console.log(`${meta.title} · ${W}×${H} · ${fps} فريم/ث · ${frames} فريم · ${clock(meta.duration)}`)

  /* ── الصوت ────────────────────────────────────────────────────────────
     الفيديو بيتكتب في ملف مؤقّت، والصوت بيندمج بعده في تمريرة تانية
     بـ`-c:v copy` — مافيش إعادة ترميز للصورة عشان نلزق مسار صوت. */
  const wholeAudio = meta.audio ? resolve(ROOT, 'public/voice', lesson.id, meta.audio) : null
  const voiced = !!wholeAudio && existsSync(wholeAudio) && meta.speech.length > 0
  if (!voiced) console.log(`  (من غير صوت — للتعليق الصوتي:  pnpm voice ${lesson.id})`)

  mkdirSync(dirname(outPath), { recursive: true })
  const videoPath = voiced ? `${outPath}.silent.mp4` : outPath
  /* `yuv420p` عشان يشتغل في كل مشغّل، و`faststart` عشان يبدأ قبل ما يكمّل تحميل */
  const ff = spawn(
    ffmpeg,
    ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart', videoPath],
    { stdio: ['pipe', 'ignore', 'pipe'] },
  )
  let ffLog = ''
  ff.stderr.on('data', (d) => (ffLog = (ffLog + d).slice(-4000)))
  ff.stdin.on('error', () => {})

  const started = Date.now()
  for (let i = 0; i < frames; i++) {
    /* الوقت بالقسمة مش بالجمع — الجمع بيراكم خطأ الفاصلة العائمة */
    await page.evaluate(async (t) => {
      await window.__setFrame!(t)
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    }, i / fps)
    const shot = await page.screenshot({ type: 'png' })
    if (!ff.stdin.write(shot)) await once(ff.stdin, 'drain')

    if (i % 15 === 0 || i === frames - 1) {
      const done = i + 1
      const rate = done / ((Date.now() - started) / 1000)
      process.stdout.write(
        `\r  ${String(Math.round((done / frames) * 100)).padStart(3)}٪  ${done}/${frames}  باقي ${clock((frames - done) / Math.max(rate, 0.01))}   `,
      )
    }
  }
  process.stdout.write('\n')
  ff.stdin.end()
  const [code] = await once(ff, 'close')
  if (code !== 0) {
    console.error(ffLog)
    throw new Error(`ffmpeg وقع بكود ${code}`)
  }
  if (voiced) {
    process.stdout.write(`  دمج ${meta.speech.length} سطر صوت…\n`)
    /* مدخل واحد — ملف الأداء الكامل. كل سطر بيتقصّ منه بـ`atrim` ويتحطّ
       في وقته بـ`adelay`. نفس العيّنات الأصلية، مافيش ملفات مقصوصة.
       `normalize=0` عشان `amix` مايوطّيش الصوت كل ما المداخل زادت. */
    /* المقاطع المتلاصقة (نفس الترتيب في الفيديو وفي الأداء) بتتدمج في
       مقطع واحد — من غيرها كل حدّ كان بيتقصّ ويدوب ويبان تقطيع */
    const merged: typeof meta.speech = []
    for (const s of [...meta.speech].sort((a, b) => a.t0 - b.t0)) {
      const p = merged[merged.length - 1]
      if (p && Math.abs(p.t0 + (p.to - p.from) - s.t0) < 0.02 && Math.abs(p.to - s.from) < 0.02) p.to = s.to
      else merged.push({ ...s })
    }
    meta.speech = merged
    const filters = meta.speech
      .map(
        (s, i) =>
          `[1:a]atrim=start=${s.from.toFixed(3)}:end=${s.to.toFixed(3)},` +
          /* ذوبان قصير على الطرفين — القصّ في نص موجة بيطلّع «تكّة» */
          `asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st=${Math.max(0, s.to - s.from - 0.03).toFixed(3)}:d=0.03,` +
          `adelay=${Math.round(s.t0 * 1000)}:all=1[a${i}]`,
      )
      .join(';')
    const mixed = meta.speech.map((_, i) => `[a${i}]`).join('')
    const mux = spawn(
      ffmpeg,
      ['-y', '-i', videoPath, '-i', wholeAudio!,
        '-filter_complex', `${filters};${mixed}amix=inputs=${meta.speech.length}:normalize=0[out]`,
        '-map', '0:v', '-map', '[out]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
        /* الطول من الفيديو: الصوت بيخلص قبل الخاتمة، و`-shortest` كان هيقصّها */
        '-t', (frames / fps).toFixed(3), '-movflags', '+faststart', outPath],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    )
    let muxLog = ''
    mux.stderr.on('data', (d) => (muxLog = (muxLog + d).slice(-4000)))
    const [muxCode] = await once(mux, 'close')
    if (muxCode !== 0) {
      console.error(muxLog)
      throw new Error(`دمج الصوت وقع بكود ${muxCode}`)
    }
    rmSync(videoPath, { force: true })
  }
  console.log(`✓ ${outPath}`)
} catch (err) {
  console.error(`\n✗ ${(err as Error).message}`)
  process.exitCode = 1
} finally {
  await browser?.close()
  await server?.close()
}

#!/usr/bin/env node
/**
 * الصور المصغّرة لحلقات الكورس وقائمة التشغيل.
 *
 *   node scripts/thumbs.ts            ← الكل
 *   node scripts/thumbs.ts 2.1 3.4    ← حلقات بعينها
 *
 * التصميم في `src/Thumb.tsx` والكلام والأيقونة لكل حلقة في `src/thumbs.ts`.
 * الصور بتتحفظ في `public/thumbs/<code>.jpg` (صفحة الكورس بتعرضها) ونسخة
 * بأسماء الفيديوهات في `out/الكورس/صور مصغرة/` للرفع على يوتيوب.
 */
import { copyFileSync, mkdirSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import type { Browser } from 'playwright-core'
import { EPISODES } from '../src/course.ts'
import { launch } from './browser.ts'

declare global {
  interface Window {
    __ready?: boolean
  }
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
/* نفس `THUMB_W`/`THUMB_H` في `src/thumbs.ts` — الملف ده مابيتقراش من node (فيه أيقونات .tsx) */
const THUMB_W = 1280
const THUMB_H = 720
const PUB = resolve(ROOT, 'public/thumbs')
const UPLOAD = resolve(ROOT, 'out/الكورس/صور مصغرة')

const fileName = (code: string, title: string) => {
  const [u, k] = code.split('.')
  return `${u.padStart(2, '0')}.${k.padStart(2, '0')} - ${title.replace(/[\\/:*?"<>|]/g, '-')}`
}

const only = process.argv.slice(2)
const jobs = EPISODES.filter((e) => !only.length || only.includes(e.code)).map((e) => ({ code: e.code, name: fileName(e.code, e.title) }))
if (!only.length || only.includes('playlist')) jobs.push({ code: 'playlist', name: '00 - قائمة التشغيل' })

mkdirSync(PUB, { recursive: true })
mkdirSync(UPLOAD, { recursive: true })

let server: ViteDevServer | undefined
let browser: Browser | undefined
try {
  server = await createServer({
    root: ROOT,
    cacheDir: resolve(ROOT, 'node_modules/.vite-render'),
    server: { port: 0, host: '127.0.0.1', hmr: false, watch: null },
    logLevel: 'warn',
  })
  await server.listen()
  const base = server.resolvedUrls!.local[0].replace(/\/$/, '')
  browser = await launch()
  const page = await browser.newPage({ viewport: { width: THUMB_W, height: THUMB_H } })

  for (const j of jobs) {
    const url = `${base}/?view=thumb&ep=${encodeURIComponent(j.code)}`
    /* مرة تانية لو علّقت — سيرفر vite ساعات بيعيد تحميل الصفحة وهو بيجهّز التبعيات */
    for (let tries = 0; ; tries++) {
      try {
        await page.goto(url, { waitUntil: 'load' })
        await page.waitForFunction(() => window.__ready === true, null, { timeout: 30_000 })
        break
      } catch (err) {
        if (tries >= 2) throw err
      }
    }
    const out = resolve(PUB, `${j.code}.jpg`)
    await page.locator('[data-thumb]').screenshot({ path: out, type: 'jpeg', quality: 90 })
    copyFileSync(out, resolve(UPLOAD, `${j.name}.jpg`))
    const kb = Math.round(statSync(out).size / 1024)
    console.log(`✓ ${j.code}  ${kb}KB${kb > 2048 ? '  ⚠︎ أكبر من حد يوتيوب (٢ ميجا)' : ''}`)
  }
} finally {
  await browser?.close()
  await server?.close()
}

/**
 * أي متصفح Chromium موجود على الجهاز.
 *
 * `playwright-core` مابينزّلش متصفح لوحده، ونسخته بتطلب رقم مراجعة معيّن
 * — لو المتثبّت أقدم أو أحدث بيرفض يشتغل. فبندوّر بالترتيب:
 *   ١. `CHROME_PATH` لو محدّد
 *   ٢. أي Chromium في كاش Playwright (الأحدث الأول)
 *   ٣. Chrome المتثبّت على النظام
 */
import { chromium } from 'playwright-core'
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

function findExecutable() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), '.cache/ms-playwright')
  if (!existsSync(cache)) return null
  const dirs = readdirSync(cache)
    .filter((d) => /^chromium-\d+$/.test(d))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
  for (const d of dirs) {
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-win/chrome.exe']) {
      const p = join(cache, d, sub)
      if (existsSync(p)) return p
    }
  }
  return null
}

/**
 * `disable-lcd-text` بيمنع التلوين تحت البكسلي في الحروف — على الشاشة
 * مالوش لازمة، وفي الفيديو بيتحوّل لهالة ملوّنة حوالين الكلام.
 */
export const RENDER_ARGS = ['--hide-scrollbars', '--disable-lcd-text', '--font-render-hinting=none']

export function launch(opts: Parameters<typeof chromium.launch>[0] = {}) {
  const executablePath = findExecutable()
  return chromium.launch({
    ...(executablePath ? { executablePath } : { channel: 'chrome' }),
    args: RENDER_ARGS,
    ...opts,
  })
}

/** اللوحة اللي بنلقطها. `QUMRA_URL` لو عايز بيئة تانية (staging مثلاً) */
export const BASE = (process.env.QUMRA_URL ?? 'https://app.qumra.cloud').replace(/\/$/, '')

/** جلسة الدخول — بيكتبها `pnpm login` ومتجاهَلة في git */
export const AUTH_FILE = new URL('../.auth/state.json', import.meta.url).pathname

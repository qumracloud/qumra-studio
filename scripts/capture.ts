#!/usr/bin/env node
/**
 * اللقط: بيفتح app.qumra.cloud الحقيقي وبينفّذ الدرس فعلاً.
 *
 * الاستوديو الأصلي كان بيحطّ اللوحة في `<iframe>` على نفس الأصل وبيقيس
 * الـDOM وقت الرسم. مع app.qumra.cloud ده مستحيل: أصل تاني، وبيحوّل
 * لصفحة دخول، ومابيقبلش يتحطّ في إطار أصلاً. فبدل القياس وقت الرسم،
 * بنقيس **مرة واحدة هنا** ونكتب الناتج على القرص:
 *
 *   · كل فعل بيلمس الصفحة (ضغطة، كتابة، تمرير، فتح) بيتنفّذ بجد،
 *     وبعده لقطة.
 *   · كل هدف (للماوس أو الكاميرا أو السبوت) بيتقاس مستطيله.
 *
 * والتركيب بعد كده دالة خالصة في الوقت فوق اللقطات دي — من غير شبكة.
 *
 *   pnpm capture login
 *   pnpm capture login --headed     ← تتفرّج عليه وهو بيلقط
 */
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Locator, Page } from 'playwright-core'
import { DEVICES } from '../src/engine/devices.ts'
import { annotate, leavesOf, signature, type Node } from '../src/engine/tree.ts'
import type { Capture, LeafCapture } from '../src/engine/types.ts'
import { LESSONS } from '../src/lessons/index.ts'
import { AUTH_FILE, BASE, launch } from './browser.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const argv = process.argv.slice(2)
const id = argv.find((a) => !a.startsWith('--'))
const headed = argv.includes('--headed')

const lesson = LESSONS.find((l) => l.id === id)
if (!lesson) {
  console.error(`مافيش درس بالاسم «${id ?? ''}». الموجود: ${LESSONS.map((l) => l.id).join(' · ')}`)
  process.exit(1)
}

const deviceKey = lesson.device ?? 'laptop'
const dev = DEVICES[deviceKey]

/* تطبيق أندرويد مابيتفتحش في متصفح — ليه لقّاط لوحده بنفس العقد */
if (deviceKey === 'android') {
  const { captureAndroid } = await import('./capture-android.ts')
  process.exit(await captureAndroid(lesson))
}
const needsAuth = lesson.auth !== false
if (needsAuth && !existsSync(AUTH_FILE)) {
  console.error('الدرس ده محتاج تسجيل دخول. شغّل مرة واحدة:\n  pnpm login')
  process.exit(1)
}

/**
 * CSS بيتحقن قبل كل لقطة.
 *
 * الانتقالات والأنيميشن بتتقفل: اللقطة لازم تبقى **الحالة النهائية**،
 * مش نص قايمة لسه بتفتح. ومؤشّر الكتابة بيختفي — بيرمش، فكان هيظهر في
 * لقطة ويختفي في اللي بعدها والفيديو يطلع بيرعش.
 */
const CSS = [
  '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}',
  ...(lesson.hide ?? []).map((s) => `${s}{visibility:hidden!important}`),
  ...(lesson.blur ?? []).map((s) => `${s}{filter:blur(9px)!important}`),
  lesson.css ?? '',
].join('\n')

/** الأهداف — نفس الصيغ اللي في `types.ts` */
function locate(page: Page, target: string): Locator {
  const m = /^(text\*?|tap|label|hint)=(.*)$/s.exec(target)
  let loc: Locator
  if (!m) loc = page.locator(target)
  else if (m[1] === 'text') loc = page.getByText(m[2], { exact: true })
  else if (m[1] === 'text*') loc = page.getByText(m[2])
  else if (m[1] === 'label') loc = page.getByLabel(m[2], { exact: true })
  else if (m[1] === 'hint') loc = page.locator(`[placeholder^="${m[2].replace(/"/g, '\\"')}"]`)
  /* النص غالباً جوّه `<span>` أصغر من الحاجة اللي بتتضغط — فبنطلع لأقرب
     زرار أو رابط عشان السبوت والكاميرا ياخدوا الشكل كله */
  else
    loc = page
      .getByText(m[2], { exact: true })
      .locator(
        'xpath=ancestor-or-self::*[self::button or self::a or self::label or @role="button" or @role="tab" or @role="link" or @role="menuitem" or @role="option"][1]',
      )
  return loc.filter({ visible: true }).first()
}

/** استنّى الصفحة تهدى: الشبكة، والخطوط، والصور */
async function settle(page: Page, extra = 450) {
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
  await page
    .evaluate(
      () =>
        Promise.race([
          (async () => {
            await document.fonts.ready
            await Promise.all(
              [...document.images]
                .filter((i) => !i.complete)
                .map((i) => new Promise((r) => { i.onload = r; i.onerror = r })),
            )
          })(),
          new Promise((r) => setTimeout(r, 5000)),
        ]),
    )
    .catch(() => {})
  await page.waitForTimeout(extra)
}

const outDir = resolve(ROOT, 'public/shots', lesson.id)
rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

const browser = await launch({ headless: !headed })
const context = await browser.newContext({
  viewport: { width: dev.w, height: dev.h },
  deviceScaleFactor: dev.shot,
  locale: 'ar-EG',
  colorScheme: 'light',
  reducedMotion: 'reduce',
  isMobile: deviceKey === 'phone',
  hasTouch: deviceKey === 'phone',
  ...(needsAuth ? { storageState: AUTH_FILE } : {}),
})
await context.addInitScript((css: string) => {
  const add = () => {
    if (document.getElementById('__studio')) return
    const s = document.createElement('style')
    s.id = '__studio'
    s.textContent = css
    ;(document.head ?? document.documentElement).appendChild(s)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add)
  else add()
}, CSS)

if (lesson.blurText?.length) {
  /* الحقول بتتملا من React بعد أول رسم، والـMutationObserver مابيشوفش
     تغيير `value` — فبنعيد الفحص كل شوية كمان */
  await context.addInitScript((texts: string[]) => {
    const has = (s: string | null | undefined) => !!s && texts.some((x) => s.includes(x))
    const blur = (el: HTMLElement) => el.style.setProperty('filter', 'blur(7px)', 'important')
    const run = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (let t = walker.nextNode(); t; t = walker.nextNode()) if (has(t.textContent) && t.parentElement) blur(t.parentElement)
      for (const i of document.querySelectorAll<HTMLInputElement>('input')) if (has(i.value)) blur(i)
    }
    const start = () => {
      run()
      new MutationObserver(run).observe(document.body, { childList: true, subtree: true, characterData: true })
      setInterval(run, 250)
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
    else start()
  }, lesson.blurText)
}

if (lesson.conceal?.length) {
  /* بيتراقب طول الوقت: الصفحات بتحمّل على مراحل، والكارت ممكن يظهر بعد
     أول رسم بثواني */
  await context.addInitScript((texts: string[]) => {
    const run = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        if (!texts.some((x) => t!.textContent?.includes(x))) continue
        let el = t.parentElement
        while (el && el !== document.body && !/rounded/.test(el.className?.toString() ?? '')) el = el.parentElement
        if (el && el !== document.body) el.style.setProperty('display', 'none', 'important')
      }
    }
    const start = () => {
      run()
      new MutationObserver(run).observe(document.body, { childList: true, subtree: true, characterData: true })
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
    else start()
  }, lesson.conceal)
}

const page = await context.newPage()
const leaves: Record<number, LeafCapture> = {}
let shotN = 0
let step = 0

async function shot(): Promise<string> {
  const file = `${String(++shotN).padStart(3, '0')}.png`
  await page.screenshot({ path: resolve(outDir, file), type: 'png' })
  return file
}

/** القياس — قبل أي تغيير في نفس المجموعة */
async function measure(n: number, target: string) {
  const loc = locate(page, target)
  await loc.waitFor({ state: 'visible', timeout: 10_000 })
  const bb = await loc.boundingBox()
  if (!bb) throw new Error(`مالقيتش مستطيل لـ«${target}»`)
  if (bb.y + bb.height > dev.h || bb.y < 0 || bb.x < 0 || bb.x + bb.width > dev.w) {
    console.warn(`  ⚠︎ «${target}» بره الشاشة — ضيف scroll('${target}') قبله`)
  }
  leaves[n] = { ...leaves[n], rect: { x: bb.x, y: bb.y, w: bb.width, h: bb.height } }
}

type Leaf = Extract<Node, { kind: 'leaf' }>

const targetOf = (a: Leaf['a']) =>
  'target' in a && typeof a.target === 'string' && a.kind !== 'scroll' && !(a.kind === 'click' && a.hidden)
    ? a.target
    : null

/** التنفيذ — الأفعال اللي بتغيّر الصفحة، وبعد كل واحد لقطة */
async function perform({ n, a }: Leaf) {
  switch (a.kind) {
    case 'open': {
      const url = /^https?:/.test(a.path) ? a.path : BASE + a.path
      await page.goto(url, { waitUntil: 'domcontentloaded' })
      await settle(page, 700)
      /* حوّلنا لصفحة الدخول — مش أي صفحة على accounts: إعدادات الحساب
         نفسها هناك، والدرس ممكن يفتحها عن قصد */
      const here = new URL(page.url())
      if (needsAuth && /(^|\.)accounts\./.test(here.host) && here.pathname.startsWith('/auth/')) {
        throw new Error('الجلسة انتهت — app.qumra.cloud حوّلنا لصفحة الدخول. شغّل:  pnpm login')
      }
      leaves[n] = { ...leaves[n], shots: [{ file: await shot(), at: 0 }] }
      return
    }
    case 'click': {
      if (!a.press) return
      await locate(page, a.target).click()
      if (a.until) await locate(page, a.until).waitFor({ state: 'visible', timeout: 30_000 })
      await settle(page)
      if (a.hidden || a.shot === false) return
      leaves[n] = { ...leaves[n], shots: [{ file: await shot(), at: 0 }] }
      return
    }
    case 'type': {
      const loc = locate(page, a.target)
      await loc.click()
      await loc.fill('')
      const shots = [{ file: await shot(), at: 0 }]
      /* الكتابة بتتلقط على دفعات — ٨ لقطات كفاية إن الكلام يبان بيتكتب،
         وأكتر من كده وقت لقط من غير فرق في الفيديو */
      const size = Math.max(1, Math.ceil(a.text.length / 8))
      for (let i = 0; i < a.text.length; i += size) {
        await loc.pressSequentially(a.text.slice(i, i + size))
        await page.waitForTimeout(60)
        shots.push({ file: await shot(), at: Math.min(a.text.length, i + size) })
      }
      leaves[n] = { ...leaves[n], shots }
      return
    }
    case 'snap': {
      if (a.delay) await page.waitForTimeout(a.delay * 1000)
      await settle(page)
      leaves[n] = { ...leaves[n], shots: [{ file: await shot(), at: 0 }] }
      return
    }
    case 'scroll': {
      if (a.target) {
        await locate(page, a.target).evaluate((el) => el.scrollIntoView({ block: 'center' }))
      } else {
        await page.mouse.move(dev.w / 2, dev.h / 2)
        await page.mouse.wheel(0, a.by ?? 0)
      }
      await settle(page, 350)
      leaves[n] = { ...leaves[n], shots: [{ file: await shot(), at: 0 }] }
      return
    }
  }
}

/**
 * الشجرة بنفس ترتيب المُجمِّع.
 *
 * جوّه `par` كل القياسات بتحصل **قبل** أي تنفيذ: `par(click(X), zoom(X))`
 * الكاميرا المفروض تقرّب على X اللي اتضغط — مش على اللي ظهر مكانه بعد
 * الضغطة.
 */
async function run(node: Node) {
  const ls = leavesOf(node)
  for (const l of ls) {
    const t = targetOf(l.a)
    if (t) await measure(l.n, t)
  }
  for (const l of ls) await perform(l)
}

const started = Date.now()
const tree = annotate(lesson.actions)
console.log(`${lesson.title} · ${dev.label} ${dev.w}×${dev.h} ×${dev.shot} · ${BASE}`)

try {
  for (const node of tree) {
    step++
    await run(node)
    process.stdout.write(`\r  ${String(Math.round((step / tree.length) * 100)).padStart(3)}٪  ${step}/${tree.length}  ${shotN} لقطة   `)
  }
  process.stdout.write('\n')

  const cap: Capture = {
    lesson: lesson.id,
    device: deviceKey,
    signature: signature(lesson.actions, deviceKey),
    capturedAt: new Date().toISOString(),
    base: BASE,
    w: dev.w,
    h: dev.h,
    dsf: dev.shot,
    leaves,
  }
  writeFileSync(resolve(outDir, 'manifest.json'), `${JSON.stringify(cap, null, 2)}\n`)
  console.log(`✓ ${shotN} لقطة في ${((Date.now() - started) / 1000).toFixed(1)}ث → public/shots/${lesson.id}/`)
} catch (err) {
  process.stdout.write('\n')
  const dbg = resolve(ROOT, 'out', `capture-error-${lesson.id}.png`)
  mkdirSync(dirname(dbg), { recursive: true })
  await page.screenshot({ path: dbg }).catch(() => {})
  console.error(`✗ خطوة ${step}: ${(err as Error).message.split('\n')[0]}`)
  console.error(`  الصفحة وقت الخطأ: ${dbg}`)
  process.exitCode = 1
} finally {
  await cleanup()
  await browser.close()
}

/**
 * التنضيف — بعد آخر لقطة، أو بعد ما اللقط يقع في النص.
 *
 * الحارس هو العنوان: لو الصفحة الحالية مش صفحة الحاجة اللي الدرس عملها
 * بالظبط، مافيش ولا ضغطة. أحسن نسيب منتج زيادة من إننا نمسح منتج حقيقي.
 */
async function cleanup() {
  const c = lesson!.cleanup
  if (!c) return
  try {
    const here = page.getByRole('heading', { name: c.heading, exact: true })
    if (!(await here.count())) {
      console.warn(`  ⚠︎ التنضيف اتلغى — الصفحة مش صفحة «${c.heading}». راجع المتجر بإيدك.`)
      return
    }
    for (const node of annotate(c.actions)) {
      for (const l of leavesOf(node)) {
        if (l.a.kind === 'click') await locate(page, l.a.target).click({ timeout: 10_000 })
        else if (l.a.kind === 'scroll' && l.a.target)
          await locate(page, l.a.target).evaluate((el) => el.scrollIntoView({ block: 'center' }))
        await page.waitForTimeout(600)
      }
    }
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
    console.log(`  🧹 اتمسح «${c.heading}» من المتجر`)
  } catch (err) {
    console.warn(`  ⚠︎ التنضيف وقع: ${(err as Error).message.split('\n')[0]} — امسح «${c.heading}» بإيدك`)
  }
}

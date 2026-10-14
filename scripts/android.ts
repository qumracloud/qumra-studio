#!/usr/bin/env node
/**
 * أندرويد — نفس دور `browser.ts`، بس على محاكي بدل متصفح.
 *
 * تطبيق التاجر React Native عادي (مافيهوش نسخة ويب)، فبنسوقه بـ`adb`:
 * `uiautomator dump` بيدّينا شجرة الواجهة بنصوص العناصر ومستطيلاتها،
 * و`screencap` اللقطة، و`input` الضغط والسحب والكتابة.
 *
 * الشاشة بتتظبط على ١٠٨٠×٢٤٠٠ بكثافة ٣ — يعني ٣٦٠×٨٠٠ وحدة (dp): أشهر
 * مقاس موبايل في العالم (سامسونج وشاومي وأوبو الفئة المتوسطة). ١٦:٩
 * القديم (٣٦٠×٦٤٠) كان بيبان موبايل صغير قديم. والمستطيلات بتتقسم على ٣
 * عشان المحرّك يشتغل بنفس الوحدات اللي بيشتغل بيها على الويب.
 *
 * كأداة لوحدها، للتجربة والاستكشاف:
 *   node scripts/android.ts ui                 ← العناصر اللي ليها نص
 *   node scripts/android.ts tap "tap=More"
 *   node scripts/android.ts shot out/a.png
 *   node scripts/android.ts setup | restore
 */
import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { promisify } from 'node:util'

const run = promisify(execFile)

export const PKG = process.env.QUMRA_APP_PKG || 'com.qumra.cloud'
export const SCREEN = { w: 1080, h: 2400, density: 480 }
/** بكسل الشاشة ← وحدة المحرّك */
export const DPR = SCREEN.density / 160

async function adb(args: string[], opts: { encoding?: 'buffer' } = {}) {
  const { stdout } = await run('adb', args, {
    maxBuffer: 64 * 1024 * 1024,
    encoding: opts.encoding === 'buffer' ? 'buffer' : 'utf8',
  } as never)
  return stdout as unknown as string | Buffer
}
const sh = (cmd: string) => adb(['shell', cmd]) as Promise<string>

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/* ── التجهيز ──────────────────────────────────────────────────────────────
   الأنيميشن بتتقفل (اللقطة لازم تبقى الحالة النهائية)، وشريط الحالة
   بيتثبّت في «وضع العرض»: الساعة ٩:٤١ والبطارية مليانة ومافيش إشعارات —
   وإلا كل لقطة بساعة مختلفة والفيديو يرعش فوق. */
export async function setup() {
  await sh(`wm size ${SCREEN.w}x${SCREEN.h}`)
  await sh(`wm density ${SCREEN.density}`)
  for (const k of ['window_animation_scale', 'transition_animation_scale', 'animator_duration_scale'])
    await sh(`settings put global ${k} 0`)
  await sh('settings put global sysui_demo_allowed 1')
  const demo = (args: string) => sh(`am broadcast -a com.android.systemui.demo -e command ${args}`)
  await demo('enter')
  await demo('clock -e hhmm 0941')
  await demo('battery -e level 100 -e plugged false')
  await demo('network -e wifi show -e level 4 -e fully true -e mobile hide')
  await demo('notifications -e visible false')
  /* أيقونات الإشعارات القديمة (Google وغيره) بتفضل في الشريط — بنمسحها */
  await sh('service call notification 1').catch(() => {})
  await adb(['reverse', 'tcp:8081', 'tcp:8081']).catch(() => {})
  const imes = await sh('pm list packages com.android.adbkeyboard')
  if (!imes.includes('adbkeyboard')) throw new Error('ADBKeyBoard مش متسطّبة على المحاكي — adb install ADBKeyboard.apk')
  await sh(`ime enable ${IME}`)
  await sh(`ime set ${IME}`)
  /* من غير الإذن ده التطبيق بيطلّع «تفعيل الإشعارات» فوق أول شاشة طلبات */
  await sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`).catch(() => {})
}

/**
 * صور المعرض اللي الدروس بتختار منها — `assets/android-gallery/` بتتنسخ
 * لـ`Pictures` على المحاكي لو مش موجودة. بنفس الاسم، فمابتتكرّرش.
 */
export async function pushGallery(dir: string) {
  const { readdirSync } = await import('node:fs')
  const have = await sh('ls /sdcard/Pictures').catch(() => '')
  for (const f of readdirSync(dir)) {
    if (have.split(/\s+/).includes(f)) continue
    await adb(['push', `${dir}/${f}`, `/sdcard/Pictures/${f}`])
    await sh(`am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/${f}`)
  }
}

/** المحاكي يرجع زي ما كان — مقاسه وأنيميشنه وشريط حالته */
export async function restore() {
  await sh('wm size reset')
  await sh('wm density reset')
  for (const k of ['window_animation_scale', 'transition_animation_scale', 'animator_duration_scale'])
    await sh(`settings put global ${k} 1`)
  await sh('am broadcast -a com.android.systemui.demo -e command exit')
  await sh(`ime set ${GBOARD}`).catch(() => {})
}

/** التطبيق من الأول — نفس `open()` على الويب */
export async function launch() {
  await sh(`am force-stop ${PKG}`)
  await sh(`monkey -p ${PKG} -c android.intent.category.LAUNCHER 1`)
}

/** رابط داخلي (deep link) — لو التطبيق بيدعمه */
export const openLink = (url: string) => sh(`am start -a android.intent.action.VIEW -d '${url}' ${PKG}`)

/* ── الشجرة ──────────────────────────────────────────────────────────── */

export interface UiNode {
  cls: string
  text: string
  desc: string
  id: string
  hint: string
  clickable: boolean
  scrollable: boolean
  /** بالبكسل */
  b: { x: number; y: number; w: number; h: number }
  parent: UiNode | null
  children: UiNode[]
}

const attr = (s: string, k: string) => {
  const m = new RegExp(`\\s${k}="([^"]*)"`).exec(s)
  return m ? m[1].replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : ''
}

function parse(xml: string): UiNode[] {
  const all: UiNode[] = []
  const stack: UiNode[] = []
  for (const m of xml.matchAll(/<node\b([^>]*?)(\/?)>|<\/node>/g)) {
    if (m[0] === '</node>') {
      stack.pop()
      continue
    }
    const a = m[1]
    const bm = /\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]/.exec(attr(a, 'bounds')) ?? ['', '0', '0', '0', '0']
    const [x1, y1, x2, y2] = bm.slice(1).map(Number)
    const node: UiNode = {
      cls: attr(a, 'class'),
      text: attr(a, 'text'),
      desc: attr(a, 'content-desc'),
      id: attr(a, 'resource-id'),
      hint: attr(a, 'hint'),
      clickable: attr(a, 'clickable') === 'true',
      scrollable: attr(a, 'scrollable') === 'true',
      b: { x: x1, y: y1, w: x2 - x1, h: y2 - y1 },
      parent: stack[stack.length - 1] ?? null,
      children: [],
    }
    node.parent?.children.push(node)
    all.push(node)
    if (m[2] !== '/') stack.push(node)
  }
  return all
}

/** الشجرة دلوقتي. `uiautomator` بيرفض لو الشاشة لسه بتتحرّك — بنعيد */
export async function dump(): Promise<UiNode[]> {
  for (let i = 0; i < 5; i++) {
    const out = (await adb(['exec-out', 'uiautomator', 'dump', '/dev/tty']).catch(() => '')) as string
    const xml = out.slice(0, out.lastIndexOf('</hierarchy>') + 12)
    if (xml.includes('<hierarchy')) return parse(xml)
    await sleep(400)
  }
  throw new Error('uiautomator مارجّعش شجرة الواجهة')
}

/* ── الأهداف ──────────────────────────────────────────────────────────
   نفس الصيغ اللي على الويب، عشان الدرس يتكتب بنفس اللغة:

     text=X    عنصر نصّه (أو وصفه) X بالظبط
     text*=X   نصّه بيحتوي X
     tap=X     زي text= بس بيطلع لأقرب حاجة بتتضغط حواليه
     label=X   الوصف (accessibilityLabel) بالظبط
     hint=X    حقل الـplaceholder بتاعه بيبدأ بـX
     id=X      testID
     field=X   الحقل اللي تحت العنوان X — حقول كتير في التطبيق مالهاش
               placeholder، وعنوانها نص لوحده فوقها
     at=X,Y    نقطة على الشاشة (بالوحدات) — لحاجة مالهاش نص ولا وصف، زي
               زرار ☰ جوّه معاينة المتجر في محرّر الثيم
     …#N       التطابق رقم N بترتيب الشاشة: «حفظ#2» لما فيه «حفظ» فوق و«حفظ» تحت
*/
const visible = (n: UiNode) => n.b.w > 0 && n.b.h > 0 && n.b.y < SCREEN.h && n.b.y + n.b.h > 0

export function find(nodes: UiNode[], target: string): UiNode | null {
  const m = /^(text\*?|tap|label|hint|id|field|at)=(.*?)(?:#(\d+))?$/s.exec(target)
  if (!m) throw new Error(`صيغة هدف مش معروفة على أندرويد: «${target}»`)
  const [, kind, v] = m
  const nth = Math.max(0, Number(m[3] ?? 1) - 1)
  if (kind === 'field') return fieldUnder(nodes.filter(visible), v)
  if (kind === 'at') {
    const [x, y] = v.split(',').map(Number)
    const r = 18 * DPR
    return {
      cls: 'point', text: '', desc: '', id: '', hint: '', clickable: true, scrollable: false,
      b: { x: x * DPR - r, y: y * DPR - r, w: r * 2, h: r * 2 }, parent: null, children: [],
    }
  }
  const hit = nodes.filter(visible).filter((n) => {
    if (kind === 'text' || kind === 'tap') return n.text === v || n.desc === v
    if (kind === 'text*') return n.text.includes(v) || n.desc.includes(v)
    if (kind === 'label') return n.desc === v
    if (kind === 'hint') return (n.hint || n.text).startsWith(v) && /EditText/.test(n.cls)
    return n.id === v || n.id.endsWith(`:id/${v}`)
  })
  /* الأعمق: «حفظ» جوّه زرار جوّه شريط — النص نفسه أدق من غلافه. وبعدها
     أول واحد بترتيب الشاشة (فوق لتحت)، مش الأصغر: صورة مقصوصة تحت الشاشة
     كانت بتكسب لأنها أصغر */
  const inside = (a: UiNode['b'], b: UiNode['b']) =>
    a !== b && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h
  const inner = hit.filter((h) => !hit.some((o) => o !== h && inside(o.b, h.b)))
  let n = inner[nth] ?? null
  if (n && kind === 'tap') {
    let p: UiNode | null = n
    while (p && !p.clickable) p = p.parent
    if (p) n = p
  }
  return n
}

/** أقرب حقل كتابة تحت العنوان ومتداخل معاه أفقياً */
function fieldUnder(nodes: UiNode[], title: string): UiNode | null {
  const label = nodes.find((n) => n.text === title && /TextView/.test(n.cls))
  if (!label) return null
  const overlap = (a: UiNode['b'], b: UiNode['b']) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0
  const below = nodes
    .filter((n) => /EditText/.test(n.cls) && n.b.y >= label.b.y + label.b.h - 4 && overlap(n.b, label.b))
    .sort((a, b) => a.b.y - b.b.y)
  return below[0] ?? null
}

export async function waitFor(target: string, timeout = 10_000) {
  const end = Date.now() + timeout
  for (;;) {
    const n = find(await dump(), target)
    if (n) return n
    if (Date.now() > end) throw new Error(`مالقيتش «${target}» على الشاشة`)
    await sleep(350)
  }
}

/** المستطيل بوحدات المحرّك */
export const rectOf = (n: UiNode) => ({ x: n.b.x / DPR, y: n.b.y / DPR, w: n.b.w / DPR, h: n.b.h / DPR })

/* ── الأفعال ─────────────────────────────────────────────────────────── */

export const center = (n: UiNode) => ({ x: Math.round(n.b.x + n.b.w / 2), y: Math.round(n.b.y + n.b.h / 2) })

export async function tap(target: string) {
  const { x, y } = center(await waitFor(target))
  await sh(`input tap ${x} ${y}`)
}

export const swipe = (x1: number, y1: number, x2: number, y2: number, ms = 450) =>
  sh(`input swipe ${x1} ${y1} ${x2} ${y2} ${ms}`)

/**
 * مرّر لحد ما الهدف يبقى في نص الشاشة — زي `scrollIntoView({block:'center'})`.
 *
 * لو الهدف مش باين مانعرفش هو فوق ولا تحت: بنبدأ لتحت، ولو الشاشة
 * ماتغيّرتش بعد السحبة (وصلنا للآخر) بنعكس.
 */
export async function scrollTo(target: string, max = 16) {
  let dir = 1
  let flips = 0
  for (let i = 0; i < max; i++) {
    const nodes = await dump()
    const n = find(nodes, target)
    const top = SCREEN.h * 0.2
    const bottom = SCREEN.h * 0.72
    if (n && n.b.y >= top && n.b.y + n.b.h <= bottom) return
    /* لو باين: بالمسافة اللي توصّله للنص بالظبط. لو لأ: نص شاشة في اتجاهنا */
    const dy = n ? Math.round(n.b.y + n.b.h / 2 - SCREEN.h * 0.45) : Math.round(dir * SCREEN.h * 0.45)
    const step = Math.max(-1100, Math.min(1100, dy))
    const x = SCREEN.w / 2
    const from = step > 0 ? SCREEN.h * 0.7 : SCREEN.h * 0.3
    const before = sig(nodes)
    await swipe(x, from, x, from - step, 600)
    await sleep(500)
    if (!n && sig(await dump()) === before) {
      if (++flips > 1) break
      dir = -dir
    }
  }
  throw new Error(`مقدرتش أوصل لـ«${target}» بالتمرير`)
}

/** بصمة الشاشة من نصوصها ومواقعها — عشان نعرف التمرير حرّك حاجة ولا لأ */
const sig = (nodes: UiNode[]) => nodes.map((n) => `${n.text}${n.desc}@${n.b.y}`).join('|')

export async function scrollBy(px: number) {
  const x = SCREEN.w / 2
  const from = SCREEN.h * 0.6
  await swipe(x, from, x, from - px * DPR, 600)
  await settle()
}

/**
 * الكتابة — بلوحة ADBKeyBoard.
 *
 * `input text` مابيكتبش غير لاتيني، وADBKeyBoard بتستقبل أي نص في إشارة
 * (عربي وأرقام وإيموجي). وكمان مالهاش شكل على الشاشة: كيبورد Gboard كان
 * هياخد نص الشاشة في كل لقطة كتابة ويغطّي الحقل اللي بنشرحه.
 *
 *   adb install keyboardservice-debug.apk   (github.com/senzhk/ADBKeyBoard — v2.5؛
 *   النسخة ٢٫٠ اللي في الريبو مابتستقبلش الإشارات على أندرويد ١٧)
 */
export const IME = 'com.android.adbkeyboard/.AdbIME'
const GBOARD = 'com.google.android.inputmethod.latin/com.android.inputmethod.latin.LatinIME'

export async function typeText(text: string) {
  const b64 = Buffer.from(text, 'utf8').toString('base64')
  await sh(`am broadcast -a ADB_INPUT_B64 --es msg ${b64}`)
}

/** يمسح الحقل اللي عليه التركيز */
export const clearField = () => sh('am broadcast -a ADB_CLEAR_TEXT')

/* ── اللقطة ─────────────────────────────────────────────────────────── */

const raw = () => adb(['exec-out', 'screencap', '-p'], { encoding: 'buffer' }) as Promise<Buffer>

/**
 * اللقطة، وشريط الحالة متنضّف.
 *
 * وضع العرض بيثبّت الساعة والبطارية، بس أيقونات الإشعارات القديمة
 * (Google وخدمات المحاكي) بتفضل جنب الساعة ومافيش أمر بيخفيها على
 * أندرويد ده. فبنغطّيها بلون الشريط نفسه — بنقرا اللون من نقطة فاضية
 * في نص الشريط، عشان يمشي مع أي شاشة فاتحة أو غامقة.
 */
export async function screenshot(): Promise<Buffer> {
  const png = await raw()
  const ff = await ffmpegPath()
  const pixel = (await runBuf(ff, ['-v', 'error', '-i', '-', '-vf', 'crop=1:1:620:36', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], png))
  if (pixel.length < 3) return png
  const hex = [...pixel.subarray(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('')
  return runBuf(
    ff,
    ['-v', 'error', '-i', '-', '-vf', `drawbox=x=190:y=0:w=240:h=72:color=0x${hex}:t=fill`, '-f', 'image2', '-c:v', 'png', '-'],
    png,
  )
}

let ffCache: string | null = null
async function ffmpegPath() {
  if (!ffCache) ffCache = ((await import('ffmpeg-static')).default as unknown as string | null) ?? 'ffmpeg'
  return ffCache
}

function runBuf(cmd: string, args: string[], input: Buffer): Promise<Buffer> {
  return new Promise((ok, fail) => {
    const p = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'] })
    const out: Buffer[] = []
    p.stdout.on('data', (d: Buffer) => out.push(d))
    p.on('error', fail)
    p.on('close', (code) => (code === 0 ? ok(Buffer.concat(out)) : fail(new Error(`${cmd} خرج بـ${code}`))))
    p.stdin.end(input)
  })
}

/**
 * استنّى الشاشة تهدى: لقطتين ورا بعض متطابقتين.
 *
 * على الويب كنا بنستنّى الشبكة والصور؛ هنا مافيش طريقة نعرف بيها إن
 * الطلب رجع، فاللقطة نفسها هي المقياس — لو مابقتش بتتغيّر، يبقى خلصت.
 */
export async function settle(min = 350, timeout = 6000): Promise<Buffer> {
  await sleep(min)
  const end = Date.now() + timeout
  let prev = ''
  let png = await raw()
  for (;;) {
    const h = createHash('sha1').update(png.subarray(0)).digest('hex')
    if (h === prev || Date.now() > end) return screenshot()
    prev = h
    await sleep(250)
    png = await raw()
  }
}

/* ── كأداة لوحدها ───────────────────────────────────────────────────── */

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, arg] = process.argv.slice(2)
  if (cmd === 'setup') await setup()
  else if (cmd === 'restore') await restore()
  else if (cmd === 'launch') await launch()
  else if (cmd === 'tap') await tap(arg)
  else if (cmd === 'scroll') await scrollTo(arg)
  else if (cmd === 'type') await typeText(arg)
  else if (cmd === 'shot') writeFileSync(arg ?? 'android.png', await settle())
  else if (cmd === 'ui') {
    for (const n of await dump()) {
      if (!(n.text || n.desc || n.id.includes(':id/')) || !visible(n)) continue
      const r = rectOf(n)
      console.log(
        `${n.clickable ? '●' : ' '} ${n.cls.split('.').pop()?.padEnd(12)} ${JSON.stringify(n.text || n.desc).slice(0, 40).padEnd(42)} ${[r.x, r.y, r.w, r.h].map((v) => Math.round(v)).join(',')}`,
      )
    }
  } else console.log('setup | restore | launch | ui | tap <هدف> | scroll <هدف> | type <نص> | shot <ملف>')
}

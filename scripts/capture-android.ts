/**
 * اللقط من تطبيق التاجر على أندرويد.
 *
 * نفس عقد `capture.ts` بالظبط — نفس ترقيم الأفعال، ونفس `manifest.json`،
 * ونفس قاعدة «جوّه `par` القياس قبل التنفيذ». الفرق الوحيد إن اللي بيسوق
 * محاكي بـ`adb` (`android.ts`) بدل متصفح، فالتركيب والصوت والتصدير
 * مابيعرفوش أصلاً إن اللقطات جاية من تطبيق.
 *
 * `open()` في الدرس:
 *   open('app')                 ← التطبيق من الأول (على الشاشة الرئيسية)
 *   open('qumra://orders/123')  ← رابط داخلي
 *
 *   pnpm capture app-tour
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEVICES } from '../src/engine/devices.ts'
import { annotate, leavesOf, signature, type Node } from '../src/engine/tree.ts'
import type { Capture, LeafCapture, Lesson } from '../src/engine/types.ts'
import * as A from './android.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

type Leaf = Extract<Node, { kind: 'leaf' }>

const targetOf = (a: Leaf['a']) =>
  'target' in a && typeof a.target === 'string' && a.kind !== 'scroll' && !(a.kind === 'click' && a.hidden)
    ? a.target
    : null

/**
 * التطبيق قام: شاشة فيها نصوص حقيقية، ومافيش شريط «Loading from» بتاع
 * Metro — ومرتين ورا بعض، عشان أول شجرة بعد الفتح ممكن تبقى لسه الشاشة
 * القديمة قبل ما تتقفل.
 */
async function appReady(timeout = 90_000) {
  const end = Date.now() + timeout
  await A.sleep(2000)
  let ok = 0
  for (;;) {
    const nodes = await A.dump().catch(() => [])
    const loading = nodes.some((n) => /Loading from|Bundling|Downloading|Refreshing/.test(n.text))
    const texts = nodes.filter((n) => n.text && /TextView/.test(n.cls)).length
    ok = !loading && texts >= 3 ? ok + 1 : 0
    if (ok >= 2) return
    if (Date.now() > end) throw new Error('التطبيق مافتحش — Metro شغّال؟  (npm run start:prod في qumra-app)')
    await A.sleep(800)
  }
}

export async function captureAndroid(lesson: Lesson): Promise<number> {
  const dev = DEVICES.android
  const outDir = resolve(ROOT, 'public/shots', lesson.id)
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })
  if (lesson.hide?.length || lesson.blur?.length || lesson.css)
    console.warn('  ⚠︎ hide/blur/css مالهمش أثر على أندرويد — بيتجاهلوا')

  const leaves: Record<number, LeafCapture> = {}
  let shotN = 0
  let step = 0

  /** اللقطة بعد ما الشاشة تهدى — `settle` بيرجّع آخر لقطة ثابتة */
  async function shot(min?: number): Promise<string> {
    const png = await A.settle(min)
    const file = `${String(++shotN).padStart(3, '0')}.png`
    writeFileSync(resolve(outDir, file), png)
    return file
  }

  async function measure(n: number, target: string) {
    const node = await A.waitFor(target)
    const r = A.rectOf(node)
    if (r.y + r.h > dev.h || r.y < 0) console.warn(`  ⚠︎ «${target}» بره الشاشة — ضيف scroll('${target}') قبله`)
    leaves[n] = { ...leaves[n], rect: r }
  }

  async function perform({ n, a }: Leaf) {
    switch (a.kind) {
      case 'open': {
        if (a.path === 'app') await A.launch()
        else if (a.path.includes('://')) await A.openLink(a.path)
        else throw new Error(`open('${a.path}') — على أندرويد: open('app') أو رابط داخلي`)
        await appReady()
        leaves[n] = { ...leaves[n], shots: [{ file: await shot(1200), at: 0 }] }
        return
      }
      case 'click': {
        if (!a.press) return
        await A.tap(a.target)
        if (a.until) await A.waitFor(a.until, 30_000)
        if (a.hidden || a.shot === false) {
          await A.settle(800)
          return
        }
        leaves[n] = { ...leaves[n], shots: [{ file: await shot(600), at: 0 }] }
        return
      }
      case 'type': {
        await A.tap(a.target)
        await A.clearField()
        const shots = [{ file: await shot(), at: 0 }]
        /* نفس الويب: الكتابة على ~٨ دفعات، لقطة بعد كل دفعة */
        const size = Math.max(1, Math.ceil(a.text.length / 8))
        for (let i = 0; i < a.text.length; i += size) {
          await A.typeText(a.text.slice(i, i + size))
          shots.push({ file: await shot(150), at: Math.min(a.text.length, i + size) })
        }
        leaves[n] = { ...leaves[n], shots }
        return
      }
      case 'snap': {
        if (a.delay) await A.sleep(a.delay * 1000)
        leaves[n] = { ...leaves[n], shots: [{ file: await shot(600), at: 0 }] }
        return
      }
      case 'scroll': {
        if (a.target) await A.scrollTo(a.target)
        else await A.scrollBy(a.by ?? 0)
        leaves[n] = { ...leaves[n], shots: [{ file: await shot(), at: 0 }] }
        return
      }
    }
  }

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
  console.log(`${lesson.title} · ${dev.label} ${dev.w}×${dev.h} ×${dev.shot} · ${A.PKG}`)
  await A.setup()
  await A.pushGallery(resolve(ROOT, 'assets/android-gallery'))

  try {
    for (const node of tree) {
      step++
      await run(node)
      process.stdout.write(
        `\r  ${String(Math.round((step / tree.length) * 100)).padStart(3)}٪  ${step}/${tree.length}  ${shotN} لقطة   `,
      )
    }
    process.stdout.write('\n')
    const cap: Capture = {
      lesson: lesson.id,
      device: 'android',
      signature: signature(lesson.actions, 'android'),
      capturedAt: new Date().toISOString(),
      base: `android:${A.PKG}`,
      w: dev.w,
      h: dev.h,
      dsf: dev.shot,
      leaves,
    }
    writeFileSync(resolve(outDir, 'manifest.json'), `${JSON.stringify(cap, null, 2)}\n`)
    console.log(`✓ ${shotN} لقطة في ${((Date.now() - started) / 1000).toFixed(1)}ث → public/shots/${lesson.id}/`)
    return 0
  } catch (err) {
    process.stdout.write('\n')
    const dbg = resolve(ROOT, 'out', `capture-error-${lesson.id}.png`)
    mkdirSync(dirname(dbg), { recursive: true })
    writeFileSync(dbg, await A.screenshot().catch(() => Buffer.alloc(0)))
    console.error(`✗ خطوة ${step}: ${(err as Error).message.split('\n')[0]}`)
    console.error(`  الشاشة وقت الخطأ: ${dbg}`)
    return 1
  } finally {
    await cleanup(lesson)
  }
}

/**
 * التنضيف — من الأول: التطبيق بيتفتح من جديد، والأفعال بتمشي لحد الحاجة
 * اللي الدرس عملها وتمسحها.
 *
 * الحارس هو الاسم بالظبط: الضغطة على المنتج بتستنّى `tap=<الاسم>` يظهر
 * حرف بحرف، ولو مالقيتهوش مافيش ولا ضغطة بعدها. على الويب الحارس كان
 * عنوان الصفحة؛ هنا العنوان ممكن يكون متمرّر بره الشاشة ساعة ما اللقط
 * يقع، فالأضمن نرجع للقايمة وندوّر عليه.
 */
async function cleanup(lesson: Lesson) {
  const c = lesson.cleanup
  if (!c) return
  try {
    await A.launch()
    await appReady()
    for (const node of annotate(c.actions)) {
      for (const l of leavesOf(node)) {
        if (l.a.kind === 'click') {
          if (l.a.target.endsWith(c.heading) && !(await A.waitFor(l.a.target, 8000).catch(() => null))) {
            console.warn(`  ⚠︎ التنضيف اتلغى — مالقيتش «${c.heading}». راجع المتجر بإيدك.`)
            return
          }
          await A.tap(l.a.target)
        } else if (l.a.kind === 'scroll' && l.a.target) await A.scrollTo(l.a.target)
        await A.settle(600)
      }
    }
    console.log(`  🧹 اتمسح «${c.heading}»`)
  } catch (err) {
    console.warn(`  ⚠︎ التنضيف وقع: ${(err as Error).message.split('\n')[0]} — امسح «${c.heading}» بإيدك`)
  }
}

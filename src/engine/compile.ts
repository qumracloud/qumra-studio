import { DEVICES } from './devices.ts'
import { annotate, signature, type Node } from './tree.ts'
import type { Capture, Lesson, Pt, Rect, Timeline } from './types.ts'
import { spokenOf, type VoiceManifest } from './voice.ts'
import { revealCount } from './scene.ts'

/** الكلام بيبدأ والمشهد لسه بيظهر، والمشهد بيختفي واللي بعده بيبدأ —
    من غير وقفة صامتة في النص */
const SCENE_IN = 0
import {
  ANTICIPATE,
  BOOKEND_FADE,
  CAM,
  CPS,
  FADE,
  HOLD,
  INTRO,
  MAX_ZOOM,
  MIN_SAY,
  MOVE,
  OPEN,
  OUTRO,
  PRESS_TAIL,
  READ_CPS,
  SCROLL,
  SWAP,
  TAIL,
  VOICE_HOLD,
} from './timing.ts'

/* ============================================================================
   المُجمِّع: أفعال + لقط ← → تايم لاين مطلق.

   هنا بتتحقن مبادئ الأنيميشن مرة واحدة: الترقّب قبل الضغطة، والكاميرا
   اللي بتعدّي هدفها وترجع، والوقفة بعد الكلام. اللي بيكتب الدرس بيكتب
   «قول» و«اضغط» والإيقاع بييجي معاهم.

   ومافيش شبكة هنا خالص: المستطيلات واللقطات جاية من `Capture` اللي
   اتكتب على القرص قبل كده.
   ========================================================================== */

function describe(n: Node): string {
  if (n.kind === 'par') return n.children.map(describe).join('  +  ')
  if (n.kind === 'after') return `بعد ${n.delay}ث: ${describe(n.child)}`
  if (n.kind === 'seq') return n.children.map(describe).join('  ←  ')
  if (n.kind === 'scene') return `مشهد «${'title' in n.spec && n.spec.title ? n.spec.title : n.spec.kind}»`
  const a = n.a
  switch (a.kind) {
    case 'open':
      return `افتح ${a.path}`
    case 'say':
      return `«${a.text}»`
    case 'point':
      return `الماوس ← ${a.target}`
    case 'click':
      return `ضغطة ${a.target}${a.hidden ? ' (من ورا الكاميرا)' : a.press ? '' : ' (تمثيل)'}`
    case 'type':
      return `كتابة ${a.target} ← «${a.mask ? '•••' : a.text}»`
    case 'scroll':
      return a.target ? `تمرير لـ${a.target}` : `تمرير ${a.by}px`
    case 'zoom':
      return a.target ? `تقريب ${a.target}` : 'شاشة كاملة'
    case 'spot':
      return a.target ? `سبوت ${a.target}` : 'إطفاء السبوت'
    case 'snap':
      return 'لقطة جديدة'
    case 'wait':
      return `وقفة ${a.dur}ث`
  }
}

export const sayDur = (text: string, sub?: string) =>
  Math.max(MIN_SAY, (text.length + (sub?.length ?? 0) * 0.6) / READ_CPS + 0.5)

const center = (r: Rect): Pt => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })

export function compile(lesson: Lesson, cap: Capture | null, voice: VoiceManifest | null = null): Timeline {
  const device = DEVICES[lesson.device ?? 'laptop']
  const { w: W, h: H } = device
  const fps = lesson.fps ?? 30
  const bookends = lesson.bookends ?? true

  const tl: Timeline = {
    id: lesson.id,
    title: lesson.title,
    kicker: lesson.kicker,
    w: W,
    h: H,
    fps,
    duration: 0,
    start: 0,
    end: 0,
    bookends,
    touch: ['phone', 'android'].includes(lesson.device ?? 'laptop'),
    swaps: [],
    cams: [],
    moves: [],
    presses: [],
    spots: [],
    captions: [],
    scenes: [],
    sfx: [],
    speech: [],
    audio: voice?.whole ?? null,
    unvoiced: 0,
    beats: [],
    capture: !cap
      ? 'none'
      : cap.signature !== signature(lesson.actions, lesson.device ?? 'laptop')
        ? 'stale'
        : 'ok',
    missing: [],
  }

  /** مستطيل الهدف من اللقط — ولو مش موجود، نص الشاشة عشان الدرس يفضل يتعرض */
  const rectOf = (n: number, target: string): Rect => {
    const r = cap?.leaves[n]?.rect
    if (r) return r
    if (cap && !tl.missing.includes(target)) tl.missing.push(target)
    return { x: W / 2 - 60, y: H / 2 - 20, w: 120, h: 40 }
  }
  const shotsOf = (n: number) => cap?.leaves[n]?.shots ?? []

  /** الكاميرا بتقرّب لحد ما الهدف ياخد حوالي نص الكادر */
  const zoomFor = (r: Rect, scale?: number) =>
    scale ?? Math.min(MAX_ZOOM, Math.max(1.25, Math.min((W * 0.42) / r.w, (H * 0.42) / r.h)))

  const run = (node: Node, t0: number): number => {
    if (node.kind === 'par') return Math.max(t0, ...node.children.map((c) => run(c, t0)))
    if (node.kind === 'after') return run(node.child, t0 + node.delay)
    if (node.kind === 'seq') return node.children.reduce((t, c) => run(c, t), t0)
    if (node.kind === 'scene') {
      /* الجمل جوّا المشهد ورا بعض، وكل جملة بتطلّع عنصرها */
      let t = t0 + SCENE_IN
      const starts: number[] = []
      for (const c of node.children) {
        if (c.kind === 'leaf' && c.a.kind === 'say') starts.push(t)
        t = run(c, t)
      }
      const t1 = t
      const n = revealCount(node.spec)
      const marks =
        starts.length === n + 1
          ? starts.slice(1)
          : starts.length === n
            ? starts
            : Array.from({ length: n }, (_, i) => t0 + SCENE_IN + ((t1 - t0 - SCENE_IN) * 0.8 * (i + 0.5)) / n)
      tl.scenes.push({ t0, t1, spec: node.spec, marks: marks.map((m) => m + 0.15) })
      if (node.spec.kind === 'custom') {
        node.spec.sfx?.forEach((k, i) => k && marks[i] != null && tl.sfx.push({ t: marks[i] + 0.15, kind: k }))
        node.spec.sfxAt?.forEach((e) => tl.sfx.push({ t: t0 + e.at, kind: e.kind }))
      }
      return t1
    }

    const { a, n } = node
    switch (a.kind) {
      case 'open': {
        const shot = shotsOf(n)[0]
        const first = tl.swaps.length === 0
        if (shot) tl.swaps.push({ t: t0, file: shot.file, dur: first ? 0 : OPEN, mode: first ? 'cut' : 'fade' })
        return first ? t0 : t0 + OPEN
      }
      case 'say': {
        /* مع الصوت المدّة **مقاسة** من الملف — لو حسبناها من النص الكابشن
           والصوت بيفترقوا وكل اللي بعدهم بيتزحزح */
        const text = spokenOf(a)
        const line = voice?.lines[text]
        if (voice && !line) tl.unvoiced++
        /* مع الصوت: السطر بياخد لحد بداية السطر اللي بعده **في الأداء** —
           يعني الوقفة الطبيعية بين الجملتين جزء منه. فلو الجملة اللي بعدها
           جاية على طول في الفيديو، المقطعين بيتلزقوا والأداء بيتسمع متصل
           زي ما اتسجّل. القطع بيحصل بس لما حاجة تانية تاخد وقت بينهم */
        const until = line ? (follow.get(text) ?? line.end + VOICE_HOLD) : 0
        const d = line ? until - line.start : (a.dur ?? sayDur(a.text, a.sub))
        if (line) tl.speech.push({ t0, from: line.start, to: until, text })
        tl.captions.push({ t0, t1: t0 + d, text: a.text, sub: a.sub })
        return t0 + d + (voice ? 0 : HOLD)
      }
      case 'point': {
        tl.moves.push({ t0, t1: t0 + MOVE, to: center(rectOf(n, a.target)) })
        return t0 + MOVE
      }
      case 'click': {
        if (a.hidden) return t0
        const at = center(rectOf(n, a.target))
        tl.moves.push({ t0, t1: t0 + MOVE, to: at })
        const press = t0 + MOVE + ANTICIPATE
        tl.presses.push({ t: press, at })
        const shot = shotsOf(n)[0]
        if (shot) tl.swaps.push({ t: press + 0.1, file: shot.file, dur: SWAP, mode: 'fade' })
        return press + PRESS_TAIL
      }
      case 'type': {
        const at = center(rectOf(n, a.target))
        tl.moves.push({ t0, t1: t0 + MOVE, to: at })
        const press = t0 + MOVE + ANTICIPATE
        tl.presses.push({ t: press, at })
        const typing = press + 0.25
        const dur = a.text.length / CPS
        /* كل لقطة متسجّل معاها كام حرف كان مكتوب — فبتظهر في نفس
           اللحظة اللي الحرف ده كان هيتكتب فيها */
        for (const s of shotsOf(n)) {
          tl.swaps.push({ t: typing + (s.at / Math.max(1, a.text.length)) * dur, file: s.file, dur: 0, mode: 'cut' })
        }
        return typing + dur + 0.3
      }
      case 'scroll': {
        const shot = shotsOf(n)[0]
        if (shot) tl.swaps.push({ t: t0, file: shot.file, dur: SCROLL, mode: 'scroll' })
        return t0 + SCROLL
      }
      case 'zoom': {
        if (!a.target) tl.cams.push({ t0, t1: t0 + CAM, f: { x: W / 2, y: H / 2 }, s: 1 })
        else {
          const r = rectOf(n, a.target)
          tl.cams.push({ t0, t1: t0 + CAM, f: center(r), s: zoomFor(r, a.scale) })
        }
        return t0 + CAM
      }
      case 'spot': {
        tl.spots.push({ t: t0, rect: a.target ? rectOf(n, a.target) : null })
        return t0 + FADE
      }
      case 'snap': {
        const shot = shotsOf(n)[0]
        if (shot) tl.swaps.push({ t: t0, file: shot.file, dur: OPEN, mode: 'fade' })
        /* الذوبان بيكمّل واللي بعده بيبدأ — مايوقّفش الكلام */
        return t0
      }
      case 'wait':
        return t0 + a.dur
    }
  }

  /* كل سطر ← بداية السطر اللي بعده في ملف الأداء */
  const follow = new Map<string, number>()
  if (voice) {
    const ls = Object.entries(voice.lines)
    ls.forEach(([t, l], i) => follow.set(t, ls[i + 1]?.[1].start ?? l.end + VOICE_HOLD))
  }

  const start = bookends ? INTRO - BOOKEND_FADE : 0.3
  let t = start
  annotate(lesson.actions).forEach((node, i) => {
    const t1 = run(node, t)
    tl.beats.push({ n: i + 1, t0: t, t1, label: describe(node) })
    t = t1
  })

  tl.start = start
  tl.end = t
  tl.duration = bookends ? t + OUTRO - BOOKEND_FADE : t + TAIL
  /* الترتيب بالوقت — `par` و`after` بيحطّوا حاجات قبل اللي اتكتب قبلها */
  tl.swaps.sort((x, y) => x.t - y.t)
  tl.cams.sort((x, y) => x.t0 - y.t0)
  tl.moves.sort((x, y) => x.t0 - y.t0)
  tl.spots.sort((x, y) => x.t - y.t)

  /* ── الكابشن فوق ولا تحت؟ ───────────────────────────────────────────
     الكابشن بيقعد تحت، وده بالظبط مكان زرار «حفظ» وآخر الحقول على
     الموبايل. لو السبوت أو الضغطة اللي في نفس الجملة تحت، الكابشن
     بيطلع فوق. القرار مرة واحدة للجملة كلها — لو اتحسب كل فريم
     الكابشن كان هينطّ في نص الكلام. */
  const low = (y: number) => y > H * 0.6
  for (const c of tl.captions) {
    let spot: Rect | null = null
    for (const k of tl.spots) if (k.t <= c.t0 + 0.3) spot = k.rect
    const pressLow = tl.presses.some((p) => p.t >= c.t0 && p.t <= c.t1 && low(p.at.y))
    c.top = (!!spot && low(spot.y + spot.h)) || pressLow
  }
  return tl
}

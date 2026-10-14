import { easeInOutCubic, followThrough, outBack } from './ease.ts'
import { clamp, fade, lerp, progress } from './interp.ts'
import type { FrameState, Pt, Rect, Timeline } from './types.ts'
import { ANTICIPATE, BOOKEND_FADE, FADE, INTRO, OUTRO, PRESS_TAIL, RIPPLE } from './timing.ts'

/* ============================================================================
   العيّنة: (تايم لاين، وقت) ← → فريم.

   الدالة الأساسية في المشروع كله. دالة خالصة — نفس `t` نفس الفريم،
   سواء في المعاينة أو في التصدير أو في السحب على المسطرة.
   ========================================================================== */

/**
 * قيمة متتابعة بمفاتيح متداخلة.
 *
 * كل مفتاح بيبدأ من **قيمة اللحظة اللي بدأ فيها** — مش من هدف اللي قبله.
 * فلو الكاميرا لسه ماوصلتش وجالها هدف جديد، بتلفّ من مكانها الحالي من
 * غير قفزة.
 */
function chain<K extends { t0: number; t1: number }, V>(
  keys: K[],
  t: number,
  init: V,
  target: (k: K) => V,
  mix: (a: V, b: V, p: number) => V,
  ease: (p: number) => number,
): V {
  let from = init
  let last: K | null = null
  for (const k of keys) {
    if (k.t0 > t) break
    if (last) from = mix(from, target(last), ease(progress(k.t0, last.t0, last.t1)))
    last = k
  }
  return last ? mix(from, target(last), ease(progress(t, last.t0, last.t1))) : init
}

const mixPt = (a: Pt, b: Pt, p: number): Pt => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) })

export function sample(tl: Timeline, t: number): FrameState {
  const { w: W, h: H } = tl

  /* ── اللقطة ─────────────────────────────────────────────────────────── */
  let cur = -1
  for (let i = 0; i < tl.swaps.length; i++) if (tl.swaps[i].t <= t) cur = i
  const sw = tl.swaps[cur]
  const plate: FrameState['plate'] = sw
    ? {
        file: sw.file,
        prev: tl.swaps[cur - 1]?.file ?? null,
        p: sw.dur ? easeInOutCubic(progress(t, sw.t, sw.t + sw.dur)) : 1,
        mode: sw.mode,
      }
    : { file: tl.swaps[0]?.file ?? null, prev: null, p: 1, mode: 'cut' }

  /* ── الكاميرا ───────────────────────────────────────────────────────── */
  type Cam = { f: Pt; s: number }
  const cam0: Cam = { f: { x: W / 2, y: H / 2 }, s: 1 }
  const raw = chain<Timeline['cams'][number], Cam>(
    tl.cams,
    t,
    cam0,
    (k) => ({ f: k.f, s: k.s }),
    (a, b, p) => ({ f: mixPt(a.f, b.f, p), s: lerp(a.s, b.s, p) }),
    followThrough(0.05),
  )
  /* حواف اللقطة مايبانش وراها فراغ: النقطة المركزية محبوسة بحيث الكادر
     كله جوّه اللقطة مهما قرّبت */
  const s = Math.max(1, raw.s)
  const cam = {
    s,
    f: {
      x: clamp(raw.f.x, W / (2 * s), W - W / (2 * s)),
      y: clamp(raw.f.y, H / (2 * s), H - H / (2 * s)),
    },
  }

  /* ── الماوس ─────────────────────────────────────────────────────────── */
  const home: Pt = { x: W * 0.5, y: H * 0.78 }
  const pos = chain(tl.moves, t, home, (k) => k.to, mixPt, easeInOutCubic)
  let press = 1
  for (const p of tl.presses) {
    if (t >= p.t - ANTICIPATE && t < p.t) press = 1 - 0.2 * easeInOutCubic(progress(t, p.t - ANTICIPATE, p.t))
    else if (t >= p.t && t < p.t + PRESS_TAIL) press = lerp(0.8, 1, outBack(2.2)(progress(t, p.t, p.t + PRESS_TAIL)))
  }
  const firstMove = tl.moves[0]?.t0 ?? Infinity
  const cursorOpacity = progress(t, firstMove - 0.35, firstMove)

  const ripples = tl.presses
    .filter((p) => t >= p.t && t < p.t + RIPPLE)
    .map((p) => ({ ...p.at, p: progress(t, p.t, p.t + RIPPLE) }))
    .map((r) => ({ ...r, ...toScreen(r, cam, W, H) }))

  /* ── السبوت ─────────────────────────────────────────────────────────── */
  let spot: FrameState['spot'] = null
  let si = -1
  for (let i = 0; i < tl.spots.length; i++) if (tl.spots[i].t <= t) si = i
  if (si >= 0) {
    const k = tl.spots[si]
    const prev = tl.spots[si - 1]?.rect ?? null
    const p = easeInOutCubic(progress(t, k.t, k.t + FADE))
    if (k.rect && prev) spot = { ...mixRect(prev, k.rect, p), p: 1 }
    else if (k.rect) spot = { ...k.rect, p }
    else if (prev && p < 1) spot = { ...prev, p: 1 - p }
  }
  if (spot) spot = { ...rectToScreen(spot, cam, W, H), p: spot.p }

  /* ── الكابشن ────────────────────────────────────────────────────────── */
  let caption: FrameState['caption'] = null
  for (const [i, c] of tl.captions.entries()) {
    const p = fade(t, c.t0, c.t1 + FADE, FADE)
    if (p > 0)
      caption = {
        text: c.text,
        sub: c.sub,
        p,
        top: !!c.top,
        local: t - c.t0,
        dur: c.t1 - c.t0,
        index: i,
        count: tl.captions.length,
      }
  }

  /* ── المقدمة والخاتمة ───────────────────────────────────────────────── */
  let bookend: FrameState['bookend'] = null
  if (tl.bookends) {
    if (t < INTRO) bookend = { kind: 'intro', local: t, fade: 1 - progress(t, INTRO - BOOKEND_FADE, INTRO) }
    const o = tl.duration - OUTRO
    if (t >= o) bookend = { kind: 'outro', local: t - o, fade: progress(t, o, o + BOOKEND_FADE) }
  }

  /* ── مشهد الشرح ─────────────────────────────────────────────────────── */
  let scene: FrameState['scene'] = null
  for (const sc of tl.scenes) {
    const f = fade(t, sc.t0, sc.t1 + 0.35, 0.4)
    if (f > 0)
      scene = {
        spec: sc.spec,
        local: t - sc.t0,
        fade: f,
        reveal: sc.marks.map((m) => progress(t, m, m + 0.6)),
        since: sc.marks.map((m) => t - m),
      }
  }

  return {
    plate,
    scene,
    cam,
    cursor: { ...toScreen(pos, cam, W, H), scale: press, opacity: cursorOpacity },
    ripples,
    spot,
    caption,
    bookend,
    progress: progress(t, tl.start, tl.end),
  }
}

/** من فضاء الصفحة لفضاء الشاشة — نفس التحويل اللي على طبقة اللقطة */
export function toScreen(p: Pt, cam: { f: Pt; s: number }, W: number, H: number): Pt {
  return { x: (p.x - cam.f.x) * cam.s + W / 2, y: (p.y - cam.f.y) * cam.s + H / 2 }
}

function rectToScreen(r: Rect, cam: { f: Pt; s: number }, W: number, H: number): Rect {
  const p = toScreen(r, cam, W, H)
  return { x: p.x, y: p.y, w: r.w * cam.s, h: r.h * cam.s }
}

function mixRect(a: Rect, b: Rect, p: number): Rect {
  return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), w: lerp(a.w, b.w, p), h: lerp(a.h, b.h, p) }
}

export const frameCount = (tl: Timeline) => Math.round(tl.duration * tl.fps)

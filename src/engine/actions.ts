import type { SceneSpec } from './scene.ts'
import type { Action, Target } from './types.ts'

/* ============================================================================
   لغة التأليف.

   الأفعال متسلسلة: كل واحد بيبدأ لما اللي قبله يخلص. `par(...)` بتشغّل
   مجموعة مع بعض، و`after(ث, ...)` بتأجّل جوّه المجموعة — عشان الضغطة
   تحصل **جوّه** الجملة عند الكلمة المفتاحية مش بعدها.

   مفيش أرقام توقيت غير دي: الترقّب قبل الضغطة، والاستمرارية في الكاميرا،
   والوقفة بعد الكلام — كلهم في `timing.ts` ومتحقونين في المُجمِّع.
   ========================================================================== */

/** افتح صفحة في app.qumra.cloud — مسار نسبي أو رابط كامل */
export const open = (path = '/'): Action => ({ kind: 'open', path })

/**
 * كابشن، وبيتقال بالصوت لو اتولّد. مدّته من الصوت — ولو مافيش، من طول
 * النص. `voice` لو المنطوق لازم يختلف عن المكتوب.
 */
export const say = (text: string, opts: { sub?: string; dur?: number; voice?: string } = {}): Action => ({
  kind: 'say',
  text,
  ...opts,
})

/** الماوس يروح للهدف */
export const point = (target: Target): Action => ({ kind: 'point', target })

/**
 * ضغطة. الماوس بيروح لوحده، والضغطة بتحصل فعلاً على app.qumra.cloud
 * وقت اللقط. `{ press: false }` للأزرار اللي مش عايزينها تتنفّذ
 * بجد (حفظ، حذف، دفع) — الماوس بيضغط في الفيديو بس.
 */
export const click = (
  target: Target,
  opts: {
    press?: boolean
    shot?: false
    /** اللقطة بعد الضغطة تستنّى الهدف ده يظهر — لشاشة بتحمّل على مراحل */
    until?: Target
  } = {},
): Action => ({
  kind: 'click',
  target,
  press: opts.press ?? true,
  ...(opts.shot === false ? { shot: false as const } : {}),
  ...(opts.until ? { until: opts.until } : {}),
})

/**
 * لقطة جديدة للشاشة زي ما هي، بذوبان. بعد `offstage` — الشاشة اتغيّرت من
 * ورا الكاميرا، و`snap` بيوريها. وكمان `click(…, { shot: false })` للضغطة
 * اللي بتفتح حاجة مش عايزينها تبان.
 */
export const snap = (opts: { delay?: number } = {}): Action => ({
  kind: 'snap',
  /** ثواني يستنّاها اللقط قبل الصورة — لبحث بيفلتر بعد ما تبطّل كتابة */
  ...(opts.delay ? { delay: opts.delay } : {}),
})

/**
 * ضغطة «من ورا الكاميرا»: بتتنفّذ وقت اللقط بس، ومالهاش وقت ولا ماوس ولا
 * لقطة في الفيديو. للشاشات اللي مش عايزينها تبان — زي نافذة اختيار الصور
 * بتاعة أندرويد (إنجليزي، وفيها كل صور الجهاز). اللقطة اللي بعدها بتوري
 * النتيجة على طول.
 */
export const offstage = (target: Target): Action => ({ kind: 'click', target, press: true, hidden: true })

/** كتابة في حقل — بتتكتب فعلاً، والفيديو بيوريها حرف حرف. `mask` لكلمة المرور */
export const type = (target: Target, text: string, opts: { mask?: boolean } = {}): Action => ({
  kind: 'type',
  target,
  text,
  mask: opts.mask ?? false,
})

/** مرّر لحد الهدف (أو بعدد بكسل) */
export const scroll = (to: Target | number): Action =>
  typeof to === 'number' ? { kind: 'scroll', by: to } : { kind: 'scroll', target: to }

/** الكاميرا تقرّب على الهدف */
export const zoom = (target: Target, scale?: number): Action => ({ kind: 'zoom', target, scale })

/** الكاميرا ترجع للشاشة كاملة */
export const wide = (): Action => ({ kind: 'zoom' })

/** سبوت لايت على الهدف — كل اللي حواليه بيعتم */
export const spot = (target: Target): Action => ({ kind: 'spot', target })

export const unspot = (): Action => ({ kind: 'spot' })

export const wait = (dur: number): Action => ({ kind: 'wait', dur })

export const par = (...actions: Action[]): Action => ({ kind: 'par', actions })

export const after = (delay: number, ...actions: Action[]): Action => ({
  kind: 'after',
  delay,
  action: actions.length === 1 ? actions[0] : par(...actions),
})

/** اختصار شائع: اضغط وقرّب في نفس اللحظة */
export const tap = (target: Target, opts: { press?: boolean } = {}): Action =>
  par(click(target, opts), zoom(target))

/**
 * مشهد شرح متحرّك — بيقطع من الشاشة لفكرة، وبيرجع بعدها.
 *
 *   scene({ kind: 'points', title: 'هتتعلّم إيه', items: [...] },
 *     say('في الكورس ده هتتعلّم…'),
 *     say('تضيف منتجاتك…'),   ← بتطلّع أول عنصر
 *     …)
 *
 * جوّاه جمل و`wait` بس — الشاشة اللي وراه بتفضل زي ما هي.
 */
export const scene = (spec: SceneSpec, ...actions: Action[]): Action => ({ kind: 'scene', spec, actions })

/**
 * أفعال ورا بعض — جوّه `par` بس بيبان فرقها: `par(type(…), seq(say(أ), say(ب)))`
 * الجملتين بيتقالوا ورا بعض والكتابة شغّالة، من غير ما الجملة التانية
 * تستنّى الكتابة تخلص.
 */
export const seq = (...actions: Action[]): Action => ({ kind: 'seq', actions })

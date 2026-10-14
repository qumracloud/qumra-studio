import type { DeviceKey } from './devices.ts'
import type { SceneSpec, SfxKind } from './scene.ts'

/* ============================================================================
   أنواع المحرّك.

   الفرق عن الاستوديو الأصلي في كلمة: **اللوحة مش جوّه إطار**.
   app.qumra.cloud أصل تاني ومحتاج تسجيل دخول، فمينفعش نحطّه في
   `<iframe>` ونقرا الـDOM بتاعه. فالشغل اتقسم مرحلتين:

   ١. اللقط   — متصفح حقيقي بيفتح app.qumra.cloud وبينفّذ الدرس فعلاً:
                بيضغط ويكتب ويمرّر، وبعد كل تغيير بياخد لقطة ويقيس
                مستطيلات الأهداف. الناتج `Capture` على القرص.
   ٢. التركيب — نفس فكرة الأصل بالظبط: كل فريم دالة في الوقت. الكاميرا
                والماوس والسبوت والكابشن بيتحسبوا من `t` فوق اللقطات.

   المكسب: التصدير مابيلمسش الشبكة خالص، فالفيديو ثابت ومتكرّر — واللقط
   بيتعاد بأمر واحد لما اللوحة تتغيّر.
   ========================================================================== */

export interface Pt {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * هدف — أي حاجة Playwright بيفهمها، وزيادة عليها اختصارات قمرة:
 *
 *   `text=إضافة منتج`   العنصر اللي نصه كده بالظبط
 *   `text*=إضافة`       اللي نصه بيحتوي ده
 *   `tap=المنتجات`      زي `text=` بس بيطلع لأقرب حاجة بتتضغط حواليه
 *   `label=كلمة المرور` الحقل اللي عنوانه كده
 *   `hint=أدخل رقم`     الحقل اللي الـplaceholder بتاعه بيبدأ بكده
 *   `#id` · `.cls` · `[attr]` …  محدِّد CSS
 */
export type Target = string

export type Action =
  | { kind: 'open'; path: string }
  | { kind: 'say'; text: string; sub?: string; dur?: number; voice?: string }
  | { kind: 'point'; target: Target }
  | { kind: 'click'; target: Target; press: boolean; hidden?: boolean; shot?: false; until?: Target }
  | { kind: 'type'; target: Target; text: string; mask: boolean }
  | { kind: 'scroll'; target?: Target; by?: number }
  | { kind: 'zoom'; target?: Target; scale?: number }
  | { kind: 'spot'; target?: Target }
  | { kind: 'wait'; dur: number }
  | { kind: 'snap'; delay?: number }
  | { kind: 'par'; actions: Action[] }
  /** ورا بعض جوّه `par` — جملتين والكتابة شغّالة جنبهم */
  | { kind: 'seq'; actions: Action[] }
  /** مشهد شرح متحرّك فوق الكادر — جوّاه جمل (`say`) و`wait` بس */
  | { kind: 'scene'; spec: SceneSpec; actions: Action[] }
  | { kind: 'after'; delay: number; action: Action }

export interface Lesson {
  id: string
  title: string
  /** سطر تحت العنوان في كرت المقدمة */
  kicker?: string
  device?: DeviceKey
  fps?: number
  /** الدرس محتاج تسجيل دخول؟ الافتراضي آه. صفحة الدخول نفسها `false` */
  auth?: boolean
  /** عناصر تتشال من اللقطة (شات، بانرات…) */
  hide?: string[]
  /** عناصر تتغبّش — بيانات حقيقية مش عايزها في الفيديو */
  blur?: string[]
  /**
   * كروت بتختفي من اللقطات لو فيها النص ده — لبيانات تجريبية في المتجر
   * مالهاش selector ثابت (زي عرض اسمه «… — يُحذف»). الكارت كله بيختفي:
   * أقرب أب ليه إطار مدوّر.
   */
  conceal?: string[]
  /**
   * بيانات شخصية بتتغبّش أينما ظهرت — نص فيه القيمة دي، أو حقل قيمته
   * فيها (إيميل، رقم موبايل). بالقيمة مش بالـselector عشان تمسك في كل
   * الصفحات: الهيدر والقوايم والفورمز.
   */
  blurText?: string[]
  /** CSS زيادة بيتحقن في الصفحة قبل كل لقطة */
  css?: string
  bookends?: boolean
  /**
   * المصطلحات الإنجليزي تتنطق بالإنجليزي (Retargeting، Meta Pixel…) بدل ما
   * تتكتب بحروف عربي. كتابتها عربي («ريتارجتنج») كانت بتتنطق مكسّرة.
   */
  latinVoice?: boolean
  actions: Action[]
  /**
   * تنضيف بعد اللقط — مش جزء من الفيديو.
   *
   * الدرس اللي بيحفظ حاجة بجد (منتج، طلب) بيسيبها في المتجر، وكل لقطة
   * جديدة كانت هتزوّد واحدة. الأفعال دي بتتنفّذ بعد آخر لقطة — وحتى لو
   * اللقط وقع في النص — **بس** لو الصفحة الحالية فيها عنوان `heading`
   * بالظبط، عشان مايتمسحش أي حاجة غير اللي الدرس عمله.
   */
  cleanup?: { heading: string; actions: Action[] }
}

/* ── اللقط ──────────────────────────────────────────────────────────────── */

/** لقطة اتاخدت بعد تغيير، و`at` موضعها جوّه الفعل (للكتابة: كام حرف) */
export interface Shot {
  file: string
  at: number
}

/** اللي اتسجّل لفعل واحد وقت اللقط */
export interface LeafCapture {
  rect?: Rect
  shots?: Shot[]
}

export interface Capture {
  lesson: string
  device: DeviceKey
  /** بصمة الأفعال اللي بتلمس الصفحة — لو الدرس اتغيّر بعد اللقط بتختلف */
  signature: string
  capturedAt: string
  base: string
  w: number
  h: number
  dsf: number
  leaves: Record<number, LeafCapture>
}

/* ── التايم لاين والفريم ────────────────────────────────────────────────── */

export interface Beat {
  n: number
  t0: number
  t1: number
  label: string
}

export interface Timeline {
  id: string
  title: string
  kicker?: string
  w: number
  h: number
  fps: number
  duration: number
  /** بداية ونهاية المحتوى بين المقدمة والخاتمة */
  start: number
  end: number
  bookends: boolean
  /** موبايل — الماوس بيبقى صباع: دايرة لمس بدل السهم */
  touch: boolean
  /** تبديل اللقطة: `fade` ذوبان، `scroll` ذوبان مع انزلاق */
  swaps: { t: number; file: string; dur: number; mode: 'cut' | 'fade' | 'scroll' }[]
  cams: { t0: number; t1: number; f: Pt; s: number }[]
  moves: { t0: number; t1: number; to: Pt }[]
  presses: { t: number; at: Pt }[]
  spots: { t: number; rect: Rect | null }[]
  captions: { t0: number; t1: number; text: string; sub?: string; top?: boolean }[]
  /** مشاهد الشرح — `marks` لحظة ظهور كل عنصر */
  scenes: { t0: number; t1: number; spec: SceneSpec; marks: number[] }[]
  /** مؤثرات صوتية — بتتمزج بعد التصدير (`scripts/sfx.ts`) */
  sfx: { t: number; kind: SfxKind }[]
  /** مقاطع الصوت: `t0` في الفيديو، و`from`/`to` جوّه ملف الأداء الكامل */
  speech: { t0: number; from: number; to: number; text: string }[]
  /** ملف الأداء الكامل — `null` لو الدرس صامت */
  audio: string | null
  /** سطور منطوقة مالهاش صوت في البيان — محتاجة `pnpm voice` */
  unvoiced: number
  beats: Beat[]
  /** حالة اللقط — للتنبيه في صفحة المراجعة */
  capture: 'none' | 'stale' | 'ok'
  missing: string[]
}

export interface FrameState {
  plate: { file: string | null; prev: string | null; p: number; mode: 'cut' | 'fade' | 'scroll' }
  cam: { f: Pt; s: number }
  cursor: { x: number; y: number; scale: number; opacity: number }
  ripples: { x: number; y: number; p: number }[]
  spot: (Rect & { p: number }) | null
  caption: {
    text: string
    sub?: string
    p: number
    top: boolean
    /** من أول الكابشن — للكلام اللي بيظهر كلمة كلمة */
    local: number
    /** مدّته — الكاريوكي بيوزّع الكلمات عليها */
    dur: number
    /** ترتيبه بين كابشنز الدرس — لرقم الخطوة */
    index: number
    count: number
  } | null
  bookend: { kind: 'intro' | 'outro'; local: number; fade: number } | null
  /** مشهد الشرح دلوقتي — `reveal` ظهور كل عنصر من ٠ لـ١ */
  scene: {
    spec: SceneSpec
    local: number
    fade: number
    reveal: number[]
    /** ثواني من لحظة كل عنصر (سالب = لسه) — لحركة بتكمّل بعد ما العنصر يظهر */
    since: number[]
  } | null
  progress: number
}

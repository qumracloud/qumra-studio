import { after, click, open, par, say, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'

/**
 * الدخول للوحة التحكم.
 *
 * مش محتاج حساب — صفحة الدخول مفتوحة لأي حد، فده الدرس اللي بيجرّب
 * المسار كله (لقط ← تركيب ← تصدير) من غير `pnpm login`.
 *
 * الرقم وكلمة المرور أمثلة، وزرار الدخول `press: false`: الماوس بيضغطه
 * في الفيديو بس، ومافيش طلب دخول حقيقي بيتبعت ببيانات وهمية.
 */
export const login: Lesson = {
  id: 'login',
  title: 'إزاي تدخل على لوحة تحكم قمرة',
  kicker: 'برقم موبايلك وكلمة المرور — في أقل من دقيقة',
  device: 'laptop',
  auth: false,
  actions: [
    open('/'),
    say('دي صفحة الدخول لقُمرة', {
      sub: 'بتوصلها من app.qumra.cloud على أي جهاز',
      voice: 'دي صفحة الدخول بتاعة قُمرة، وبتفتحها من أي موبايل أو كمبيوتر',
    }),

    /* ── الرقم ─────────────────────────────────────────────────────── */
    spot('hint=أدخل رقم'),
    par(
      say('اكتب رقم موبايلك اللي سجّلت بيه'),
      after(0.4, zoom('hint=أدخل رقم', 1.7)),
      after(1, type('hint=أدخل رقم', '1001234567')),
    ),
    spot('[role=combobox]'),
    par(
      say('ولو رقمك من بلد تانية، غيّر كود الدولة من هنا'),
      after(0.5, zoom('[role=combobox]', 1.9)),
    ),

    /* ── كلمة المرور ───────────────────────────────────────────────── */
    spot('input[type=password]'),
    par(
      say('بعدها كلمة المرور', { voice: 'وبعدين اكتب الباسورد بتاعك' }),
      after(0.3, zoom('input[type=password]', 1.7)),
      after(0.9, type('input[type=password]', 'qumra2026', { mask: true })),
    ),
    spot('text=تذكرني'),
    par(
      say('علّم على «تذكرني» لو ده جهازك', { sub: 'عشان ماتكتبش بياناتك كل مرة' }),
      after(0.6, click('text=تذكرني')),
    ),

    /* ── الدخول ────────────────────────────────────────────────────── */
    spot('button[type=submit]'),
    par(
      say('واضغط «تسجيل الدخول» — وكده انت جوّه لوحة التحكم', {
        voice: 'واضغط «تسجيل الدخول»، وكده انت بقيت جوّه لوحة التحكم',
      }),
      after(0.3, zoom('button[type=submit]', 1.5)),
      after(1.4, click('button[type=submit]', { press: false })),
    ),
    unspot(),

    /* ── حساب جديد ─────────────────────────────────────────────────── */
    wide(),
    spot('text=تسجيل جديد'),
    par(
      say('لسه ماعندكش حساب؟', { sub: 'اضغط «تسجيل جديد» وابدأ متجرك ببلاش' }),
      after(0.8, zoom('text=تسجيل جديد', 1.8)),
    ),
    unspot(),
    wide(),
  ],
}

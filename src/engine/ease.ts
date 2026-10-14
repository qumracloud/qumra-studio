/**
 * دوال التسهيل.
 *
 * كلها `(p: number) => number` من ٠ لـ١ — دوال خالصة، مافيهاش وقت ولا
 * حالة. ده اللي بيخلّي الفريم عند الثانية ١٢٫٤ واحد سواء بتتفرّج أو
 * بتصدّر: نفس المدخل، نفس المخرج، مهما كان اللي حصل قبله.
 */
export type Ease = (p: number) => number

export const linear: Ease = (p) => p

export const easeInCubic: Ease = (p) => p * p * p
export const easeOutCubic: Ease = (p) => 1 - (1 - p) ** 3

/** الحركة الطبيعية الافتراضية — بتبدأ بالراحة وتنتهي بالراحة */
export const easeInOutCubic: Ease = (p) =>
  p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2

export const easeOutQuint: Ease = (p) => 1 - (1 - p) ** 5

/**
 * الرجوع الزائد — للاستقرار بعد الضغطة.
 * `s` كل ما زادت كل ما الرجوع بان أكتر. ١٫٧٠١٥٨ هي القيمة الكلاسيكية.
 */
export const outBack = (s = 1.70158): Ease => (p) =>
  1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2

/**
 * الاستمرارية — مبدأ الأنيميشن التاني.
 *
 * الكاميرا الحقيقية مابتقفش على هدفها فجأة: بتعدّيه شوية وترجع، زي
 * أي جسم ليه كتلة. الدالة دي بتاخد `easeInOutCubic` وتزوّد عليها نتوء
 * صغير بيبدأ عند ٥٥٪ من الحركة ويرجع صفر بالظبط عند نهايتها — يعني
 * الوصول للهدف مضمون، والزيادة في النص بس.
 *
 * `over` نسبة التعدّي من المسافة كلها (٠٫٠٦ = ٦٪).
 */
export const followThrough = (over = 0.06): Ease => (p) => {
  const bump = Math.sin(Math.PI * Math.min(Math.max((p - 0.55) / 0.45, 0), 1))
  return easeInOutCubic(p) + over * bump
}

/**
 * الترقّب — مبدأ الأنيميشن الأول.
 *
 * قبل ما العنصر يروح ناحية هدفه بيسحب نفسه ناحية العكس شوية. النتوء
 * السالب هنا بيحصل في أول ٣٥٪ وبيرجع صفر، وبعدها الحركة عادية.
 */
export const anticipate = (pull = 0.08): Ease => (p) => {
  const dip = Math.sin(Math.PI * Math.min(Math.max(p / 0.35, 0), 1))
  return easeInOutCubic(p) - pull * dip * (1 - p)
}

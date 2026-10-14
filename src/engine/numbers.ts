/* ============================================================================
   الأرقام ← → كلام مصري.

   الموديل بيقرا الرقم بالفصحى أو بالإنجليزي حسب مزاجه — «٧ أيام» ممكن
   تطلع «سبعة أيام» أو «seven». فأي رقم في النص المنطوق بيتكتب حروف
   بالمصري **قبل** ما يتبعت، والتوليد بيرفض أي سطر لسه فيه رقم.

   المعدود بياخد الصيغة القصيرة زي ما المصري بيتكلّم: «تلات أيام» مش
   «تلاتة أيام»، و«خمس دقايق» مش «خمسة دقايق».
   ========================================================================== */

const ONES = ['صفر', 'واحد', 'اتنين', 'تلاتة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'تمانية', 'تسعة', 'عشرة']
const TEENS = ['', 'حداشر', 'اتناشر', 'تلاتاشر', 'أربعتاشر', 'خمستاشر', 'ستاشر', 'سبعتاشر', 'تمنتاشر', 'تسعتاشر']
const TENS = ['', '', 'عشرين', 'تلاتين', 'أربعين', 'خمسين', 'ستين', 'سبعين', 'تمانين', 'تسعين']
const HUNDREDS = ['', 'مية', 'ميتين', 'تلتمية', 'ربعمية', 'خمسمية', 'ستمية', 'سبعمية', 'تمنمية', 'تسعمية']
/** الصيغة القصيرة قبل المعدود: تلات أيام، خمس دقايق، عشر تلاف */
const SHORT = ['', '', '', 'تلات', 'أربع', 'خمس', 'ست', 'سبع', 'تمن', 'تسع', 'عشر']

function below1000(n: number): string {
  if (n <= 10) return ONES[n]
  if (n < 20) return TEENS[n - 10]
  if (n < 100) {
    const t = Math.floor(n / 10)
    const o = n % 10
    return o ? `${ONES[o]} و${TENS[t]}` : TENS[t]
  }
  const h = Math.floor(n / 100)
  const rest = n % 100
  return rest ? `${HUNDREDS[h]} و${below1000(rest)}` : HUNDREDS[h]
}

export function numberToEgyptian(n: number): string {
  if (!Number.isFinite(n) || n < 0) return String(n)
  if (n < 1000) return below1000(n)
  if (n < 1_000_000) {
    const k = Math.floor(n / 1000)
    const rest = n % 1000
    const head =
      k === 1 ? 'ألف' : k === 2 ? 'ألفين' : k <= 10 ? `${SHORT[k]} تلاف` : `${below1000(k)} ألف`
    return rest ? `${head} و${below1000(rest)}` : head
  }
  const m = Math.floor(n / 1_000_000)
  const rest = n % 1_000_000
  const head = m === 1 ? 'مليون' : m === 2 ? 'مليونين' : m <= 10 ? `${SHORT[m]} ملايين` : `${below1000(m)} مليون`
  return rest ? `${head} و${numberToEgyptian(rest)}` : head
}

/** الأرقام الهندية والفارسية ← → لاتيني، عشان الحساب */
const toLatin = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))

/**
 * كل رقم في النص ← كلام مصري.
 *
 * · الفواصل (١٬٨٠٠ · 1,800) بتتشال قبل الحساب.
 * · من ٣ لـ١٠ قبل كلمة عربي بتاخد الصيغة القصيرة: «٧ أيام» ← «سبع أيام».
 */
export function spellNumbers(text: string): string {
  return toLatin(text).replace(/\d{1,3}(?:[,٬]\d{3})+|\d+/g, (raw, offset: number, all: string) => {
    const n = Number(raw.replace(/[,٬]/g, ''))
    const after = all.slice(offset + raw.length)
    if (n >= 3 && n <= 10 && /^\s+[ء-ي]/.test(after)) return SHORT[n]
    return numberToEgyptian(n)
  })
}

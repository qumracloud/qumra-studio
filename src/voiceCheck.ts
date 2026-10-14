/* ============================================================================
   فحص النطق — الأنواع والتوحيد، مشتركين بين `scripts/voice-check.ts`
   وصفحة الكورس.
   ========================================================================== */

export interface CheckIssue {
  /** wrong = كلمة من القاموس اتسمعت غلط · unsure = ثقة واطية · missing = كلمة ناقصة · differs = السطر مختلف كتير */
  kind: 'wrong' | 'unsure' | 'missing' | 'differs'
  word: string
  heard?: string
  p?: number
  /** النطق الغلط ده متوقّع في القاموس */
  known?: boolean
}

export interface CheckLine {
  /** المنطوق — نفس المفتاح في بيان الصوت */
  text: string
  /** وقته في الفيديو */
  t: number | null
  start: number
  end: number
  heard: string
  wer: number
  issues: CheckIssue[]
}

export interface VoiceCheck {
  /** بصمة الصوت اللي اتفحص — لو الصوت اتولّد تاني، الفحص بيتعاد */
  stamp: string
  model: string
  at: string
  lines: CheckLine[]
}

/** قرار المراجعة لكل سطر — `content/voice-review.json`: درس ← نص ← قرار */
export type ReviewDecision = 'ok' | 'regen' | 'rephrase'
export type VoiceReview = Record<string, Record<string, ReviewDecision>>

/** شيل التشكيل والتطويل والترقيم، ووحّد الحروف اللي بتتكتب بأكتر من شكل */
export function normalize(s: string) {
  return s
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    /* علامات جوّه الكلمة (و«التسويق») بتتشال من غير مسافة — وإلا الكلمة بتتقسم لاتنين */
    .replace(/[«»"'“”‘’()[\]]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export const ISSUE_LABEL: Record<CheckIssue['kind'], string> = {
  wrong: 'نطق غلط',
  unsure: 'مش واضحة',
  missing: 'كلمة ناقصة',
  differs: 'مختلف عن السكريبت',
}

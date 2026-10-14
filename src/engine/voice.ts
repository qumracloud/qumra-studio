import { spellNumbers } from './numbers.ts'
import { annotate, leavesOf } from './tree.ts'
import type { Action, Lesson } from './types.ts'
import DICT from '../../content/pronounce.json' with { type: 'json' }

/* ============================================================================
   التعليق الصوتي — نفس تصميم الاستوديو الأصلي.

   · التوليد مرحلة منفصلة (`pnpm voice <id>`) بتكتب بيان على القرص، والمُجمِّع
     بيقرا رقم من ملف. فالتايم لاين يفضل دالة خالصة ووقت الرسم مافيش شبكة.
   · الدرس كله بيتولّد في **نداء واحد** ومعاه توقيت كل حرف، وبعدين بيتقسّم
     لسطور. أداء واحد متصل — الصوت مايزوغش بين جملة والتانية.
   · مدّة `say()` بقت **مقاسة من الصوت** مش محسوبة من طول النص.
   ========================================================================== */

export interface VoiceManifest {
  voiceId: string
  modelId: string
  stamp: string
  /** ملف الأداء الكامل جوّه `public/voice/<id>/` */
  whole: string
  /** النص المنطوق ← حدوده جوّه الملف الكامل */
  lines: Record<string, { start: number; end: number }>
  /**
   * نسخة ضبط الحدود على الصوت الحقيقي (`snapLines`). ١ = على السكتات،
   * ٢ = ولو مافيش سكتة، على أهدى نقطة. بيان أقدم بيتظبط من غير توليد
   */
  snapped?: boolean | number
  /** حدود المحاذاة الخام قبل الضبط — الضبط بيتعاد منها مش من نتيجته */
  raw?: Record<string, { start: number; end: number }>
}

/**
 * النص اللي بيتقال لكابشن.
 *
 * الكابشن والسطر اللي تحته جملتين — العنوان بيتقال والشرح بيكمّله.
 * `voice` بيكسر ده لو المنطوق لازم يختلف عن المكتوب (رقم، اختصار،
 * تشكيل عشان النطق).
 */
export function spokenOf(a: Extract<Action, { kind: 'say' }>) {
  if (a.voice) return pronounce(spellNumbers(a.voice))
  if (!a.sub) return pronounce(spellNumbers(a.text))
  const end = /[.!؟?،]$/.test(a.text) ? '' : '.'
  return pronounce(spellNumbers(`${a.text}${end} ${a.sub}`))
}

/**
 * قاموس النطق — `content/pronounce.json`، مكان واحد لكل كلمة حسّاسة.
 *
 * `match` بيلاقي الكلمة في السكريبت و`speak` بيتبعت للصوت بدلها (تشكيل
 * كامل — الكتابة على الشاشة بتفضل زي ما هي). و`wrong` النطق الغلط
 * المتوقّع، بيستخدمه فحص النطق بعد التوليد (`scripts/voice-check.ts`).
 * مثال: «قُمرة» اسم علامة — قاف حقيقية مش همزة زي «أمرة» بالمصري.
 */
export interface PronounceEntry {
  word: string
  match: string
  speak: string
  wrong: string[]
  note?: string
}
export const PRONOUNCE_DICT: PronounceEntry[] = DICT
const PRONOUNCE: [RegExp, string][] = PRONOUNCE_DICT.map((d) => [new RegExp(d.match, 'g'), d.speak])

const pronounce = (text: string) => PRONOUNCE.reduce((t, [re, to]) => t.replace(re, to), text)

/** كل السطور بترتيب الدرس — ده نفسه ترتيب الأداء */
export function spokenLines(lesson: Lesson): string[] {
  const out: string[] = []
  for (const node of annotate(lesson.actions)) {
    for (const l of leavesOf(node)) if (l.a.kind === 'say') out.push(spokenOf(l.a))
  }
  return [...new Set(out)]
}

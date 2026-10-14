/* ============================================================================
   المقارنة بين السكريبت واللي اتسمع — `scripts/voice-check.ts`.
   دالة خالصة: من غير Whisper ولا ملفات، فبتتجرّب لوحدها.
   ========================================================================== */
import { spellNumbers } from '../../src/engine/numbers.ts'
import { PRONOUNCE_DICT } from '../../src/engine/voice.ts'
import { normalize, type CheckIssue, type CheckLine } from '../../src/voiceCheck.ts'

export interface HeardWord {
  w: string
  start: number
  end: number
  p: number
}

/** ثقة أقل من كده في كلمة من القاموس = مش متأكد إنها اتقالت صح */
const LOW_P = 0.6
/** نسبة الكلمات المختلفة في السطر اللي فوقها بيتعلّم */
const MAX_WER = 0.34

const tokens = (s: string) => normalize(spellNumbers(s)).split(' ').filter(Boolean)

/** تشابه حروف ٠–١ — «دلوقتي»/«دلوقت» نفس الكلمة، مش غلطة */
function similar(a: string, b: string) {
  if (a === b) return 1
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return 1 - d[a.length][b.length] / Math.max(a.length, b.length)
}

/** محاذاة كلمة بكلمة — لكل كلمة في السكريبت، الكلمة اللي اتسمعت قصادها (أو لا شيء) */
function align(exp: string[], got: string[]): { pairs: (number | null)[] } {
  const n = exp.length
  const m = got.length
  const cost = (i: number, j: number) => (similar(exp[i], got[j]) >= 0.75 ? 0 : 1)
  const d: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost(i - 1, j - 1))
  const pairs: (number | null)[] = Array(n).fill(null)
  let i = n
  let j = m
  while (i > 0 && j > 0) {
    if (d[i][j] === d[i - 1][j - 1] + cost(i - 1, j - 1)) pairs[--i] = --j
    else if (d[i][j] === d[i - 1][j] + 1) i--
    else j--
  }
  return { pairs }
}

const DICT = PRONOUNCE_DICT.map((e) => ({ ...e, norm: normalize(e.word), wrongs: e.wrong.map(normalize) }))


/**
 * كل سطر في الدرس ومشاكله. المحاذاة على الدرس كله مرة واحدة — مش سطر
 * سطر: توقيت Whisper على حدود الجمل بيزوغ كلمة، فالكلمة الأولى في سطر
 * كانت بتتحسب «ناقصة» وهي متقالة في آخر السطر اللي قبله.
 */
export function compareLines(entries: [string, { start: number; end: number }][], heard: HeardWord[]): Omit<CheckLine, 't'>[] {
  /* الإنجليزي في الريلز بيتقال بالإنجليزي، وWhisper بالعربي مابيكتبوش —
     بيتشال من المقارنة بدل ما يتعلّم «ناقص» كل مرة */
  const exp: { tok: string; line: number }[] = entries.flatMap(([text], i) =>
    tokens(text)
      .filter((tok) => !/[a-z]/.test(tok))
      .map((tok) => ({ tok, line: i })),
  )
  /* «24» = كلمتين بعد التهجئة («اربعه وعشرين») — كل واحدة لوحدها، ومرجعها نفس الكلمة المسموعة */
  const got: { tok: string; at: number }[] = heard.flatMap((w, at) => tokens(w.w).map((tok) => ({ tok, at })))
  const { pairs } = align(
    exp.map((x) => x.tok),
    got.map((x) => x.tok),
  )

  return entries.map(([text, span], i) => {
    const mine = exp.map((x, k) => ({ ...x, k })).filter((x) => x.line === i)
    const issues: CheckIssue[] = []
    let errors = 0
    for (const { tok, k } of mine) {
      const at = pairs[k]
      const w = at == null ? null : heard[got[at].at]
      const g = at == null ? null : got[at].tok
      /* اختلاف تهجئة بسيط («وأهو»/«وهو»، «الكتالوج»/«الكاتالوج») مش غلطة */
      if (g == null) errors++
      const d = DICT.find((x) => x.norm === tok)
      if (d) {
        if (g == null) issues.push({ kind: 'missing', word: d.word })
        else if (g !== d.norm) issues.push({ kind: 'wrong', word: d.word, heard: w!.w, p: w!.p, known: d.wrongs.includes(g) })
        else if (w!.p < LOW_P) issues.push({ kind: 'unsure', word: d.word, heard: w!.w, p: w!.p })
      } else if (g == null && tok.length >= 4) issues.push({ kind: 'missing', word: tok })
    }
    const wer = mine.length ? errors / mine.length : 0
    if (wer > MAX_WER && !issues.some((x) => x.kind === 'wrong' || x.kind === 'unsure')) issues.push({ kind: 'differs', word: '' })
    /* اللي اتسمع للسطر = من أول كلمة اتطابقت لآخر كلمة */
    const idx = mine.map((x) => pairs[x.k]).filter((x): x is number => x != null).map((j) => got[j].at)
    const said = idx.length ? heard.slice(Math.min(...idx), Math.max(...idx) + 1).map((w) => w.w).join(' ') : ''
    return { text, start: span.start, end: span.end, heard: said, wer: Number(wer.toFixed(2)), issues }
  })
}

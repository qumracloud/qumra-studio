/* ============================================================================
   حالة كل درس من الملفات على القرص — مصدر واحد لأدوات MCP
   (`mcp/server.ts`) ولوحة التحكم (`node scripts/status.ts --json`).

   كل مرحلة: موجودة؟ وأحدث من اللي قبلها؟ — اللقط ← الصوت ← فحص النطق ←
   التصدير. «قديم» يعني فيه حاجة اتغيّرت بعده ومحتاج يتعاد.
   ========================================================================== */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EPISODES } from '../../src/course.ts'
import { signature } from '../../src/engine/tree.ts'
import { spokenLines, type VoiceManifest } from '../../src/engine/voice.ts'
import { LESSONS } from '../../src/lessons/index.ts'
import type { VoiceCheck, VoiceReview } from '../../src/voiceCheck.ts'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

const mtime = (p: string) => (existsSync(p) ? statSync(p).mtimeMs : 0)
const read = <T>(p: string): T | null => (existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as T) : null)

export type Stage = 'none' | 'stale' | 'ok'

export interface LessonStatus {
  id: string
  title: string
  kind: 'course' | 'reel' | 'video'
  /** رقم الحلقة لو من الكورس */
  episode?: string
  device: string
  capture: Stage
  /** الصوت: stale = النص اتغيّر بعد التوليد (التوليد هيصرف رصيد) */
  voice: Stage
  /** فحص النطق: stale = الصوت اتولّد تاني بعد الفحص */
  check: Stage
  /** سطور متعلّمة في فحص النطق لسه ماتقالش عليها «تمام» */
  flagged: number
  render: Stage
  /** حجم الفيديو بالميجا لو متصدّر */
  sizeMb?: number
  renderedAt?: string
  /** ملاحظة صاحب المشروع على الحلقة لو فيه */
  note?: string
  lines: number
}

export function lessonStatus(id: string): LessonStatus | null {
  const l = LESSONS.find((x) => x.id === id)
  if (!l) return null
  const ep = EPISODES.find((e) => e.lesson === id)
  const src = mtime(resolve(ROOT, 'src/lessons', `${id}.ts`))
  const shotsP = resolve(ROOT, 'public/shots', id, 'manifest.json')
  const voiceP = resolve(ROOT, 'public/voice', id, 'manifest.json')
  const checkP = resolve(ROOT, 'public/voice', id, 'check.json')
  const outP = resolve(ROOT, 'out', `${id}.mp4`)

  const lines = spokenLines(l)
  const voice = read<VoiceManifest>(voiceP)
  const voiceStage: Stage = !lines.length ? 'ok' : !voice ? 'none' : JSON.stringify(Object.keys(voice.lines)) === JSON.stringify(lines) ? 'ok' : 'stale'

  const check = read<VoiceCheck>(checkP)
  const review = read<VoiceReview>(resolve(ROOT, 'content/voice-review.json'))?.[id] ?? {}
  const checkStage: Stage = !voice ? 'none' : !check ? 'none' : check.stamp === voice.stamp ? 'ok' : 'stale'
  const flagged = check && checkStage === 'ok' ? check.lines.filter((x) => x.issues.length && review[x.text] !== 'ok').length : 0

  /* الريلز مالهاش لقطات — أنيميشن بس */
  const needsShots = !l.actions.every((a) => a.kind === 'scene' || a.kind === 'wait' || a.kind === 'say')
  /* البصمة بتتحسب من خطوات اللقط بس — تعديل كلام أو مشهد مابيقدّمش اللقطات */
  const shots = mtime(shotsP)
  const cap = read<{ signature: string }>(shotsP)
  const captureStage: Stage = !needsShots ? 'ok' : !cap ? 'none' : cap.signature === signature(l.actions, l.device ?? 'laptop') ? 'ok' : 'stale'

  const out = mtime(outP)
  const renderStage: Stage = !out ? 'none' : out > Math.max(src, shots, mtime(voiceP)) ? 'ok' : 'stale'

  const notes = read<Record<string, { text: string }>>(resolve(ROOT, 'notes/course-notes.json')) ?? {}
  return {
    id,
    title: l.title,
    kind: ep ? 'course' : id.includes('reel') ? 'reel' : 'video',
    episode: ep?.code,
    device: l.device ?? 'laptop',
    capture: captureStage,
    voice: voiceStage,
    check: checkStage,
    flagged,
    render: renderStage,
    sizeMb: out ? Number((statSync(outP).size / 1048576).toFixed(1)) : undefined,
    renderedAt: out ? new Date(out).toISOString() : undefined,
    note: ep ? notes[ep.code]?.text : undefined,
    lines: lines.length,
  }
}

/** كل الدروس — الكورس بالترتيب الأول، وبعدين الباقي */
export function allStatus(): LessonStatus[] {
  const course = EPISODES.flatMap((e) => (e.lesson ? [e.lesson] : []))
  const rest = LESSONS.map((l) => l.id).filter((id) => !course.includes(id))
  return [...course, ...rest].map((id) => lessonStatus(id)!).filter(Boolean)
}

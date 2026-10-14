import 'server-only'
import { execFile, spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { STUDIO_ROOT } from './config'

/* ============================================================================
   الجسر للاستوديو — اللوحة مابتعيدش كتابة أي منطق: الحالة من
   `scripts/status.ts`، والشغل الطويل بيشغّل سكريبتات `scripts/` نفسها.
   ========================================================================== */

const run = promisify(execFile)

export type Stage = 'none' | 'stale' | 'ok'
export interface LessonStatus {
  id: string
  title: string
  kind: 'course' | 'reel' | 'video'
  episode?: string
  device: string
  capture: Stage
  voice: Stage
  check: Stage
  flagged: number
  render: Stage
  sizeMb?: number
  renderedAt?: string
  note?: string
  lines: number
}

let cache: { at: number; data: LessonStatus[] } | null = null

/** حالة كل الدروس — متخزّنة ٣ ثواني عشان الصفحات اللي بتتحدّث ماتشغّلش node كل مرة */
export async function studioStatus(fresh = false): Promise<LessonStatus[]> {
  if (!fresh && cache && Date.now() - cache.at < 3000) return cache.data
  const { stdout } = await run(process.execPath, [resolve(STUDIO_ROOT, 'scripts/status.ts'), '--json'], {
    cwd: STUDIO_ROOT,
    maxBuffer: 8 * 1024 * 1024,
  })
  cache = { at: Date.now(), data: JSON.parse(stdout) as LessonStatus[] }
  return cache.data
}

export interface FlaggedLine {
  t: number | null
  text: string
  heard: string
  issues: { kind: string; word: string; heard?: string }[]
}

export function flaggedLines(id: string): FlaggedLine[] {
  const p = resolve(STUDIO_ROOT, 'public/voice', id, 'check.json')
  if (!/^[\w-]+$/.test(id) || !existsSync(p)) return []
  const c = JSON.parse(readFileSync(p, 'utf8')) as { lines: FlaggedLine[] }
  const review = existsSync(resolve(STUDIO_ROOT, 'content/voice-review.json'))
    ? ((JSON.parse(readFileSync(resolve(STUDIO_ROOT, 'content/voice-review.json'), 'utf8')) as Record<string, Record<string, string>>)[id] ?? {})
    : {}
  return c.lines.filter((l) => l.issues.length && review[l.text] !== 'ok')
}

/* ── الملفات: الفيديوهات والصور المصغّرة ───────────────────────────────── */

/** مسار ملف وسائط آمن (مافيش ../) — فيديو `out/<id>.mp4` أو صورة `public/thumbs/<code>.jpg` */
export function mediaPath(kind: 'video' | 'preview' | 'thumb', name: string): string | null {
  if (!/^[\w.-]+$/.test(name) || name.includes('..')) return null
  const p =
    kind === 'video'
      ? resolve(STUDIO_ROOT, 'out', `${name}.mp4`)
      : kind === 'preview'
        ? resolve(STUDIO_ROOT, 'out/preview', `${name}.mp4`)
        : resolve(STUDIO_ROOT, 'public/thumbs', `${name}.jpg`)
  return existsSync(p) ? p : null
}

/* ── الشغلانات ─────────────────────────────────────────────────────────── */

export type JobKind = 'render' | 'preview' | 'voice-check' | 'voice' | 'capture' | 'thumbs' | 'youtube' | 'batch'

export interface Job {
  id: string
  kind: JobKind
  target: string
  by: string
  state: 'running' | 'done' | 'failed'
  percent: number
  log: string
  started: number
  ended?: number
}

const STEPS: Record<JobKind, (t: string) => [string, string[]][]> = {
  render: (t) => [
    ['render.ts', [t]],
    ['sfx.ts', [t]],
  ],
  preview: (t) => [['render.ts', [t, '--fps', '2', '--out', `out/preview/${t}.mp4`]]],
  'voice-check': (t) => [['voice-check.ts', [t]]],
  voice: (t) => [['voice.ts', [t]]],
  capture: (t) => [['capture.ts', [t]]],
  thumbs: () => [['thumbs.ts', []]],
  youtube: () => [['youtube.ts', []]],
  batch: (t) => [['batch.ts', [t || 'course']]],
}

/* الشغلانات بتعيش في الذاكرة طول ما السيرفر شغّال — وglobalThis عشان إعادة التحميل وقت التطوير ماتمسحهاش */
const g = globalThis as unknown as { __qsJobs?: Map<string, Job> }
const jobs = (g.__qsJobs ??= new Map())

export const listJobs = () => [...jobs.values()].sort((a, b) => b.started - a.started).slice(0, 30)

export function startJob(kind: JobKind, target: string, by: string): Job {
  if (target && !/^[\w.-]+$/.test(target)) throw new Error('اسم مش صحيح')
  const busy = [...jobs.values()].find((j) => j.state === 'running' && j.kind === kind && j.target === target)
  if (busy) return busy
  const job: Job = { id: `${Date.now().toString(36)}-${kind}`, kind, target, by, state: 'running', percent: 0, log: '', started: Date.now() }
  jobs.set(job.id, job)
  ;(async () => {
    for (const [script, args] of STEPS[kind](target)) {
      const code = await new Promise<number>((ok) => {
        const child = spawn(process.execPath, [resolve(STUDIO_ROOT, 'scripts', script), ...args], { cwd: STUDIO_ROOT })
        const keep = (d: Buffer) => {
          const s = String(d)
          job.log = (job.log + s).slice(-6000)
          const m = [...s.matchAll(/(\d+)٪/g)].at(-1)
          if (m) job.percent = Number(m[1])
        }
        child.stdout.on('data', keep)
        child.stderr.on('data', keep)
        child.on('close', (c) => ok(c ?? 1))
        child.on('error', () => ok(1))
      })
      if (code !== 0) {
        job.state = 'failed'
        job.ended = Date.now()
        cache = null
        return
      }
    }
    job.state = 'done'
    job.percent = 100
    job.ended = Date.now()
    cache = null
  })()
  return job
}

/** آخر سطور اللوج — التقدّم بيتكتب على سطر واحد بيتعاد (\r) */
export const logTail = (log: string, n = 8) =>
  log
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim())
    .slice(-n)
    .join('\n')

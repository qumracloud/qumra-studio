#!/usr/bin/env node
/**
 * فحص النطق — بعد توليد الصوت.
 *
 *   pnpm voice:check course-1-4      ← درس
 *   pnpm voice:check all             ← كل الدروس اللي ليها صوت
 *   pnpm voice:check all --force     ← حتى اللي اتفحص قبل كده (المقارنة بس —
 *                                      التفريغ متخزّن في `heard.json` لنفس الصوت)
 *
 * Whisper على الجهاز (`scripts/whisper.py`) بيفرّغ الأداء الكامل من غير ما
 * يعرف السكريبت، وبعدين كل سطر بيتقارن بالمنطوق كلمة بكلمة. السطر
 * بيتعلّم لو:
 *   · كلمة من قاموس النطق (`content/pronounce.json`) اتسمعت غلط، أو ثقتها واطية
 *   · كلمة ناقصة أو مختلفة كتير عن السكريبت
 * الناتج `public/voice/<id>/check.json` — صفحة الكورس بتعرضه، والتصدير
 * بيحذّر لو فيه سطور معلّمة لسه ماتراجعتش (`content/voice-review.json`).
 *
 * أول مرة: `uv venv --python 3.12 .whisper && uv pip install --python
 * .whisper/bin/python faster-whisper nvidia-cublas-cu12 "nvidia-cudnn-cu12==9.*"`
 * (الموديل بيتنزّل لوحده أول تشغيل، حوالي ٣ جيجا).
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ffmpegStatic from 'ffmpeg-static'
import { compile } from '../src/engine/compile.ts'
import type { VoiceManifest } from '../src/engine/voice.ts'
import { LESSONS } from '../src/lessons/index.ts'
import { compareLines, type HeardWord } from './lib/compare.ts'
import type { CheckLine, VoiceCheck } from '../src/voiceCheck.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PY = resolve(ROOT, '.whisper/bin/python')
const MODEL = process.env.WHISPER_MODEL ?? 'large-v3'

const args = process.argv.slice(2)
const force = args.includes('--force')
const want = args.find((a) => !a.startsWith('--'))
if (!want) {
  console.error('اكتب اسم درس أو all')
  process.exit(1)
}
if (!existsSync(PY)) {
  console.error('✗ Whisper مش متسطّب — شوف أول الملف ده')
  process.exit(1)
}

const read = <T>(p: string): T | null => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null)

/* ── الدروس المطلوبة ───────────────────────────────────────────────── */
const lessons = LESSONS.filter((l) => (want === 'all' ? true : l.id === want)).filter((l) => {
  const m = read<VoiceManifest>(resolve(ROOT, 'public/voice', l.id, 'manifest.json'))
  if (!m) return want !== 'all' && (console.error(`✗ ${l.id}: مالوش صوت`), false)
  const old = read<VoiceCheck>(resolve(ROOT, 'public/voice', l.id, 'check.json'))
  if (!force && old?.stamp === m.stamp && old.model === MODEL) return want !== 'all' && (console.log(`✓ ${l.id}: اتفحص قبل كده`), false)
  return true
})
if (!lessons.length) process.exit(0)

/* ── التفريغ: نداء واحد للكل عشان الموديل يتحمّل مرة ─────────────────
   التفريغ بيتخزّن (`heard.json`) لنفس الصوت ونفس الموديل — تعديل
   المقارنة بعد كده مابيحتاجش Whisper تاني */
type Heard = { stamp: string; model: string; words: HeardWord[] }
const heardPath = (id: string) => resolve(ROOT, 'public/voice', id, 'heard.json')
const heardAll: Record<string, HeardWord[]> = {}
const jobs: { id: string; audio: string }[] = []
for (const l of lessons) {
  const m = read<VoiceManifest>(resolve(ROOT, 'public/voice', l.id, 'manifest.json'))!
  const h = read<Heard>(heardPath(l.id))
  if (h?.stamp === m.stamp && h.model === MODEL) heardAll[l.id] = h.words
  else jobs.push({ id: l.id, audio: resolve(ROOT, 'public/voice', l.id, m.whole) })
}
if (jobs.length) {
  const tmp = mkdtempSync(join(tmpdir(), 'qumra-whisper-'))
  writeFileSync(join(tmp, 'jobs.json'), JSON.stringify(jobs))
  const nvidia = resolve(ROOT, '.whisper/lib/python3.12/site-packages/nvidia')
  const libs = existsSync(nvidia) ? readdirSync(nvidia).map((d) => join(nvidia, d, 'lib')).filter(existsSync) : []
  console.log(`Whisper (${MODEL}) · ${jobs.length} درس…`)
  const r = spawnSync(PY, [resolve(ROOT, 'scripts/whisper.py'), join(tmp, 'jobs.json'), join(tmp, 'out.json')], {
    stdio: ['ignore', 'inherit', 'inherit'],
    env: {
      ...process.env,
      WHISPER_MODEL: MODEL,
      FFMPEG: (ffmpegStatic as unknown as string | null) ?? 'ffmpeg',
      LD_LIBRARY_PATH: [...libs, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':'),
    },
  })
  if (r.status !== 0) process.exit(r.status ?? 1)
  const out = JSON.parse(readFileSync(join(tmp, 'out.json'), 'utf8')) as Record<string, HeardWord[]>
  for (const j of jobs) {
    const m = read<VoiceManifest>(resolve(ROOT, 'public/voice', j.id, 'manifest.json'))!
    heardAll[j.id] = out[j.id] ?? []
    writeFileSync(heardPath(j.id), JSON.stringify({ stamp: m.stamp, model: MODEL, words: heardAll[j.id] } satisfies Heard))
  }
}

let flaggedTotal = 0
for (const l of lessons) {
  const m = read<VoiceManifest>(resolve(ROOT, 'public/voice', l.id, 'manifest.json'))!
  const tl = compile(l, read(resolve(ROOT, 'public/shots', l.id, 'manifest.json')), m)
  const heard = heardAll[l.id] ?? []
  const lines: CheckLine[] = compareLines(Object.entries(m.lines), heard).map((x) => ({
    ...x,
    t: tl.speech.find((s) => s.text === x.text)?.t0 ?? null,
  }))

  const check: VoiceCheck = { stamp: m.stamp, model: MODEL, at: new Date().toISOString(), lines }
  writeFileSync(resolve(ROOT, 'public/voice', l.id, 'check.json'), `${JSON.stringify(check, null, 2)}\n`)

  const flagged = lines.filter((x) => x.issues.length)
  flaggedTotal += flagged.length
  console.log(`${flagged.length ? '⚠︎' : '✓'} ${l.id}: ${lines.length} سطر · ${flagged.length} معلّم`)
  for (const f of flagged) {
    const at = f.t == null ? '' : `${Math.floor(f.t / 60)}:${String(Math.floor(f.t % 60)).padStart(2, '0')} `
    console.log(`    ${at}${f.issues.map((x) => x.kind + (x.word ? `:${x.word}` : '') + (x.heard ? `←«${x.heard}»` : '')).join(' ')}`)
    console.log(`      السكريبت: ${f.text}\n      اتسمع:    ${f.heard}`)
  }
}
console.log(flaggedTotal ? `\n${flaggedTotal} سطر محتاج مراجعة — في صفحة الكورس` : '\n✓ مفيش حاجة معلّمة')

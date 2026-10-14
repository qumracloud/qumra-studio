#!/usr/bin/env node
/**
 * خادم MCP للاستوديو — أدوات عمل الفيديو لأي وكيل (Claude Code، لوحة
 * التحكم، أو غيرهم). متسجّل في `.mcp.json`.
 *
 * الأدوات بتشغّل **نفس** السكريبتات اللي في `scripts/` — مش نسخة تانية
 * من المنطق. الشغل الطويل (لقط، صوت، تصدير) بيبدأ «شغلانة» وبيرجّع رقمها
 * على طول، و`job_wait` بيستنّاها لحد دقيقتين في المرة.
 *
 * `voice` بس اللي بيصرف رصيد — اللوحة بتطلب موافقة قبله.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import ffmpegStatic from 'ffmpeg-static'
import { z } from 'zod'
import { allStatus, lessonStatus, ROOT } from '../scripts/lib/status.ts'
import type { VoiceCheck } from '../src/voiceCheck.ts'

const ffmpeg = (ffmpegStatic as unknown as string | null) ?? 'ffmpeg'
const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] })
const json = (v: unknown) => text(JSON.stringify(v, null, 2))
const fail = (t: string) => ({ content: [{ type: 'text' as const, text: t }], isError: true })

/* ── الشغلانات ──────────────────────────────────────────────────────── */
interface Job {
  id: string
  label: string
  state: 'running' | 'done' | 'failed'
  percent: number
  log: string
  started: number
  ended?: number
  done: Promise<void>
}
const jobs = new Map<string, Job>()
let seq = 0

function startJob(label: string, steps: [string, string[]][]): Job {
  const id = `job-${++seq}`
  const job = { id, label, state: 'running', percent: 0, log: '', started: Date.now() } as Job
  job.done = (async () => {
    for (const [script, args] of steps) {
      const code = await new Promise<number>((ok) => {
        const child = spawn(process.execPath, [resolve(ROOT, 'scripts', script), ...args], { cwd: ROOT })
        const keep = (d: Buffer) => {
          const s = String(d)
          job.log = (job.log + s).slice(-4000)
          const m = [...s.matchAll(/(\d+)٪/g)].at(-1)
          if (m) job.percent = Number(m[1])
        }
        child.stdout.on('data', keep)
        child.stderr.on('data', keep)
        child.on('close', (c) => ok(c ?? 1))
      })
      if (code !== 0) {
        job.state = 'failed'
        job.ended = Date.now()
        return
      }
    }
    job.state = 'done'
    job.percent = 100
    job.ended = Date.now()
  })()
  jobs.set(id, job)
  return job
}

const jobView = (j: Job) => ({
  job: j.id,
  label: j.label,
  state: j.state,
  percent: j.percent,
  seconds: Math.round(((j.ended ?? Date.now()) - j.started) / 1000),
  /* آخر السطور بس — تقدّم التصدير بيتكتب على سطر واحد بيتعاد */
  log: j.log.replace(/\r/g, '\n').split('\n').filter((l) => l.trim()).slice(-12).join('\n'),
})

const known = (id: string) => (lessonStatus(id) ? null : fail(`مافيش درس «${id}» — شوف list_lessons`))

/* ── الخادم ─────────────────────────────────────────────────────────── */
const server = new McpServer(
  { name: 'qumra-studio', version: '1.0.0' },
  {
    instructions:
      'أدوات استوديو قُمرة. اقرا CLAUDE.md في جذر المشروع الأول — فيه قواعد الصوت والنطق والهوك والأيقونات. ' +
      'الترتيب: اكتب/عدّل الدرس ← capture ← render بـfps 2 وframes للمراجعة ← voice (بيصرف رصيد، آخر خطوة) ← voice_check ← render نهائي.',
  },
)

server.registerTool(
  'list_lessons',
  {
    description:
      'كل الدروس وحالة كل مرحلة: capture/voice/check/render = ok أو stale (محتاج يتعاد) أو none. flagged = سطور نطق محتاجة مراجعة. note = ملاحظة صاحب المشروع على الحلقة.',
    inputSchema: { kind: z.enum(['all', 'course', 'reel', 'video']).optional() },
    annotations: { readOnlyHint: true },
  },
  async ({ kind }) => json(allStatus().filter((s) => !kind || kind === 'all' || s.kind === kind)),
)

server.registerTool(
  'lesson_status',
  {
    description: 'حالة درس واحد بالتفصيل، ومعاها السطور المتعلّمة في فحص النطق (السكريبت مقابل اللي اتسمع).',
    inputSchema: { id: z.string() },
    annotations: { readOnlyHint: true },
  },
  async ({ id }) => {
    const s = lessonStatus(id)
    if (!s) return known(id)!
    const p = resolve(ROOT, 'public/voice', id, 'check.json')
    const check = existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as VoiceCheck) : null
    const flagged = check?.lines.filter((l) => l.issues.length).map((l) => ({ t: l.t, text: l.text, heard: l.heard, issues: l.issues })) ?? []
    return json({ ...s, flaggedLines: flagged })
  },
)

server.registerTool(
  'capture',
  {
    description: 'يلقط الدرس على app.qumra.cloud الحقيقي (أو تطبيق أندرويد لو device=android). بيرجّع رقم شغلانة — استنّاها بـjob_wait.',
    inputSchema: { id: z.string() },
    annotations: { openWorldHint: true },
  },
  async ({ id }) => {
    const s = lessonStatus(id)
    if (!s) return known(id)!
    const j = startJob(`لقط ${id}`, [[s.device === 'android' ? 'capture-android.ts' : 'capture.ts', [id]]])
    return json(jobView(j))
  },
)

server.registerTool(
  'voice',
  {
    description:
      'يولّد الصوت بـElevenLabs — **بيصرف رصيد**. آخر خطوة بعد ما السكريبت يتقفل. لو المنطوق ماتغيّرش مابيصرفش حاجة. بعده شغّل voice_check.',
    inputSchema: { id: z.string() },
    annotations: { openWorldHint: true, destructiveHint: false },
  },
  async ({ id }) => {
    if (!lessonStatus(id)) return known(id)!
    return json(jobView(startJob(`صوت ${id}`, [['voice.ts', [id]]])))
  },
)

server.registerTool(
  'voice_check',
  {
    description: 'فحص النطق بـWhisper على الجهاز — بيقارن الصوت بالسكريبت ويعلّم السطور المشكوك فيها (خصوصاً «قُمرة»). حوالي ١٠ ثواني للفيديو.',
    inputSchema: { id: z.string(), force: z.boolean().optional() },
  },
  async ({ id, force }) => {
    if (!lessonStatus(id)) return known(id)!
    return json(jobView(startJob(`فحص نطق ${id}`, [['voice-check.ts', [id, ...(force ? ['--force'] : [])]]])))
  },
)

server.registerTool(
  'render',
  {
    description:
      'يصدّر الفيديو mp4 لـout/<id>.mp4 ويمزج المؤثرات لو فيه. fps=2 = معاينة سريعة في out/preview/<id>.mp4 (للمراجعة بـframes قبل النهائي).',
    inputSchema: { id: z.string(), fps: z.number().int().min(1).max(60).optional() },
  },
  async ({ id, fps }) => {
    if (!lessonStatus(id)) return known(id)!
    const steps: [string, string[]][] = fps
      ? [['render.ts', [id, '--fps', String(fps), '--out', `out/preview/${id}.mp4`]]]
      : [
          ['render.ts', [id]],
          ['sfx.ts', [id]],
        ]
    return json(jobView(startJob(`${fps ? 'معاينة' : 'تصدير'} ${id}`, steps)))
  },
)

server.registerTool(
  'job_wait',
  {
    description: 'يستنّى شغلانة لحد ما تخلص أو لحد seconds (الافتراضي ٩٠، أقصى ١٢٠) ويرجّع حالتها وآخر سطور اللوج.',
    inputSchema: { job: z.string(), seconds: z.number().int().min(0).max(120).optional() },
    annotations: { readOnlyHint: true },
  },
  async ({ job, seconds }) => {
    const j = jobs.get(job)
    if (!j) return fail(`مافيش شغلانة «${job}»`)
    await Promise.race([j.done, new Promise((ok) => setTimeout(ok, (seconds ?? 90) * 1000))])
    return json(jobView(j))
  },
)

server.registerTool(
  'frames',
  {
    description:
      'يطلّع فريمات من فيديو متصدّر في صورة واحدة (شبكة) عشان تشوف الشغل بعينك. preview=true من المعاينة. every = ثانية بين كل فريم (الافتراضي ٣).',
    inputSchema: {
      id: z.string(),
      preview: z.boolean().optional(),
      every: z.number().min(0.5).max(30).optional(),
      at: z.array(z.number()).max(12).optional().describe('ثواني بعينها بدل every'),
    },
    annotations: { readOnlyHint: true },
  },
  async ({ id, preview, every, at }) => {
    const src = resolve(ROOT, preview ? 'out/preview' : 'out', `${id}.mp4`)
    if (!existsSync(src)) return fail(`مافيش فيديو ${src.replace(ROOT + '/', '')} — صدّره الأول`)
    const dir = mkdtempSync(join(tmpdir(), 'qumra-frames-'))
    const out = join(dir, 'sheet.jpg')
    const r = at?.length
      ? spawnSync(ffmpeg, [
          '-v', 'error', '-y',
          ...at.flatMap((t) => ['-ss', String(t), '-i', src]),
          '-filter_complex', `${at.map((_, i) => `[${i}:v]scale=480:-2,setsar=1[f${i}]`).join(';')};${at.map((_, i) => `[f${i}]`).join('')}xstack=inputs=${at.length}:grid=${Math.min(4, at.length)}x${Math.ceil(at.length / 4)}:fill=black`,
          '-frames:v', '1', out,
        ])
      : spawnSync(ffmpeg, ['-v', 'error', '-y', '-i', src, '-vf', `fps=1/${every ?? 3},scale=360:-2,tile=6x4`, '-frames:v', '1', '-q:v', '4', out])
    if (r.status !== 0 || !existsSync(out)) return fail(`ffmpeg: ${String(r.stderr).slice(0, 400)}`)
    return { content: [{ type: 'image' as const, data: readFileSync(out).toString('base64'), mimeType: 'image/jpeg' }] }
  },
)

server.registerTool(
  'course_notes',
  {
    description: 'ملاحظات صاحب المشروع على حلقات الكورس. clear = كود حلقة تتمسح ملاحظتها (بعد ما تتنفّذ وتتصدّر).',
    inputSchema: { clear: z.string().optional() },
  },
  async ({ clear }) => {
    const p = resolve(ROOT, 'notes/course-notes.json')
    const notes = existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as Record<string, unknown>) : {}
    if (clear) {
      delete notes[clear]
      writeFileSync(p, `${JSON.stringify(notes, null, 2)}\n`)
    }
    return json(notes)
  },
)

server.registerTool(
  'publish_assets',
  {
    description: 'يجهّز ملفات النشر: thumbs = الصور المصغّرة، youtube = عناوين ووصف يوتيوب في out/الكورس. codes = حلقات بعينها للصور (فاضي = الكل).',
    inputSchema: { what: z.enum(['thumbs', 'youtube']), codes: z.array(z.string()).optional() },
  },
  async ({ what, codes }) =>
    json(jobView(startJob(what === 'thumbs' ? 'صور مصغّرة' : 'بيانات يوتيوب', [[what === 'thumbs' ? 'thumbs.ts' : 'youtube.ts', codes ?? []]]))),
)

await server.connect(new StdioServerTransport())

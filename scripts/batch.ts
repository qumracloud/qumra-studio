#!/usr/bin/env node
/**
 * تصدير بالجملة — كذا فيديو مع بعض.
 *
 *   pnpm batch course              ← حلقات الكورس كلها
 *   pnpm batch all                 ← كل الدروس
 *   pnpm batch course-2-1 pixel-reel
 *   pnpm batch course --jobs 2     ← عدد التصديرات مع بعض (الافتراضي ٣)
 *   pnpm batch course --force      ← حتى اللي متصدّر وأحدث من درسه
 *
 * بيصدّر الدرس لو الفيديو أقدم من الدرس أو اللقطات أو الصوت، وبعده
 * بيمزج المؤثرات الصوتية لو الدرس فيه. كل تصدير بيشغّل سيرفر vite لوحده
 * (`scripts/render.ts`)، فالتوازي آمن.
 */
import { spawn } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EPISODES } from '../src/course.ts'
import { LESSONS } from '../src/lessons/index.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`)
  return i === -1 ? undefined : args[i + 1]
}
const force = args.includes('--force')
const jobs = Math.max(1, Number(flag('jobs') ?? 3))
const names = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--jobs'))

const ids = names.flatMap((n) =>
  n === 'all' ? LESSONS.map((l) => l.id) : n === 'course' ? EPISODES.flatMap((e) => (e.lesson ? [e.lesson] : [])) : [n],
)
const unknown = ids.filter((id) => !LESSONS.some((l) => l.id === id))
if (!ids.length || unknown.length) {
  console.error(unknown.length ? `✗ مافيش درس: ${unknown.join('، ')}` : 'اكتب course أو all أو أسماء دروس')
  process.exit(1)
}

const mtime = (p: string) => (existsSync(p) ? statSync(p).mtimeMs : 0)
const stale = (id: string) => {
  const out = mtime(resolve(ROOT, 'out', `${id}.mp4`))
  const src = Math.max(
    mtime(resolve(ROOT, 'src/lessons', `${id}.ts`)),
    mtime(resolve(ROOT, 'public/shots', id, 'manifest.json')),
    mtime(resolve(ROOT, 'public/voice', id, 'manifest.json')),
  )
  return force || out <= src
}

const queue = [...new Set(ids)].filter(stale)
console.log(`${queue.length} فيديو للتصدير · ${jobs} مع بعض${queue.length < ids.length ? ` · ${ids.length - queue.length} متصدّر قبل كده` : ''}`)

const run = (script: string, id: string) =>
  new Promise<{ code: number; tail: string }>((done) => {
    const child = spawn(process.execPath, [resolve(ROOT, 'scripts', script), id], { cwd: ROOT })
    let tail = ''
    const keep = (d: Buffer) => (tail = (tail + d).slice(-600))
    child.stdout.on('data', keep)
    child.stderr.on('data', keep)
    child.on('close', (code) => done({ code: code ?? 1, tail }))
  })

const started = Date.now()
const failed: string[] = []
let next = 0
await Promise.all(
  Array.from({ length: Math.min(jobs, queue.length) }, async () => {
    while (next < queue.length) {
      const id = queue[next++]
      const t0 = Date.now()
      const r = await run('render.ts', id)
      if (r.code !== 0) {
        failed.push(id)
        console.log(`✗ ${id}\n  ${r.tail.trim().split('\n').slice(-3).join('\n  ')}`)
        continue
      }
      const s = await run('sfx.ts', id)
      console.log(`✓ ${id}  ${Math.round((Date.now() - t0) / 1000)}ث${s.code ? '  (المؤثرات وقعت)' : ''}`)
    }
  }),
)
console.log(`\n${queue.length - failed.length}/${queue.length} في ${Math.round((Date.now() - started) / 60000)} دقيقة${failed.length ? ` — وقع: ${failed.join('، ')}` : ''}`)
process.exit(failed.length ? 1 : 0)

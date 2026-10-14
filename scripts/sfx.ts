#!/usr/bin/env node
/**
 * المؤثرات الصوتية — بعد التصدير.
 *
 *   pnpm render pixel-reel && node scripts/sfx.ts pixel-reel
 *
 * المؤثرات (تيك، بوب، ووش، دينج، كليك، ختم…) **متولّدة** بـffmpeg من
 * موجات ومعادلات — مش ملفات من مكتبة، فمافيش حقوق ولا ترخيص. بتتعمل مرة
 * واحدة في `public/sfx/` وبتتمزج تحت الصوت في المواعيد اللي في التايم
 * لاين (`tl.sfx` — من `sfx`/`sfxAt` في المشاهد المتصمّمة).
 *
 * التشغيل التاني على نفس الفيديو مابيمزجش مرتين: فيه علامة جنب الملف.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ffmpegStatic from 'ffmpeg-static'
import { compile } from '../src/engine/compile.ts'
import type { SfxKind } from '../src/engine/scene.ts'
import { LESSONS } from '../src/lessons/index.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ffmpeg = (ffmpegStatic as unknown as string | null) ?? 'ffmpeg'

/** كل مؤثر = معادلة ffmpeg. الأحجام متظبطة تحت صوت الكلام */
const SYNTH: Record<SfxKind, string> = {
  tick: "aevalsrc='0.5*sin(2*PI*2200*t)*exp(-t*70)':d=0.06",
  click: "aevalsrc='0.6*sin(2*PI*1500*t)*exp(-t*120)+0.2*sin(2*PI*3100*t)*exp(-t*160)':d=0.05",
  pop: "aevalsrc='0.55*sin(2*PI*(380+2600*t)*t)*exp(-t*28)':d=0.14",
  whoosh: 'anoisesrc=d=0.5:c=pink:a=0.5,highpass=f=350,lowpass=f=2800,afade=t=in:d=0.22,afade=t=out:st=0.22:d=0.28',
  ding: "aevalsrc='0.45*sin(2*PI*1320*t)*exp(-t*5)+0.2*sin(2*PI*2640*t)*exp(-t*8)':d=0.9",
  chime:
    "aevalsrc='0.35*sin(2*PI*1046*t)*exp(-t*4.5)+0.3*sin(2*PI*1568*(t-0.11))*exp(-(t-0.11)*4.5)*gte(t,0.11)':d=1.1",
  stamp: "aevalsrc='(0.9*sin(2*PI*68*t)+0.45*(random(0)*2-1))*exp(-t*13)':d=0.4,lowpass=f=1100",
  rise: "aevalsrc='0.35*sin(2*PI*(220+1100*t*t)*t)*min(1,t*6)*min(1,(0.75-t)*8)':d=0.75",
}

const id = process.argv[2]
const lesson = LESSONS.find((l) => l.id === id)
if (!lesson) {
  console.error(`مافيش درس «${id ?? ''}»`)
  process.exit(1)
}

const out = resolve(ROOT, 'out', `${lesson.id}.mp4`)
if (!existsSync(out)) {
  console.error(`صدّر الفيديو الأول: pnpm render ${lesson.id}`)
  process.exit(1)
}
const mark = `${out}.sfx.json`
if (existsSync(mark) && JSON.parse(readFileSync(mark, 'utf8')).mtime === statSync(out).mtimeMs) {
  console.log('✓ المؤثرات متمزوجة قبل كده')
  process.exit(0)
}

const read = (p: string) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null)
const tl = compile(
  lesson,
  read(resolve(ROOT, 'public/shots', lesson.id, 'manifest.json')),
  read(resolve(ROOT, 'public/voice', lesson.id, 'manifest.json')),
)
if (!tl.sfx.length) {
  console.log('مافيش مؤثرات في الدرس ده')
  process.exit(0)
}

/* المؤثرات نفسها — مرة واحدة */
const dir = resolve(ROOT, 'public/sfx')
mkdirSync(dir, { recursive: true })
for (const [k, expr] of Object.entries(SYNTH)) {
  const f = resolve(dir, `${k}.wav`)
  if (existsSync(f)) continue
  const r = spawnSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', expr, '-ar', '44100', '-ac', '1', f])
  if (r.status !== 0) throw new Error(`ماعرفتش أولّد ${k}: ${r.stderr}`)
}

/* المزج: الصوت الأصلي + كل مؤثر في وقته */
const kinds = [...new Set(tl.sfx.map((e) => e.kind))]
const inputs = kinds.flatMap((k) => ['-i', resolve(dir, `${k}.wav`)])
/* نفس المؤثر بيتستخدم كذا مرة — كل مدخل لازم يتقسم الأول */
const splits = kinds.map((_, k) => {
  const n = tl.sfx.filter((e) => e.kind === kinds[k]).length
  return `[${k + 1}:a]asplit=${n}${Array.from({ length: n }, (_, j) => `[k${k}_${j}]`).join('')}`
})
const used = kinds.map(() => 0)
const mixed = tl.sfx.map((e, i) => {
  const k = kinds.indexOf(e.kind)
  const lab = `[k${k}_${used[k]++}]`
  return `${lab}adelay=${Math.max(0, Math.round(e.t * 1000))}:all=1,volume=0.8[s${i}]`
})
const labels = tl.sfx.map((_, i) => `[s${i}]`)
const graph = [...splits, ...mixed, `[0:a]${labels.join('')}amix=inputs=${labels.length + 1}:normalize=0:duration=first[a]`].join(';')

const tmp = `${out}.silent.sfx.mp4`
const r = spawnSync(
  ffmpeg,
  ['-v', 'error', '-y', '-i', out, ...inputs, '-filter_complex', graph, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp],
  { encoding: 'utf8' },
)
if (r.status !== 0) {
  console.error(`✗ المزج وقع: ${r.stderr.slice(0, 500)}`)
  process.exit(1)
}
renameSync(tmp, out)
writeFileSync(mark, JSON.stringify({ mtime: statSync(out).mtimeMs, events: tl.sfx.length }))
console.log(`✓ ${tl.sfx.length} مؤثر اتمزجوا في out/${lesson.id}.mp4`)

#!/usr/bin/env node
/**
 * ملفات رفع يوتيوب لحلقات الكورس.
 *
 *   node scripts/youtube.ts
 *
 * الوصف بيتبني من `src/youtube.ts` (نفس اللي في صفحة الكورس). الناتج جنب
 * الفيديوهات في `out/الكورس/`: ملف `.txt` بنفس اسم كل فيديو (العنوان،
 * الوصف، التاجز)، و`يوتيوب.md` فيه الكل.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EPISODES } from '../src/course.ts'
import { YT_LIMITS, ytPost, type YtMeta } from '../src/youtube.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = resolve(ROOT, 'out/الكورس')

const read = <T>(p: string, fallback: T): T => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback)
const META = read<YtMeta[]>(resolve(ROOT, 'content/youtube.json'), [])
const LINKS = read<Record<string, string>>(resolve(ROOT, 'content/youtube-links.json'), {})

const fileName = (e: (typeof EPISODES)[number]) => {
  const [u, k] = e.code.split('.')
  return `${u.padStart(2, '0')}.${k.padStart(2, '0')} - ${e.title.replace(/[\\/:*?"<>|]/g, '-')}`
}

const blocks: string[] = []
let missing = 0
for (const e of EPISODES) {
  const m = META.find((x) => x.code === e.code)
  if (!m) {
    missing++
    continue
  }
  const p = ytPost(m, LINKS)
  const txt = [`العنوان:\n${p.title}`, `الوصف:\n${p.description}`, `التاجز:\n${p.tags}`].join('\n\n────────────\n\n')
  writeFileSync(resolve(OUT, `${fileName(e)}.txt`), `${txt}\n`)
  blocks.push(`## ${e.code} — ${e.title}\n\n**العنوان:** ${p.title}\n\n**الوصف:**\n\n\`\`\`\n${p.description}\n\`\`\`\n\n**التاجز:** ${p.tags}\n`)

  for (const k of ['title', 'description', 'tags'] as const)
    if (p[k].length > YT_LIMITS[k]) console.warn(`⚠︎ ${e.code}: ${k} أطول من حد يوتيوب (${p[k].length}/${YT_LIMITS[k]})`)
}

writeFileSync(resolve(OUT, 'يوتيوب.md'), `# كورس قمرة — بيانات يوتيوب\n\n${blocks.join('\n---\n\n')}`)
console.log(`✓ ${blocks.length} حلقة${missing ? ` — ناقص ${missing}` : ''} → out/الكورس`)

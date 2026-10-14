import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { spawn } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = fileURLToPath(new URL('.', import.meta.url))

/**
 * أزرار «التقاط» و«تصدير» في صفحة المراجعة.
 *
 * الاتنين محتاجين متصفح وffmpeg يعني Node — فالزرار بيشغّل **نفس**
 * السكربت اللي بتناديه من الطرفية وبيتابع مخرجاته. مش نسخة تانية من
 * المنطق. وحالة الشغلانة على السيرفر، فالريفريش مابيوقّفهاش.
 */
interface Job {
  state: 'running' | 'done' | 'failed'
  percent: number
  log: string
  error: string
}

const jobs = new Map<string, Job>()

function jobs_(): Plugin {
  return {
    name: 'qumra:jobs',
    configureServer(server) {
      /* اللقط بيكتب بيان جديد — الصفحة بتعرف وبتعيد التحميل من غير ريفريش */
      const shots = resolve(HERE, 'public/shots')
      server.watcher.add(shots)
      server.watcher.add(resolve(HERE, 'public/voice'))
      server.watcher.on('all', (_e, file) => {
        const m = /public[\\/](?:shots|voice)[\\/]([\w-]+)[\\/]manifest\.json$/.exec(file)
        if (m) server.ws.send({ type: 'custom', event: 'shots', data: { id: m[1] } })
      })

      /* ── معرض الفيديوهات ───────────────────────────────────────────
         القايمة من فولدر `out/` نفسه — أي mp4 بيتصدّر بيظهر لوحده.
         والملف بيتقدّم بـ`Range` عشان السحب في المشغّل يشتغل: من غيره
         المتصفح لازم ينزّل الفيديو كله قبل ما تقدر تقفز لنصّه. */
      /* ── ملاحظات الكورس ────────────────────────────────────────────
         صفحة الكورس بتكتب ملاحظاتك هنا — ملف على القرص جوّه المشروع، عشان
         لما تخلّص المراجعة تقولّي «اقرا الملاحظات» وألاقيها. حلقة بحلقة
         بالكود بتاعها (١٫١، ١٫٢…)، و«general» للملاحظات العامة. */
      const NOTES = resolve(HERE, 'notes/course-notes.json')
      const readNotes = (): Record<string, { text: string; at: string }> =>
        existsSync(NOTES) ? JSON.parse(readFileSync(NOTES, 'utf8')) : {}
      server.middlewares.use('/__notes', (req, res) => {
        res.setHeader('content-type', 'application/json; charset=utf-8')
        if (req.method === 'POST') {
          let body = ''
          req.on('data', (c) => (body += c))
          req.on('end', () => {
            try {
              const { code, text } = JSON.parse(body) as { code: string; text: string }
              if (!/^[\w.-]{1,32}$/.test(code) || typeof text !== 'string') throw new Error('bad')
              const all = readNotes()
              if (text.trim()) all[code] = { text, at: new Date().toISOString() }
              else delete all[code]
              mkdirSync(resolve(HERE, 'notes'), { recursive: true })
              writeFileSync(NOTES, `${JSON.stringify(all, null, 2)}\n`)
              res.end(JSON.stringify({ ok: true }))
            } catch {
              res.statusCode = 400
              res.end(JSON.stringify({ ok: false }))
            }
          })
          return
        }
        res.end(JSON.stringify(readNotes()))
      })

      /* ── مراجعة فحص النطق ──────────────────────────────────────────
         قرارك على كل سطر معلّم (تمام / إعادة توليد / إعادة صياغة) —
         `content/voice-review.json`: درس ← النص المنطوق ← القرار. */
      const REVIEW = resolve(HERE, 'content/voice-review.json')
      const readReview = (): Record<string, Record<string, string>> =>
        existsSync(REVIEW) ? JSON.parse(readFileSync(REVIEW, 'utf8')) : {}
      server.middlewares.use('/__voice-review', (req, res) => {
        res.setHeader('content-type', 'application/json; charset=utf-8')
        if (req.method === 'POST') {
          let body = ''
          req.on('data', (c) => (body += c))
          req.on('end', () => {
            try {
              const { lesson, text, decision } = JSON.parse(body) as { lesson: string; text: string; decision: string | null }
              if (!/^[\w-]{1,64}$/.test(lesson) || typeof text !== 'string' || text.length > 2000) throw new Error('bad')
              if (decision !== null && !['ok', 'regen', 'rephrase'].includes(decision)) throw new Error('bad')
              const all = readReview()
              all[lesson] ??= {}
              if (decision) all[lesson][text] = decision
              else delete all[lesson][text]
              if (!Object.keys(all[lesson]).length) delete all[lesson]
              writeFileSync(REVIEW, `${JSON.stringify(all, null, 2)}\n`)
              res.end(JSON.stringify({ ok: true }))
            } catch {
              res.statusCode = 400
              res.end(JSON.stringify({ ok: false }))
            }
          })
          return
        }
        res.end(JSON.stringify(readReview()))
      })

      const OUT = resolve(HERE, 'out')
      server.middlewares.use('/__videos', (req, res) => {
        const name = decodeURIComponent((req.url ?? '/').replace(/^\//, '').split('?')[0])
        if (!name) {
          const list = existsSync(OUT)
            ? readdirSync(OUT)
                .filter((f) => f.endsWith('.mp4') && !f.includes('.silent.'))
                .map((f) => {
                  const st = statSync(resolve(OUT, f))
                  return { file: f, id: f.replace(/\.mp4$/, ''), size: st.size, mtime: st.mtimeMs }
                })
                .sort((a, b) => b.mtime - a.mtime)
            : []
          res.setHeader('content-type', 'application/json; charset=utf-8')
          return res.end(JSON.stringify(list))
        }
        const file = resolve(OUT, name)
        if (!/^[\w.-]+\.mp4$/.test(name) || !existsSync(file)) {
          res.statusCode = 404
          return res.end()
        }
        const size = statSync(file).size
        res.setHeader('content-type', 'video/mp4')
        res.setHeader('accept-ranges', 'bytes')
        res.setHeader('cache-control', 'no-cache')
        if ((req.url ?? '').includes('download=1')) {
          res.setHeader('content-disposition', `attachment; filename="qumra-${name}"`)
        }
        const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '')
        if (!m) {
          res.setHeader('content-length', size)
          return createReadStream(file).pipe(res)
        }
        const start = m[1] ? Number(m[1]) : size - Number(m[2])
        const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
        res.statusCode = 206
        res.setHeader('content-range', `bytes ${start}-${end}/${size}`)
        res.setHeader('content-length', end - start + 1)
        createReadStream(file, { start, end }).pipe(res)
      })

      server.middlewares.use('/__job', (req, res, next) => {
        const [kind, id, action] = (req.url ?? '/').replace(/^\//, '').split('?')[0].split('/')
        if (!/^(capture|render|voice)$/.test(kind) || !/^[\w-]+$/.test(id ?? '')) return next()
        const key = `${kind}/${id}`
        const send = (code: number, payload: unknown) => {
          res.statusCode = code
          res.setHeader('content-type', 'application/json; charset=utf-8')
          res.end(JSON.stringify(payload))
        }

        const out = resolve(HERE, 'out', `${id}.mp4`)
        if (action === 'file') {
          if (!existsSync(out)) return send(404, { error: 'مافيش ملف' })
          res.setHeader('content-type', 'video/mp4')
          res.setHeader('content-disposition', `attachment; filename="qumra-${id}.mp4"`)
          return createReadStream(out).pipe(res)
        }
        if (req.method === 'GET') return send(200, jobs.get(key) ?? { state: 'idle' })
        if (req.method !== 'POST') return next()
        if (jobs.get(key)?.state === 'running') return send(409, { error: 'شغّال بالفعل' })

        const job: Job = { state: 'running', percent: 0, log: '', error: '' }
        jobs.set(key, job)
        const script = resolve(HERE, 'scripts', `${kind}.ts`)
        const child = spawn(process.execPath, [script, id], { cwd: HERE })
        const read = (chunk: Buffer) => {
          const s = String(chunk)
          job.log = (job.log + s).slice(-3000)
          const m = [...s.matchAll(/(\d+)٪/g)].at(-1)
          if (m) job.percent = Number(m[1])
        }
        child.stdout.on('data', read)
        child.stderr.on('data', read)
        child.on('close', (code) => {
          job.state = code === 0 ? 'done' : 'failed'
          if (code === 0) job.percent = 100
          else job.error = job.log.split(/[\r\n]/).filter((l) => l.trim()).slice(-2).join(' · ')
        })
        send(200, { ok: true })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), jobs_()],
  server: { host: true, port: 5190 },
  build: { target: 'es2022' },
})

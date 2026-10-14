'use client'

import { useEffect, useState } from 'react'
import type { Job, JobKind } from '@/lib/studio'

const ACTIONS: { kind: JobKind; label: string; hint: string; confirm?: string; admin?: boolean }[] = [
  { kind: 'preview', label: 'معاينة سريعة', hint: 'تصدير بـ٢ فريم في الثانية — ثواني' },
  { kind: 'render', label: 'تصدير نهائي', hint: 'mp4 كامل بالصوت والمؤثرات' },
  { kind: 'voice-check', label: 'فحص النطق', hint: 'Whisper على الجهاز — ببلاش' },
  { kind: 'capture', label: 'لقط من جديد', hint: 'بيفتح المتجر الحقيقي', confirm: 'اللقط بيدوس على متجر قُمرة الحقيقي. نكمّل؟' },
  { kind: 'voice', label: 'توليد الصوت', hint: 'بيصرف رصيد ElevenLabs', confirm: 'توليد الصوت بيصرف رصيد لو النص اتغيّر. نكمّل؟', admin: true },
]

/** أزرار الشغل المباشر على فيديو — نفس سكريبتات الاستوديو، من غير الوكيل */
export function VideoActions({ id, isAdmin }: { id: string; isAdmin: boolean }) {
  const [jobs, setJobs] = useState<Job[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let stop = false
    const tick = async () => {
      const r = await fetch('/api/jobs').catch(() => null)
      if (r?.ok && !stop) setJobs(((await r.json()) as { jobs: Job[] }).jobs.filter((j) => j.target === id))
    }
    tick()
    const t = setInterval(tick, 2000)
    return () => {
      stop = true
      clearInterval(t)
    }
  }, [id])

  const running = jobs.filter((j) => j.state === 'running')
  const wasRunning = useState(() => new Set<string>())[0]
  useEffect(() => {
    /* شغلانة خلصت ← حدّث الصفحة عشان الحالة والفيديو يتجدّدوا */
    for (const j of jobs) {
      if (j.state === 'running') wasRunning.add(j.id)
      else if (wasRunning.delete(j.id) && j.state === 'done') location.reload()
    }
  }, [jobs, wasRunning])

  async function start(a: (typeof ACTIONS)[number]) {
    if (a.confirm && !confirm(a.confirm)) return
    setError('')
    const r = await fetch('/api/jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: a.kind, target: id }) })
    const data = (await r.json()) as { job?: Job; error?: string }
    if (!r.ok) return setError(data.error ?? 'حصل خطأ')
    setJobs((js) => [data.job!, ...js.filter((j) => j.id !== data.job!.id)])
  }

  return (
    <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>شغل مباشر</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {ACTIONS.filter((a) => !a.admin || isAdmin).map((a) => (
          <button key={a.kind} className="btn small" title={a.hint} disabled={running.some((j) => j.kind === a.kind)} onClick={() => start(a)}>
            {a.label}
          </button>
        ))}
      </div>
      {error && <div className="error-box">{error}</div>}
      {jobs.slice(0, 3).map((j) => (
        <div key={j.id} style={{ fontSize: 13, background: 'var(--bg)', borderRadius: 10, padding: '10px 12px' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 800 }}>
            <span>{ACTIONS.find((a) => a.kind === j.kind)?.label ?? j.kind}</span>
            <span className={`chip ${j.state === 'done' ? 'ok' : j.state === 'failed' ? 'bad' : 'stale'}`}>
              {j.state === 'running' ? `شغّال ${j.percent ? `${j.percent}٪` : '…'}` : j.state === 'done' ? 'خلص' : 'وقع'}
            </span>
            <span className="muted" style={{ marginInlineStart: 'auto', fontWeight: 500 }}>
              {j.by}
            </span>
          </div>
          {j.state !== 'done' && j.log && (
            <pre style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap', fontSize: 12, color: 'var(--muted)', maxHeight: 120, overflow: 'auto', direction: 'rtl' }}>{j.log}</pre>
          )}
        </div>
      ))}
    </div>
  )
}

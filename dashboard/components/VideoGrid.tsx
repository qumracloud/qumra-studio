'use client'

import { useMemo, useState } from 'react'
import type { LessonStatus } from '@/lib/studio'
import { VideoCard } from './VideoCard'

const FILTERS = [
  { key: 'all', label: 'الكل' },
  { key: 'course', label: 'الكورس' },
  { key: 'reel', label: 'ريلز' },
  { key: 'video', label: 'فيديوهات' },
  { key: 'attention', label: 'محتاج انتباه' },
] as const

export function VideoGrid({ lessons }: { lessons: LessonStatus[] }) {
  const [f, setF] = useState<(typeof FILTERS)[number]['key']>('all')
  const [q, setQ] = useState('')
  const list = useMemo(
    () =>
      lessons.filter(
        (l) =>
          (f === 'all' ||
            (f === 'attention' ? l.flagged > 0 || !!l.note || l.render !== 'ok' || l.voice === 'stale' || l.capture === 'stale' : l.kind === f)) &&
          (!q.trim() || l.title.includes(q.trim()) || l.id.includes(q.trim()) || l.episode?.startsWith(q.trim())),
      ),
    [lessons, f, q],
  )
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {FILTERS.map((x) => (
          <button key={x.key} className={`btn small${f === x.key ? ' primary' : ''}`} onClick={() => setF(x.key)} aria-pressed={f === x.key}>
            {x.label}
          </button>
        ))}
        <input className="input" style={{ maxWidth: 240, marginInlineStart: 'auto', padding: '7px 12px' }} placeholder="دوّر بالاسم أو رقم الحلقة…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {list.length ? (
        <div className="grid-videos">
          {list.map((s) => (
            <VideoCard key={s.id} s={s} />
          ))}
        </div>
      ) : (
        <div className="card card-pad muted" style={{ textAlign: 'center' }}>
          مافيش فيديوهات هنا
        </div>
      )}
    </>
  )
}

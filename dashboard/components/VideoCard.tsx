import Link from 'next/link'
import type { LessonStatus, Stage } from '@/lib/studio'
import { UiFilm } from './icons'

const STAGE_LABEL: Record<Stage, string> = { ok: '✓', stale: 'محتاج يتعاد', none: 'لسه' }

export function StageChip({ label, stage }: { label: string; stage: Stage }) {
  return (
    <span className={`chip ${stage}`} title={`${label}: ${STAGE_LABEL[stage]}`}>
      {label} {stage === 'ok' ? '✓' : stage === 'stale' ? '↻' : '·'}
    </span>
  )
}

/** المراحل الأربعة لفيديو — بالترتيب اللي بتتعمل بيه */
export function Stages({ s }: { s: LessonStatus }) {
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      <StageChip label="لقط" stage={s.capture} />
      <StageChip label="صوت" stage={s.voice} />
      <StageChip label="نطق" stage={s.check} />
      <StageChip label="تصدير" stage={s.render} />
      {s.flagged > 0 && <span className="chip bad">{s.flagged} سطر نطق</span>}
      {s.note && <span className="chip stale">ملاحظة</span>}
    </div>
  )
}

export const KIND_LABEL = { course: 'كورس', reel: 'ريل', video: 'فيديو' } as const

export function VideoCard({ s }: { s: LessonStatus }) {
  return (
    <Link href={`/videos/${s.id}`} className="card video-card">
      {s.episode ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="thumb" src={`/api/media/thumb/${s.episode}`} alt="" loading="lazy" />
      ) : (
        <div className="thumb-ph">
          <UiFilm size={46} label="" color="var(--mint)" />
        </div>
      )}
      <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--brand)' }}>{s.episode ? `الحلقة ${s.episode}` : KIND_LABEL[s.kind]}</span>
          <span className="muted" style={{ fontSize: 12, marginInlineStart: 'auto' }}>
            {s.device === 'phone' || s.device === 'android' ? 'موبايل' : 'لابتوب'}
          </span>
        </div>
        <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.5 }}>{s.title}</div>
        <Stages s={s} />
      </div>
    </Link>
  )
}

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { VideoActions } from '@/components/VideoActions'
import { KIND_LABEL, Stages } from '@/components/VideoCard'
import { currentUser } from '@/lib/auth'
import { flaggedLines, mediaPath, studioStatus } from '@/lib/studio'

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
const ISSUE: Record<string, string> = { wrong: 'نطق غلط', unsure: 'مش واضحة', missing: 'كلمة ناقصة', differs: 'مختلف عن السكريبت' }

export default async function Video({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [lessons, user] = await Promise.all([studioStatus(), currentUser()])
  const s = lessons.find((l) => l.id === id)
  if (!s) notFound()
  const flagged = flaggedLines(id)
  const hasVideo = !!mediaPath('video', id)
  const hasPreview = !!mediaPath('preview', id)
  const vertical = s.device === 'phone' || s.device === 'android'

  return (
    <>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <Link href="/videos" className="muted" style={{ fontSize: 13, textDecoration: 'none' }}>
            ← الفيديوهات
          </Link>
          <h1 className="page-title" style={{ marginTop: 6 }}>
            {s.title}
          </h1>
          <p className="muted" style={{ margin: '6px 0 10px' }}>
            {s.episode ? `الحلقة ${s.episode}` : KIND_LABEL[s.kind]} · <span dir="ltr">{s.id}</span> · {s.lines} سطر كلام
            {s.sizeMb ? ` · ${s.sizeMb} ميجا` : ''}
          </p>
          <Stages s={s} />
        </div>
        <Link href={`/agent?prompt=${encodeURIComponent(`في الفيديو ${s.id} («${s.title}»): `)}`} className="btn primary">
          اطلب تعديل من الوكيل
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 340px', gap: 20, alignItems: 'start' }} className="video-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <div className="card" style={{ overflow: 'hidden', background: 'var(--brand-900)' }}>
            {hasVideo || hasPreview ? (
              <video
                src={`/api/media/${hasVideo ? 'video' : 'preview'}/${id}`}
                poster={s.episode ? `/api/media/thumb/${s.episode}` : undefined}
                controls
                playsInline
                style={{ display: 'block', width: '100%', maxHeight: '72vh', aspectRatio: vertical ? '9 / 16' : '16 / 9', margin: '0 auto', background: 'var(--brand-900)' }}
              />
            ) : (
              <div className="thumb-ph" style={{ color: 'var(--hero-body)' }}>
                لسه مااتصدّرش — اعمل معاينة سريعة
              </div>
            )}
          </div>
          {hasPreview && hasVideo && (
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              فيه معاينة أحدث؟{' '}
              <a href={`/api/media/preview/${id}`} target="_blank">
                افتح المعاينة
              </a>
            </p>
          )}

          {s.note && (
            <div className="card card-pad" style={{ borderInlineStart: '4px solid var(--amber)' }}>
              <h2 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 900 }}>ملاحظتك على الحلقة</h2>
              <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>{s.note}</p>
            </div>
          )}

          {flagged.length > 0 && (
            <div className="card card-pad">
              <h2 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 900 }}>سطور النطق اللي محتاجة مراجعة</h2>
              <p className="muted" style={{ margin: '0 0 8px', fontSize: 13 }}>
                القرار (تمام / إعادة توليد) من صفحة مراجعة الكورس في الاستوديو.
              </p>
              {flagged.map((l) => (
                <div key={l.text} style={{ borderTop: '1px solid var(--line)', padding: '12px 0', fontSize: 14, lineHeight: 1.8 }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                    {l.t != null && <span className="chip">{clock(l.t)}</span>}
                    {l.issues.map((x, k) => (
                      <span key={k} className={`chip ${x.kind === 'wrong' ? 'bad' : 'stale'}`}>
                        {ISSUE[x.kind] ?? x.kind}
                        {x.word ? `: ${x.word}` : ''}
                      </span>
                    ))}
                  </div>
                  <div>
                    <b className="muted">السكريبت: </b>
                    {l.text}
                  </div>
                  <div>
                    <b className="muted">اتسمع: </b>
                    {l.heard || '—'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <VideoActions id={id} isAdmin={user?.role === 'admin'} />
      </div>
      <style>{`@media (max-width: 980px) { .video-layout { grid-template-columns: 1fr !important; } }`}</style>
    </>
  )
}

import Link from 'next/link'
import { UiChat, UiFilm, UiMegaphone, UiRocket, UiSparkle } from '@/components/icons'
import { VideoCard } from '@/components/VideoCard'
import { listChats } from '@/lib/agent'
import { currentUser } from '@/lib/auth'
import { keysStatus } from '@/lib/config'
import { studioStatus } from '@/lib/studio'

/** طلبات جاهزة للوكيل — بتفتح محادثة جديدة بالنص ده تقدر تعدّله */
const STARTERS = [
  {
    Icon: UiMegaphone,
    title: 'ريل سوشيال جديد',
    prompt: 'عايز ريل سوشيال طولي عن: \n\nالجمهور: تجّار مصريين. ابدأ بهوك قوي في أول ٣ ثواني، واقترح السكريبت الأول قبل ما تبني.',
  },
  {
    Icon: UiFilm,
    title: 'حلقة شرح جديدة',
    prompt: 'عايز فيديو شرح للوحة قُمرة عن: \n\nابدأ بالسكريبت والمشاهد، وصدّر معاينة من غير صوت عشان أراجعها.',
  },
  {
    Icon: UiSparkle,
    title: 'نفّذ ملاحظات الكورس',
    prompt: 'اقرا ملاحظاتي على الكورس (course_notes) ونفّذها كلها، وصدّر الحلقات اللي اتعدّلت، وامسح الملاحظات اللي خلصت.',
  },
  {
    Icon: UiRocket,
    title: 'راجع جودة الكورس',
    prompt: 'راجع حالة كل الحلقات (list_lessons): أي حاجة محتاجة تتعاد، وسطور النطق المعلّمة، واقترح أولويات.',
  },
]

export default async function Home() {
  const [user, lessons, chats] = await Promise.all([currentUser(), studioStatus(), Promise.resolve(listChats().slice(0, 5))])
  const keys = keysStatus()
  const course = lessons.filter((l) => l.kind === 'course')
  const ready = course.filter((l) => l.render === 'ok').length
  const flagged = lessons.reduce((n, l) => n + l.flagged, 0)
  const notes = lessons.filter((l) => l.note).length
  const stale = lessons.filter((l) => l.render === 'stale').length
  const attention = lessons.filter((l) => l.flagged || l.note || l.render === 'stale' || l.voice === 'stale').slice(0, 6)

  return (
    <>
      <div>
        <h1 className="page-title">أهلاً {user?.name.split(' ')[0]}</h1>
        <p className="muted" style={{ margin: '6px 0 0' }}>
          اطلب فيديو من الوكيل، أو راجع اللي اتعمل.
        </p>
      </div>

      {!keys.anthropic && (
        <div className="error-box">
          الوكيل مش هيشتغل من غير مفتاح Anthropic API.{' '}
          <Link href="/settings" style={{ fontWeight: 800 }}>
            حطّه من الإعدادات
          </Link>
        </div>
      )}

      <div className="stats">
        <div className="card stat">
          <div className="stat-num">
            {ready}
            <span className="muted" style={{ fontSize: 18 }}>
              {' '}
              / {course.length}
            </span>
          </div>
          <div className="stat-label">حلقة كورس جاهزة</div>
        </div>
        <div className="card stat">
          <div className="stat-num">{lessons.filter((l) => l.render === 'ok').length}</div>
          <div className="stat-label">فيديو متصدّر</div>
        </div>
        <div className="card stat">
          <div className="stat-num" style={{ color: flagged ? 'var(--danger)' : undefined }}>
            {flagged}
          </div>
          <div className="stat-label">سطر نطق محتاج مراجعة</div>
        </div>
        <div className="card stat">
          <div className="stat-num" style={{ color: notes + stale ? '#9a5b00' : undefined }}>
            {notes + stale}
          </div>
          <div className="stat-label">ملاحظة أو تصدير قديم</div>
        </div>
      </div>

      <section>
        <h2 style={{ fontSize: 17, fontWeight: 900, margin: '0 0 12px' }}>ابدأ مع الوكيل</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 14 }}>
          {STARTERS.map(({ Icon, title, prompt }) => (
            <Link key={title} href={`/agent?prompt=${encodeURIComponent(prompt)}`} className="card card-pad video-card" style={{ gap: 12 }}>
              <div style={{ width: 46, height: 46, borderRadius: 12, background: 'var(--tint)', display: 'grid', placeItems: 'center' }}>
                <Icon size={28} label="" color="var(--brand)" />
              </div>
              <div style={{ fontWeight: 800 }}>{title}</div>
              <div className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>
                {prompt.split('\n')[0].replace(/: $/, '…')}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {attention.length > 0 && (
        <section>
          <h2 style={{ fontSize: 17, fontWeight: 900, margin: '0 0 12px' }}>محتاج انتباه</h2>
          <div className="grid-videos">
            {attention.map((s) => (
              <VideoCard key={s.id} s={s} />
            ))}
          </div>
        </section>
      )}

      {chats.length > 0 && (
        <section className="card">
          <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center' }}>
            <h2 style={{ fontSize: 17, fontWeight: 900, margin: 0, flex: 1 }}>آخر المحادثات</h2>
            <Link href="/agent" className="btn small">
              الكل
            </Link>
          </div>
          {chats.map((c) => (
            <Link key={c.id} href={`/agent/${c.id}`} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '12px 20px', borderTop: '1px solid var(--line)', textDecoration: 'none' }}>
              <UiChat size={20} label="" color="var(--brand)" />
              <span style={{ fontWeight: 700, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                {c.createdBy} · {c.costUsd.toFixed(2)}$
              </span>
            </Link>
          ))}
        </section>
      )}
    </>
  )
}

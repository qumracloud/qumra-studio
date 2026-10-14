import Link from 'next/link'
import { VideoGrid } from '@/components/VideoGrid'
import { studioStatus } from '@/lib/studio'

export default async function Videos() {
  const lessons = await studioStatus()
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1 }}>
          <h1 className="page-title">الفيديوهات</h1>
          <p className="muted" style={{ margin: '6px 0 0' }}>
            {lessons.length} فيديو · لقط ← صوت ← فحص نطق ← تصدير
          </p>
        </div>
        <Link href={`/agent?prompt=${encodeURIComponent('عايز فيديو جديد عن: ')}`} className="btn primary">
          + فيديو جديد مع الوكيل
        </Link>
      </div>
      <VideoGrid lessons={lessons} />
    </>
  )
}

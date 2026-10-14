import Link from 'next/link'
import { UiChat } from '@/components/icons'
import { NewChat } from '@/components/NewChat'
import { isRunning, listChats } from '@/lib/agent'
import { keysStatus } from '@/lib/config'

export default async function Agent({ searchParams }: { searchParams: Promise<{ prompt?: string }> }) {
  const { prompt } = await searchParams
  const chats = listChats()
  const ready = keysStatus().anthropic
  return (
    <>
      <div>
        <h1 className="page-title">الوكيل</h1>
        <p className="muted" style={{ margin: '6px 0 0' }}>
          اطلب فيديو أو تعديل بالكلام — الوكيل بيكتب السكريبت ويبني المشاهد ويصدّر ويراجع.
        </p>
      </div>
      {!ready && (
        <div className="error-box">
          الوكيل محتاج مفتاح Anthropic API —{' '}
          <Link href="/settings" style={{ fontWeight: 800 }}>
            حطّه من الإعدادات
          </Link>
        </div>
      )}
      <NewChat prompt={prompt} disabled={!ready} />
      {chats.length > 0 && (
        <section className="card">
          {chats.map((c, i) => (
            <Link key={c.id} href={`/agent/${c.id}`} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '14px 20px', borderTop: i ? '1px solid var(--line)' : 'none', textDecoration: 'none' }}>
              <UiChat size={22} label="" color="var(--brand)" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {c.createdBy} · {new Date(c.updatedAt).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })}
                </div>
              </div>
              {isRunning(c.id) && <span className="chip stale">شغّال</span>}
              <span className="chip">{c.costUsd.toFixed(2)}$</span>
            </Link>
          ))}
        </section>
      )}
    </>
  )
}

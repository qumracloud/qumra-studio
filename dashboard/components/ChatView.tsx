'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Chat, ChatEvent, LiveEvent } from '@/lib/agent'
import { UiCheck, UiClose, UiFilm, UiSend, UiStop } from './icons'

/* ============================================================================
   محادثة مع الوكيل — السجل من `/api/chats/[id]`، والجديد بالبث المباشر.
   الأدوات بتتعرض سطر سطر، والصور (فريمات المراجعة) جوّه المحادثة، وطلبات
   الموافقة كروت بزرارين.
   ========================================================================== */

const TOOL_LABEL: Record<string, string> = {
  Read: 'قراية',
  Edit: 'تعديل',
  Write: 'كتابة ملف',
  Bash: 'أمر',
  Glob: 'بحث ملفات',
  Grep: 'بحث',
  TodoWrite: 'خطة',
  WebSearch: 'بحث على النت',
  WebFetch: 'فتح صفحة',
  Task: 'وكيل مساعد',
  Agent: 'وكيل مساعد',
  ToolSearch: 'تحميل أداة',
  mcp__studio__list_lessons: 'حالة الفيديوهات',
  mcp__studio__lesson_status: 'حالة فيديو',
  mcp__studio__capture: 'لقط من المتجر',
  mcp__studio__voice: 'توليد الصوت',
  mcp__studio__voice_check: 'فحص النطق',
  mcp__studio__render: 'تصدير',
  mcp__studio__job_wait: 'استنّى الشغلانة',
  mcp__studio__frames: 'فريمات للمراجعة',
  mcp__studio__course_notes: 'ملاحظات الكورس',
  mcp__studio__publish_assets: 'ملفات النشر',
}
const label = (n: string) => TOOL_LABEL[n] ?? n.replace(/^mcp__\w+__/, '')

/** **عريض** و`كود` وبلوكات ``` — الردود قصيرة ومش محتاجة مكتبة markdown */
function Rich({ text }: { text: string }) {
  const blocks = text.split(/```[\w-]*\n?([\s\S]*?)```/g)
  if (blocks.length > 1)
    return (
      <>
        {blocks.map((b, i) =>
          i % 2 ? (
            <pre key={i} dir="ltr" style={{ background: 'var(--brand-900)', color: '#e6f2f1', borderRadius: 10, padding: '10px 14px', overflow: 'auto', fontSize: 13, margin: '6px 0', textAlign: 'left' }}>
              {b.replace(/\n$/, '')}
            </pre>
          ) : (
            <Rich key={i} text={b} />
          ),
        )}
      </>
    )
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? (
          <b key={i}>{p.slice(2, -2)}</b>
        ) : p.startsWith('`') ? (
          <code key={i} style={{ background: 'var(--soft)', borderRadius: 6, padding: '1px 6px', fontSize: '0.92em', direction: 'ltr', unicodeBidi: 'isolate' }}>
            {p.slice(1, -1)}
          </code>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  )
}

export function ChatView({ initial, lessonIds, isAdmin }: { initial: { chat: Chat; log: ChatEvent[]; running: boolean; open: string[] }; lessonIds: string[]; isAdmin: boolean }) {
  const [log, setLog] = useState<ChatEvent[]>(initial.log)
  const [running, setRunning] = useState(initial.running)
  const [live, setLive] = useState('')
  const [open, setOpen] = useState(new Set(initial.open))
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [cost, setCost] = useState(initial.chat.costUsd)
  const end = useRef<HTMLDivElement>(null)
  const id = initial.chat.id

  useEffect(() => {
    const es = new EventSource(`/api/chats/${id}/stream`)
    es.onmessage = (m) => {
      const e = JSON.parse(m.data) as LiveEvent
      if (e.t === 'delta') return setLive((s) => s + e.text)
      if (e.t === 'running') {
        setRunning(e.running)
        if (!e.running) setLive('')
        return
      }
      if (e.t === 'text') setLive('')
      if (e.t === 'approval') setOpen((o) => new Set(o).add(e.requestId))
      if (e.t === 'approval_done')
        setOpen((o) => {
          const n = new Set(o)
          n.delete(e.requestId)
          return n
        })
      if (e.t === 'result') setCost(e.costUsd)
      /* رسالة المستخدم بتتضاف محلياً قبل ما ترجع من البث — مانكررهاش */
      setLog((l) => (e.t === 'user' && l.at(-1)?.t === 'user' && (l.at(-1) as { text: string }).text === e.text ? l : [...l, e]))
    }
    return () => es.close()
  }, [id])

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [log.length, live, running])

  /* نتيجة كل أداة جنب استدعائها */
  const results = useMemo(() => {
    const m = new Map<string, Extract<ChatEvent, { t: 'tool_result' }>>()
    for (const e of log) if (e.t === 'tool_result') m.set(e.id, e)
    return m
  }, [log])

  async function send() {
    const msg = text.trim()
    if (!msg || running) return
    setError('')
    setText('')
    const r = await fetch(`/api/chats/${id}/messages`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: msg }) })
    if (!r.ok) {
      setText(msg)
      setError(((await r.json()) as { error?: string }).error ?? 'حصل خطأ')
    }
  }

  async function approve(requestId: string, allow: boolean) {
    const r = await fetch(`/api/chats/${id}/approve`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ requestId, allow }) })
    if (!r.ok) setError(((await r.json()) as { error?: string }).error ?? 'حصل خطأ')
  }

  /* أسماء فيديوهات اتذكرت في الردود ← روابط للفيديو */
  const mentioned = useMemo(() => {
    const all = log.flatMap((e) => (e.t === 'text' ? [e.text] : [])).join(' ')
    return lessonIds.filter((x) => new RegExp(`(^|[^\\w-])${x}([^\\w-]|$)`).test(all)).slice(-6)
  }, [log, lessonIds])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minHeight: 'calc(100vh - 92px)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link href="/agent" className="muted" style={{ fontSize: 13, textDecoration: 'none' }}>
            ← المحادثات
          </Link>
          <h1 className="page-title" style={{ fontSize: 20, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {initial.chat.title}
          </h1>
        </div>
        <span className="chip" title="تكلفة تقديرية للمحادثة كلها">
          {cost.toFixed(2)}$
        </span>
        {running && (
          <button className="btn small danger" onClick={() => fetch(`/api/chats/${id}/stop`, { method: 'POST' })}>
            <UiStop size={16} label="" /> وقّف
          </button>
        )}
      </div>

      {mentioned.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {mentioned.map((x) => (
            <Link key={x} href={`/videos/${x}`} className="btn small" target="_blank">
              <UiFilm size={16} label="" color="var(--brand)" /> {x}
            </Link>
          ))}
        </div>
      )}

      <div className="card" style={{ flex: 1, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {log.map((e, i) => {
          if (e.t === 'user')
            return (
              <div key={i} style={{ alignSelf: 'flex-start', maxWidth: '85%', background: 'var(--brand)', color: '#fff', borderRadius: '14px 14px 14px 4px', padding: '10px 14px', whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
                <div style={{ fontSize: 11, opacity: 0.75, fontWeight: 700 }}>{e.by}</div>
                {e.text}
              </div>
            )
          if (e.t === 'text')
            return (
              <div key={i} style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 15 }}>
                <Rich text={e.text} />
              </div>
            )
          if (e.t === 'tool') {
            const r = results.get(e.id)
            return (
              <div key={i} style={{ fontSize: 13 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--muted)' }}>
                  <span style={{ width: 18, display: 'inline-grid', placeItems: 'center' }}>
                    {!r ? '⋯' : r.ok ? <UiCheck size={14} label="" color="var(--ok)" /> : <UiClose size={14} label="" color="var(--danger)" />}
                  </span>
                  <b style={{ color: 'var(--ink2)' }}>{label(e.name)}</b>
                  <span dir="ltr" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1, textAlign: 'right' }}>
                    {e.summary}
                  </span>
                </div>
                {r?.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.image} alt="فريمات من الفيديو" style={{ marginTop: 8, maxWidth: '100%', borderRadius: 10, border: '1px solid var(--line)' }} />
                )}
                {r && !r.ok && r.text && <div style={{ marginTop: 4, color: 'var(--danger)', whiteSpace: 'pre-wrap' }}>{r.text.slice(0, 400)}</div>}
              </div>
            )
          }
          if (e.t === 'approval') {
            const pending = open.has(e.requestId)
            const done = log.find((x) => x.t === 'approval_done' && x.requestId === e.requestId) as Extract<ChatEvent, { t: 'approval_done' }> | undefined
            return (
              <div key={i} style={{ border: `1px solid ${pending ? 'var(--amber)' : 'var(--line)'}`, background: pending ? '#fff8ec' : 'var(--bg)', borderRadius: 12, padding: '12px 14px' }}>
                <div style={{ fontWeight: 800, marginBottom: 4 }}>
                  الوكيل عايز يعمل: {label(e.tool)} {e.adminOnly && <span className="chip stale">بيصرف رصيد</span>}
                </div>
                {e.summary && (
                  <div dir="ltr" style={{ fontSize: 13, color: 'var(--ink2)', wordBreak: 'break-all', textAlign: 'left' }}>
                    {e.summary}
                  </div>
                )}
                {pending ? (
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <button className="btn small primary" disabled={e.adminOnly && !isAdmin} onClick={() => approve(e.requestId, true)}>
                      وافق
                    </button>
                    <button className="btn small danger" onClick={() => approve(e.requestId, false)}>
                      ارفض
                    </button>
                    {e.adminOnly && !isAdmin && (
                      <span className="muted" style={{ fontSize: 12, alignSelf: 'center' }}>
                        الموافقة دي للمدير
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                    {done ? `${done.allow ? 'وافق' : 'رفض'} ${done.by}` : 'اتقفل'}
                  </div>
                )}
              </div>
            )
          }
          if (e.t === 'result')
            return e.error ? (
              <div key={i} className="error-box">
                {e.error}
              </div>
            ) : null
          if (e.t === 'error')
            return (
              <div key={i} className="error-box" style={{ whiteSpace: 'pre-wrap' }}>
                {e.message}
              </div>
            )
          return null
        })}
        {live && (
          <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9, fontSize: 15 }}>
            <Rich text={live} />
          </div>
        )}
        {running && !live && <div className="muted" style={{ fontSize: 13 }}>الوكيل شغّال…</div>}
        {!log.length && !running && <div className="muted">ابدأ بطلبك تحت.</div>}
        <div ref={end} />
      </div>

      <div className="card" style={{ padding: 12, display: 'flex', gap: 10, alignItems: 'flex-end', position: 'sticky', bottom: 12 }}>
        <textarea
          className="input"
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
          placeholder={running ? 'الوكيل شغّال — استنّاه أو وقّفه' : 'اكتب للوكيل… (Enter للإرسال، Shift+Enter لسطر جديد)'}
          style={{ resize: 'vertical', minHeight: 48 }}
        />
        <button className="btn primary" disabled={running || !text.trim()} onClick={send} aria-label="إرسال">
          <UiSend size={18} label="" color="#fff" />
        </button>
      </div>
      {error && <div className="error-box">{error}</div>}
    </div>
  )
}

'use client'

import { useState } from 'react'

/** طلب جديد للوكيل — بيفتح محادثة وبيروح لها */
export function NewChat({ prompt, disabled }: { prompt?: string; disabled?: boolean }) {
  const [text, setText] = useState(prompt ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function start() {
    if (!text.trim()) return
    setBusy(true)
    setError('')
    const r = await fetch('/api/chats', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) })
    const data = (await r.json()) as { chat?: { id: string }; error?: string }
    if (!r.ok || !data.chat) {
      setBusy(false)
      return setError(data.error ?? 'حصل خطأ')
    }
    location.href = `/agent/${data.chat.id}`
  }

  return (
    <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>طلب جديد</h2>
      <textarea
        className="input"
        rows={5}
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="مثلاً: عايز ريل ٤٥ ثانية عن إزاي تعمل كوبون خصم في قُمرة، بهوك قوي، وصدّر معاينة من غير صوت."
        style={{ resize: 'vertical', lineHeight: 1.8 }}
      />
      {error && <div className="error-box">{error}</div>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className="muted" style={{ fontSize: 13, flex: 1 }}>
          الوكيل بيشتغل على الاستوديو بنفس قواعده، وبيستأذنك قبل الصوت واللقط.
        </span>
        <button className="btn primary" disabled={busy || disabled || !text.trim()} onClick={start}>
          {busy ? 'بيبدأ…' : 'ابدأ'}
        </button>
      </div>
    </div>
  )
}

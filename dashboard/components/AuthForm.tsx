'use client'

import { useState } from 'react'

/** نموذج الدخول وإعداد أول مدير — نفس الشكل، الفرق في الحقول والمسار */
export function AuthForm({ mode, logo, next }: { mode: 'login' | 'setup'; logo: string; next?: string }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    if (mode === 'setup' && form.password !== form.confirm) return setError('الباسوردين مش زي بعض')
    setBusy(true)
    setError('')
    const r = await fetch(`/api/auth/${mode}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) })
    const data = (await r.json().catch(() => ({}))) as { error?: string }
    if (!r.ok) {
      setBusy(false)
      return setError(data.error ?? 'حصل خطأ')
    }
    /* `next` من صفحة داخلية بس — مايتحوّلش لموقع تاني */
    location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16, background: 'var(--brand-deep)', backgroundImage: 'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 74px)' }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ width: 120, height: 50, color: '#fff', margin: '0 auto 22px' }} dangerouslySetInnerHTML={{ __html: logo }} />
        <form onSubmit={submit} className="card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 28 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>{mode === 'login' ? 'دخول الاستوديو' : 'تجهيز الاستوديو'}</h1>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>
              {mode === 'login' ? 'لوحة فيديوهات قُمرة — الكورسات والسوشيال' : 'أول حساب هيبقى المدير. بعدها تضيف الفريق من الإعدادات.'}
            </p>
          </div>
          {mode === 'setup' && (
            <label className="field">
              الاسم
              <input className="input" name="name" required autoComplete="name" />
            </label>
          )}
          <label className="field">
            الإيميل
            <input className="input" name="email" type="email" required autoComplete="email" dir="ltr" />
          </label>
          <label className="field">
            الباسورد
            <input className="input" name="password" type="password" required minLength={mode === 'setup' ? 8 : 1} autoComplete={mode === 'setup' ? 'new-password' : 'current-password'} dir="ltr" />
          </label>
          {mode === 'setup' && (
            <label className="field">
              الباسورد تاني
              <input className="input" name="confirm" type="password" required minLength={8} autoComplete="new-password" dir="ltr" />
            </label>
          )}
          {error && (
            <div className="error-box" role="alert">
              {error}
            </div>
          )}
          <button className="btn primary" disabled={busy} style={{ padding: '12px 16px', fontSize: 15 }}>
            {busy ? 'لحظة…' : mode === 'login' ? 'دخول' : 'اعمل الحساب وادخل'}
          </button>
        </form>
      </div>
    </main>
  )
}

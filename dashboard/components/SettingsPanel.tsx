'use client'

import { useState } from 'react'
import type { PublicUser } from '@/lib/auth'

interface Keys {
  authMode: 'api' | 'subscription'
  ownerId?: string
  claudeLogin: boolean
  anthropic: boolean
  anthropicSource: string | null
  elevenlabs: boolean
  qumraLogin: boolean
  whisper: boolean
}

async function call(url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const data = (await r.json().catch(() => ({}))) as { error?: string }
  if (!r.ok) throw new Error(data.error ?? 'حصل خطأ')
  return data
}

function Row({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--line)' }}>
      <span className={`chip ${ok ? 'ok' : 'bad'}`}>{ok ? 'جاهز' : 'ناقص'}</span>
      <b style={{ fontSize: 14 }}>{label}</b>
      <span className="muted" style={{ fontSize: 13, marginInlineStart: 'auto' }}>
        {hint}
      </span>
    </div>
  )
}

export function SettingsPanel(props: {
  me: PublicUser
  keys: Keys
  settings: { model: string; budgetUsd: number }
  models: { id: string; label: string }[]
  users: PublicUser[]
}) {
  const admin = props.me.role === 'admin'
  const [keys, setKeys] = useState(props.keys)
  const [users, setUsers] = useState(props.users)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const run = async (fn: () => Promise<void>, ok: string) => {
    setMsg(null)
    try {
      await fn()
      setMsg({ ok: true, text: ok })
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18, alignItems: 'start' }}>
      {msg && (
        <div className={msg.ok ? 'card card-pad' : 'error-box'} style={{ gridColumn: '1 / -1', color: msg.ok ? 'var(--ok)' : undefined, fontWeight: 700 }} role="status">
          {msg.text}
        </div>
      )}

      <section className="card card-pad">
        <h2 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 900 }}>الجاهزية</h2>
        <Row ok={keys.claudeLogin} label="دخول Claude Code" hint="اشتراك Claude على الجهاز ده" />
        <Row ok={keys.anthropic} label="مفتاح Anthropic API" hint={keys.anthropicSource ? `من ${keys.anthropicSource}` : 'اختياري — للفريق'} />
        <Row ok={keys.elevenlabs} label="مفتاح ElevenLabs" hint="للصوت — في .env الاستوديو" />
        <Row ok={keys.qumraLogin} label="دخول لوحة قُمرة" hint="للّقط — pnpm login" />
        <Row ok={keys.whisper} label="Whisper" hint="لفحص النطق" />
        {admin && (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b style={{ fontSize: 14 }}>الوكيل بيشتغل بإيه؟</b>
            {(
              [
                ['subscription', 'اشتراك Claude Code على الجهاز ده', 'من غير مفتاح. الاشتراك شخصي — الوكيل هيشتغل لك انت بس.'],
                ['api', 'مفتاح Anthropic API', 'للفريق كله. بيتحاسب بالاستخدام من console.anthropic.com.'],
              ] as const
            ).map(([mode, title, hint]) => (
              <label key={mode} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer', border: `1px solid ${keys.authMode === mode ? 'var(--brand)' : 'var(--line)'}`, background: keys.authMode === mode ? 'var(--tint)' : 'transparent', borderRadius: 10, padding: '10px 12px' }}>
                <input
                  type="radio"
                  name="authMode"
                  checked={keys.authMode === mode}
                  onChange={() =>
                    run(async () => {
                      const r = (await call('/api/settings', 'PATCH', { authMode: mode })) as { keys: Keys }
                      setKeys(r.keys)
                    }, mode === 'subscription' ? 'الوكيل بقى شغّال باشتراكك — ليك انت بس' : 'الوكيل بقى شغّال بمفتاح API')
                  }
                  style={{ marginTop: 4 }}
                />
                <span>
                  <b style={{ fontSize: 14 }}>{title}</b>
                  <span className="muted" style={{ display: 'block', fontSize: 12, marginTop: 2 }}>
                    {hint}
                  </span>
                </span>
              </label>
            ))}
            {keys.authMode === 'subscription' && keys.ownerId && keys.ownerId !== props.me.id && (
              <span className="muted" style={{ fontSize: 12 }}>
                متربوط باشتراك مدير تاني — اختاره تاني عشان يتربط بيك.
              </span>
            )}
            {keys.authMode === 'api' && (
              <form
                style={{ display: 'flex', gap: 8 }}
                onSubmit={(e) => {
                  e.preventDefault()
                  const input = e.currentTarget.elements.namedItem('key') as HTMLInputElement
                  run(async () => {
                    const r = (await call('/api/settings', 'PATCH', { anthropicKey: input.value })) as { keys: Keys }
                    setKeys(r.keys)
                    input.value = ''
                  }, 'اتحفظ المفتاح')
                }}
              >
                <input className="input" name="key" type="password" placeholder="sk-ant-…" dir="ltr" autoComplete="off" required />
                <button className="btn primary">حفظ</button>
              </form>
            )}
          </div>
        )}
      </section>

      <section className="card card-pad">
        <h2 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 900 }}>الوكيل</h2>
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            run(() => call('/api/settings', 'PATCH', { model: f.get('model'), budgetUsd: Number(f.get('budget')) }).then(() => {}), 'اتحفظت الإعدادات')
          }}
        >
          <label className="field">
            الموديل
            <select className="input" name="model" defaultValue={props.settings.model} disabled={!admin}>
              {props.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            أقصى تكلفة لكل رسالة ($)
            <input className="input" name="budget" type="number" min={0.5} max={100} step={0.5} defaultValue={props.settings.budgetUsd} disabled={!admin} dir="ltr" />
            <span className="muted" style={{ fontSize: 12, fontWeight: 500 }}>
              لو وصلها الوكيل بيقف ويستنّى «كمّل». تقديري مش فاتورة.
            </span>
          </label>
          {admin && <button className="btn primary">حفظ</button>}
        </form>
      </section>

      <section className="card card-pad">
        <h2 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 900 }}>الباسورد بتاعك</h2>
        <form
          style={{ display: 'flex', gap: 8 }}
          onSubmit={(e) => {
            e.preventDefault()
            const input = e.currentTarget.elements.namedItem('pw') as HTMLInputElement
            run(async () => {
              await call(`/api/users/${props.me.id}`, 'PATCH', { password: input.value })
              input.value = ''
            }, 'اتغيّر الباسورد')
          }}
        >
          <input className="input" name="pw" type="password" minLength={8} required placeholder="باسورد جديد (٨ حروف على الأقل)" autoComplete="new-password" dir="ltr" />
          <button className="btn">تغيير</button>
        </form>
      </section>

      {admin && (
        <section className="card card-pad" style={{ gridColumn: '1 / -1' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 900 }}>الفريق</h2>
          {users.map((u) => (
            <div key={u.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--line)' }}>
              <b>{u.name}</b>
              <span className="muted" dir="ltr" style={{ fontSize: 13 }}>
                {u.email}
              </span>
              <span className="chip">{u.role === 'admin' ? 'مدير' : 'محرّر'}</span>
              {u.id !== props.me.id && (
                <button
                  className="btn small danger"
                  style={{ marginInlineStart: 'auto' }}
                  onClick={() =>
                    confirm(`تمسح حساب ${u.name}؟`) &&
                    run(async () => {
                      await call(`/api/users/${u.id}`, 'DELETE')
                      setUsers((x) => x.filter((y) => y.id !== u.id))
                    }, 'اتمسح الحساب')
                  }
                >
                  مسح
                </button>
              )}
            </div>
          ))}
          <form
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8, marginTop: 14 }}
            onSubmit={(e) => {
              e.preventDefault()
              const form = e.currentTarget
              const f = Object.fromEntries(new FormData(form)) as Record<string, string>
              run(async () => {
                const r = (await call('/api/users', 'POST', f)) as { user: PublicUser }
                setUsers((x) => [...x, r.user])
                form.reset()
              }, 'اتضاف الحساب — ابعتله الإيميل والباسورد')
            }}
          >
            <input className="input" name="name" placeholder="الاسم" required />
            <input className="input" name="email" type="email" placeholder="الإيميل" required dir="ltr" />
            <input className="input" name="password" type="password" placeholder="باسورد مبدئي" minLength={8} required dir="ltr" autoComplete="new-password" />
            <select className="input" name="role" defaultValue="editor">
              <option value="editor">محرّر — الوكيل والتصدير</option>
              <option value="admin">مدير — كل حاجة</option>
            </select>
            <button className="btn primary">إضافة</button>
          </form>
        </section>
      )}
    </div>
  )
}

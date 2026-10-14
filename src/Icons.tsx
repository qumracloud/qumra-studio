import { useMemo, useState } from 'react'
import { alpha, c, fontSans } from './brand/tokens.ts'
import * as I from './icons/index.ts'
import type { QumraIcon } from './icons/index.ts'

/* ============================================================================
   معرض أيقونات قُمرة — `/?view=icons`.

   كل الطقم اللي في `src/icons/set/`، بالبحث والمجموعات وعلى أرضية فاتحة
   أو غامقة (الغامقة هي أرضية مشاهد الفيديو). اللي اتعمل هنا بعد النسخ من
   فنار عليه علامة «جديدة». الضغط على أيقونة بينسخ اسم المكوّن.
   ========================================================================== */

/** اتعملت في الاستوديو بعد النسخ من فنار ١٫١٩ */
const NEW = new Set(['ui-headset', 'ui-flag', 'ui-play', 'social-linkedin', 'social-linkedin-glyph', 'social-meta', 'social-meta-glyph', 'tech-google'])

const pascal = (n: string) => n.replace(/(^|-)([a-z0-9])/g, (_, __, ch: string) => ch.toUpperCase())
const group = (n: string) => {
  if (NEW.has(n)) return 'جديدة'
  const p = n.split('-')[0]
  return (
    { ui: 'واجهة (ui)', social: 'سوشيال', tech: 'تقنيات', flag: 'أعلام', service: 'خدمات', services: 'خدمات', stats: 'إحصائيات', notif: 'إشعارات', plan: 'الخطط', qumra: 'قُمرة' } as Record<string, string>
  )[p] ?? 'اللوحة'
}

const ALL = I.ICON_NAMES.map((n) => ({ name: n, Icon: (I as unknown as Record<string, QumraIcon>)[pascal(n)], group: group(n) }))
const GROUPS = ['الكل', 'جديدة', ...new Set(ALL.map((x) => x.group).filter((g) => g !== 'جديدة'))]

export function Icons() {
  const [q, setQ] = useState('')
  const [g, setG] = useState('الكل')
  const [dark, setDark] = useState(true)
  const [copied, setCopied] = useState('')
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return ALL.filter((x) => (g === 'الكل' || x.group === g) && (!s || x.name.includes(s) || x.Icon.label.includes(q.trim())))
  }, [q, g])

  const bg = dark ? c.brandDeep : c.bg
  const card = dark ? `${c.surface}${alpha(0.05)}` : c.surface
  const ink = dark ? c.surface : c.ink
  const sub = dark ? c.heroMeta : c.muted2
  const line = dark ? `${c.surface}${alpha(0.1)}` : c.line

  return (
    <div style={{ minHeight: '100vh', background: bg, color: ink, fontFamily: fontSans, direction: 'rtl', padding: '24px 16px 64px', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <I.QumraMark size={36} label="" />
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 22, fontWeight: 800 }}>أيقونات قُمرة</div>
            <div style={{ fontSize: 13, color: sub }}>
              {ALL.length} أيقونة · نسخة من فنار ١٫١٩ وبتكمل هنا · {NEW.size} جديدة
            </div>
          </div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="دوّر بالاسم…"
            style={{ font: 'inherit', fontSize: 14, padding: '8px 12px', borderRadius: 10, border: `1px solid ${line}`, background: card, color: ink, minWidth: 0, width: 200 }}
          />
          <button
            onClick={() => setDark(!dark)}
            style={{ font: 'inherit', fontSize: 13, padding: '8px 12px', borderRadius: 10, border: `1px solid ${line}`, background: card, color: ink, cursor: 'pointer' }}
          >
            {dark ? 'فاتح' : 'غامق'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
          {GROUPS.map((x) => (
            <button
              key={x}
              onClick={() => setG(x)}
              style={{
                font: 'inherit',
                fontSize: 13,
                padding: '5px 12px',
                borderRadius: 999,
                cursor: 'pointer',
                border: `1px solid ${x === g ? c.mint : line}`,
                background: x === g ? `${c.mint}${alpha(0.18)}` : 'transparent',
                color: ink,
              }}
            >
              {x}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 10 }}>
          {list.map(({ name, Icon }) => (
            <button
              key={name}
              title={`${pascal(name)} — ${Icon.label}`}
              onClick={() => {
                navigator.clipboard?.writeText(pascal(name)).catch(() => {})
                setCopied(name)
              }}
              style={{
                position: 'relative',
                font: 'inherit',
                cursor: 'pointer',
                background: card,
                border: `1px solid ${NEW.has(name) ? c.amber : line}`,
                borderRadius: 14,
                padding: '16px 6px 10px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                color: dark ? c.mint : c.brand,
              }}
            >
              {NEW.has(name) && (
                <span style={{ position: 'absolute', top: 6, insetInlineStart: 6, fontSize: 10, fontWeight: 700, background: c.amber, color: c.brandDeep, borderRadius: 999, padding: '1px 7px' }}>
                  جديدة
                </span>
              )}
              <Icon size={44} label="" />
              <span style={{ fontSize: 12, fontWeight: 700, color: ink }}>{Icon.label}</span>
              <span style={{ fontSize: 10.5, color: copied === name ? c.mint : sub, direction: 'ltr', wordBreak: 'break-all' }}>
                {copied === name ? 'اتنسخ ✓' : name}
              </span>
            </button>
          ))}
        </div>
        {!list.length && <div style={{ textAlign: 'center', color: sub, padding: 40 }}>مفيش أيقونة بالاسم ده</div>}
      </div>
    </div>
  )
}

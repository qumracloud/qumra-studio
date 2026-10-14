import { useEffect, useState } from 'react'
import { c, fontSans } from './brand/tokens.ts'
import logo from './brand/logo.svg?raw'
import { LESSONS } from './lessons/index.ts'

/**
 * معرض الفيديوهات.
 *
 * كل mp4 في `out/` — مشغّل كبير فوق، وتحته الباقي ككروت. الصفحة دي
 * للفريق كله مش للي بيكتب الدروس: تتفرّج، تحمّل، وتبعت.
 */
interface Video {
  file: string
  id: string
  size: number
  mtime: number
}

const src = (file: string) => `/__videos/${encodeURIComponent(file)}`

export function Gallery() {
  const [videos, setVideos] = useState<Video[] | null>(null)
  const [current, setCurrent] = useState<string | null>(() => new URLSearchParams(location.search).get('v'))

  useEffect(() => {
    fetch('/__videos')
      .then((r) => r.json() as Promise<Video[]>)
      .then(setVideos)
      .catch(() => setVideos([]))
  }, [])

  useEffect(() => {
    if (!current) return
    const url = new URL(location.href)
    url.searchParams.set('v', current)
    history.replaceState(null, '', url)
  }, [current])

  const active = videos?.find((v) => v.file === current) ?? videos?.[0] ?? null

  return (
    <div style={{ minHeight: '100vh', background: c.bg, color: c.ink, fontFamily: fontSans, direction: 'rtl' }}>
      {/* ── الهيدر ──────────────────────────────────────────────────── */}
      <header
        style={{
          background: c.brandDeep,
          backgroundImage: 'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 74px)',
          color: c.surface,
          padding: '28px 32px 30px',
        }}
      >
        <div style={{ maxWidth: 1180, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ width: 84, height: 35, color: c.surface }} dangerouslySetInnerHTML={{ __html: logo }} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900 }}>فيديوهات شرح قمرة</h1>
            <div style={{ fontSize: 14, color: c.heroBody, marginTop: 4 }}>
              {videos ? `${videos.length} فيديو جاهز للمشاركة` : 'بنحمّل…'}
            </div>
          </div>
          <a
            href="/"
            style={{
              color: c.mint,
              border: `1px solid ${c.mint}55`,
              background: `${c.mint}14`,
              borderRadius: 10,
              padding: '9px 16px',
              fontSize: 14,
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            ← الاستوديو
          </a>
        </div>
      </header>

      <main style={{ maxWidth: 1180, margin: '0 auto', padding: '28px 32px 48px' }}>
        {videos && videos.length === 0 && <Empty />}

        {/* ── المشغّل ─────────────────────────────────────────────────── */}
        {active && (
          <section
            style={{
              background: c.surface,
              borderRadius: 16,
              border: `1px solid ${c.line}`,
              overflow: 'hidden',
              boxShadow: `0 18px 50px ${c.night}14`,
              marginBottom: 32,
            }}
          >
            <video
              key={active.file}
              src={src(active.file)}
              controls
              autoPlay
              playsInline
              style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', background: c.night }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 19, fontWeight: 800 }}>{titleOf(active)}</div>
                <Meta v={active} />
              </div>
              <a href={`/?lesson=${active.id}`} style={ghostBtn}>
                افتح في الاستوديو
              </a>
              <a href={`${src(active.file)}?download=1`} style={solidBtn}>
                تحميل
              </a>
            </div>
          </section>
        )}

        {/* ── الكل ───────────────────────────────────────────────────── */}
        {videos && videos.length > 1 && (
          <>
            <h2 style={{ fontSize: 16, fontWeight: 800, color: c.ink2, margin: '0 0 14px' }}>كل الفيديوهات</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 18 }}>
              {videos.map((v) => {
                const on = v.file === active?.file
                return (
                  <button
                    key={v.file}
                    onClick={() => {
                      setCurrent(v.file)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    style={{
                      appearance: 'none',
                      font: 'inherit',
                      textAlign: 'start',
                      cursor: 'pointer',
                      padding: 0,
                      background: c.surface,
                      borderRadius: 14,
                      overflow: 'hidden',
                      border: `1.5px solid ${on ? c.brand : c.line}`,
                      boxShadow: on ? `0 0 0 3px ${c.mint}55` : 'none',
                    }}
                  >
                    {/* `#t=4` بيعدّي كرت المقدمة — كل الكروت كانت هتبان نفس الصورة */}
                    <video
                      src={`${src(v.file)}#t=4`}
                      preload="metadata"
                      muted
                      style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', background: c.brandDeep, pointerEvents: 'none' }}
                    />
                    <div style={{ padding: '12px 14px 14px' }}>
                      <div style={{ fontSize: 15, fontWeight: 800, color: c.ink }}>{titleOf(v)}</div>
                      <Meta v={v} />
                    </div>
                  </button>
                )
              })}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

const titleOf = (v: Video) => LESSONS.find((l) => l.id === v.id)?.title ?? v.id

function Meta({ v }: { v: Video }) {
  return (
    <div style={{ fontSize: 12.5, color: c.muted, marginTop: 4 }}>
      {(v.size / 1024 / 1024).toFixed(1)} ميجا ·{' '}
      {new Date(v.mtime).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })}
    </div>
  )
}

function Empty() {
  return (
    <div
      style={{
        textAlign: 'center',
        padding: '64px 16px',
        background: c.surface,
        borderRadius: 16,
        border: `1px dashed ${c.line}`,
        color: c.muted,
      }}
    >
      <div style={{ fontSize: 18, fontWeight: 800, color: c.ink2 }}>لسه مافيش فيديوهات</div>
      <div style={{ marginTop: 6 }}>صدّر أي درس من الاستوديو وهيظهر هنا</div>
    </div>
  )
}

const baseBtn = {
  borderRadius: 10,
  padding: '10px 18px',
  fontSize: 14,
  fontWeight: 800,
  textDecoration: 'none',
} as const

const solidBtn = { ...baseBtn, background: c.brand, color: c.surface }
const ghostBtn = { ...baseBtn, background: c.surface, color: c.brandInk, border: `1px solid ${c.line}` }

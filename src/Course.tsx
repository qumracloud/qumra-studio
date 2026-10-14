import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { c, fontSans } from './brand/tokens.ts'
import logo from './brand/logo.svg?raw'
import { COURSE, EPISODES, type Episode } from './course.ts'
import { Icon } from './layers/Scene.tsx'
import YT_META from '../content/youtube.json'
import YT_LINKS from '../content/youtube-links.json'
import { YT_LIMITS, seconds, ytPost, type YtMeta } from './youtube.ts'
import { thumbSrc } from './thumbs.ts'
import { ISSUE_LABEL, type ReviewDecision, type VoiceCheck, type VoiceReview } from './voiceCheck.ts'

/**
 * صفحة الكورس — الحلقات بالترتيب زي قائمة تشغيل، وملاحظات لكل حلقة.
 *
 * الملاحظات بتتحفظ على القرص (`notes/course-notes.json` عن طريق `/__notes`)
 * مش في المتصفح بس — عشان لما تخلّص المراجعة أقدر أقراها من المشروع.
 * زرار «الوقت الحالي» بيحط [د:ث] في الملاحظة عشان تقول «عند ٠:٢١ …».
 *
 * وتحت المشغّل بيانات يوتيوب للحلقة (`src/youtube.ts`): العنوان والوصف
 * والتاجز بزرار نسخ لكل واحد، والفصول بتنقل الفيديو للثانية بتاعتها.
 */

type Notes = Record<string, { text: string; at: string }>
interface Video {
  file: string
  id: string
}

const ar = (n: number) => n.toLocaleString('ar-EG')
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const src = (id: string) => `/__videos/${encodeURIComponent(`${id}.mp4`)}`

export function Course() {
  const [videos, setVideos] = useState<Set<string> | null>(null)
  const [notes, setNotes] = useState<Notes>({})
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('ep') ?? '1.1')
  const [showAll, setShowAll] = useState(false)
  /* فحص النطق لكل حلقة (`public/voice/<درس>/check.json`) وقراراتك عليه */
  const [checks, setChecks] = useState<Record<string, VoiceCheck>>({})
  const [review, setReview] = useState<VoiceReview>({})
  const video = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    fetch('/__videos')
      .then((r) => r.json() as Promise<Video[]>)
      .then((l) => setVideos(new Set(l.map((v) => v.id))))
      .catch(() => setVideos(new Set()))
    fetch('/__voice-review')
      .then((r) => r.json() as Promise<VoiceReview>)
      .then(setReview)
      .catch(() => {})
    for (const e of EPISODES)
      if (e.lesson)
        fetch(`/voice/${e.lesson}/check.json`)
          .then((r) => (r.ok ? (r.json() as Promise<VoiceCheck>) : null))
          .then((c) => c && setChecks((all) => ({ ...all, [e.lesson!]: c })))
          .catch(() => {})
    fetch('/__notes')
      .then((r) => r.json() as Promise<Notes>)
      .then(setNotes)
      .catch(() => {})
  }, [])

  const ready = useCallback((e: Episode) => !!e.lesson && !!videos?.has(e.lesson), [videos])
  const ep = EPISODES.find((e) => e.code === code) ?? EPISODES[0]
  const idx = EPISODES.indexOf(ep)
  const readyCount = videos ? EPISODES.filter(ready).length : 0

  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('ep', ep.code)
    history.replaceState(null, '', url)
  }, [ep.code])

  /* الحلقة اللي بعدها الجاهزة — للتشغيل التلقائي ولزرار «التالي» */
  const nextReady = useMemo(() => EPISODES.slice(idx + 1).find(ready), [idx, ready])
  const prevReady = useMemo(() => [...EPISODES.slice(0, idx)].reverse().find(ready), [idx, ready])

  return (
    <div style={{ minHeight: '100vh', background: c.bg, color: c.ink, fontFamily: fontSans, direction: 'rtl' }}>
      <style>{`
        .cq-grid { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 24px; align-items: start; }
        .cq-list { position: sticky; top: 16px; max-height: calc(100vh - 32px); overflow: auto; }
        @media (max-width: 980px) {
          .cq-grid { grid-template-columns: 1fr; }
          .cq-list { position: static; max-height: none; }
        }
        .cq-ep:hover { background: ${c.tint}; }
        .cq-ep:focus-visible, .cq-btn:focus-visible, textarea:focus-visible { outline: 2px solid ${c.brand}; outline-offset: 2px; }
      `}</style>

      {/* ── الهيدر ──────────────────────────────────────────────────── */}
      <header
        style={{
          background: c.brandDeep,
          backgroundImage: 'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 74px)',
          color: c.surface,
          padding: '22px 16px',
        }}
      >
        <div style={{ maxWidth: 1320, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: '0 8px' }}>
          <div style={{ width: 80, height: 33 }} dangerouslySetInnerHTML={{ __html: logo }} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>كورس قُمرة</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
              <div style={{ width: 180, height: 6, borderRadius: 999, background: `${c.surface}22`, overflow: 'hidden' }}>
                <div style={{ width: `${(readyCount / EPISODES.length) * 100}%`, height: '100%', background: c.mint }} />
              </div>
              <span style={{ fontSize: 13, color: c.heroBody }}>
                {ar(readyCount)} من {ar(EPISODES.length)} حلقة جاهزة · {ar(Object.keys(notes).length)} ملاحظة
              </span>
            </div>
          </div>
          <button className="cq-btn" onClick={() => setShowAll(true)} style={headerBtn(true)}>
            كل الملاحظات
          </button>
          <a href="/?view=videos" className="cq-btn" style={{ ...headerBtn(false), textDecoration: 'none' }}>
            الفيديوهات
          </a>
        </div>
      </header>

      <main style={{ maxWidth: 1320, margin: '0 auto', padding: '24px 16px 64px' }}>
        <div className="cq-grid">
          {/* ── المشغّل والملاحظات ──────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
            <section style={card}>
              {ready(ep) ? (
                <video
                  ref={video}
                  key={ep.code}
                  src={src(ep.lesson!)}
                  poster={thumbSrc(ep.code)}
                  controls
                  autoPlay
                  playsInline
                  onEnded={() => nextReady && setCode(nextReady.code)}
                  style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', background: c.night }}
                />
              ) : (
                <div
                  style={{
                    aspectRatio: '16 / 9',
                    display: 'grid',
                    placeItems: 'center',
                    background: c.brandDeep,
                    color: c.heroBody,
                    textAlign: 'center',
                    padding: 24,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 15, color: c.mint, fontWeight: 800 }}>لسه</div>
                    <div style={{ fontSize: 22, fontWeight: 900, color: c.surface, marginTop: 6 }}>الحلقة دي ماتعملتش</div>
                    <div style={{ fontSize: 14, marginTop: 6 }}>اكتب ملاحظاتك عليها من دلوقتي لو عندك أفكار</div>
                  </div>
                </div>
              )}
              <div style={{ padding: '16px 20px 18px', display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: c.brand }}>
                    الوحدة {ar(ep.unit.n)} · {ep.unit.title}
                  </div>
                  <div style={{ fontSize: 21, fontWeight: 900, marginTop: 4 }}>
                    {ep.code.replace('.', '٫').replace(/\d/g, (d) => ar(Number(d)))} {ep.title}
                  </div>
                  <div style={{ fontSize: 14, color: c.muted, marginTop: 6, lineHeight: 1.7 }}>{ep.shows}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="cq-btn" disabled={!prevReady} onClick={() => prevReady && setCode(prevReady.code)} style={navBtn(!prevReady)}>
                    → السابقة
                  </button>
                  <button className="cq-btn" disabled={!nextReady} onClick={() => nextReady && setCode(nextReady.code)} style={navBtn(!nextReady, true)}>
                    التالية ←
                  </button>
                </div>
              </div>
            </section>

            {ep.lesson && checks[ep.lesson] && (
              <VoiceCheckBox
                key={`vc-${ep.code}`}
                check={checks[ep.lesson]}
                decisions={review[ep.lesson] ?? {}}
                decide={(text, d) => {
                  const lesson = ep.lesson!
                  setReview((r) => {
                    const mine = { ...(r[lesson] ?? {}) }
                    if (d) mine[text] = d
                    else delete mine[text]
                    return { ...r, [lesson]: mine }
                  })
                  fetch('/__voice-review', {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({ lesson, text, decision: d }),
                  }).catch(() => {})
                }}
                seek={(t) => {
                  const v = video.current
                  if (!v) return
                  v.currentTime = t
                  v.play().catch(() => {})
                  v.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }}
              />
            )}

            {(() => {
              const m = (YT_META as YtMeta[]).find((x) => x.code === ep.code)
              return m ? (
                /* مفتاح مختلف عن `NoteBox` — نفس المفتاح لاتنين جنب بعض بيخلّي
                   React يحتفظ بالكارت القديم وماحدّثوش */
                <YouTubeBox
                  key={`yt-${ep.code}`}
                  meta={m}
                  file={`${ep.code} - ${ep.title}`}
                  seek={(t) => {
                    const v = video.current
                    if (!v) return
                    v.currentTime = t
                    v.play().catch(() => {})
                    v.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }}
                />
              ) : null
            })()}

            <NoteBox
              key={`note-${ep.code}`}
              code={ep.code}
              title="ملاحظاتك على الحلقة دي"
              value={notes[ep.code]?.text ?? ''}
              onSaved={(text) => setNotes((n) => withNote(n, ep.code, text))}
              time={() => (video.current ? video.current.currentTime : null)}
            />
          </div>

          {/* ── قائمة الحلقات ───────────────────────────────────────── */}
          {/* `overflow` هنا مش من الكارت: الكارت بيقصّ (`hidden`) والقائمة لازم تتمرّر */}
          <aside className="cq-list" style={{ ...card, overflowY: 'auto', overscrollBehavior: 'contain', padding: '8px 0' }} aria-label="حلقات الكورس">
            <div style={{ padding: '10px 18px 6px' }}>
              <img
                src={thumbSrc('playlist')}
                alt="صورة قائمة التشغيل"
                style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', borderRadius: 12 }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 800, flex: 1, color: c.muted }}>صورة قائمة التشغيل</span>
                <a className="cq-btn" href={thumbSrc('playlist')} download="قائمة التشغيل - كورس قمرة.jpg" style={{ ...navBtn(false), textDecoration: 'none', padding: '5px 12px' }}>
                  تنزيل
                </a>
              </div>
            </div>
            {COURSE.map((u) => {
              const done = u.episodes.filter(ready).length
              return (
                <div key={u.n}>
                  <div style={{ padding: '14px 18px 8px', display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 900, color: c.brand }}>الوحدة {ar(u.n)}</span>
                    <span style={{ fontSize: 15, fontWeight: 900, flex: 1 }}>{u.title}</span>
                    <span style={{ fontSize: 12, color: c.muted }}>
                      {ar(done)}/{ar(u.episodes.length)}
                    </span>
                  </div>
                  {u.episodes.map((e) => {
                    const on = e.code === ep.code
                    const ok = ready(e)
                    return (
                      <button
                        key={e.code}
                        className="cq-ep"
                        onClick={() => setCode(e.code)}
                        aria-current={on ? 'true' : undefined}
                        style={{
                          appearance: 'none',
                          font: 'inherit',
                          width: '100%',
                          textAlign: 'start',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          padding: '10px 18px',
                          background: on ? c.soft : 'transparent',
                          borderInlineStart: `3px solid ${on ? c.brand : 'transparent'}`,
                          color: ok ? c.ink : c.muted,
                        }}
                      >
                        <span
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 10,
                            flexShrink: 0,
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: 12,
                            fontWeight: 900,
                            background: on ? c.brand : ok ? c.tint : c.bg,
                            color: on ? c.surface : ok ? c.brand : c.muted2,
                            border: `1px solid ${on ? c.brand : c.line}`,
                          }}
                        >
                          {on && ok ? <Icon name="play" size={14} color={c.surface} stroke={2.4} /> : e.code.replace(/\d/g, (d) => ar(Number(d))).replace('.', '٫')}
                        </span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: 'block', fontSize: 14, fontWeight: on ? 900 : 700, lineHeight: 1.45 }}>{e.title}</span>
                          <span style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, marginTop: 2 }}>
                            <span
                              style={{
                                fontWeight: 800,
                                color: ok ? c.brand : c.muted2,
                              }}
                            >
                              {ok ? 'جاهزة' : 'لسه'}
                            </span>
                            <span style={{ color: c.muted2 }}>· ≈ {ar(e.min)} د</span>
                          </span>
                        </span>
                        {(() => {
                          const vc = e.lesson ? checks[e.lesson] : undefined
                          const n = vc ? pendingFlags(vc, (e.lesson && review[e.lesson]) || {}) : 0
                          return n ? (
                            <span
                              title={`${n} سطر في فحص النطق محتاج مراجعة`}
                              style={{ fontSize: 11, fontWeight: 900, color: c.surface, background: c.danger, borderRadius: 999, padding: '1px 7px', flexShrink: 0 }}
                            >
                              {ar(n)}
                            </span>
                          ) : null
                        })()}
                        {notes[e.code] && (
                          <span title="فيها ملاحظة" aria-label="فيها ملاحظة" style={{ width: 8, height: 8, borderRadius: 999, background: c.amber, flexShrink: 0 }} />
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </aside>
        </div>
      </main>

      {showAll && <AllNotes notes={notes} onClose={() => setShowAll(false)} onSaved={(code, text) => setNotes((n) => withNote(n, code, text))} />}
    </div>
  )
}

function withNote(n: Notes, code: string, text: string): Notes {
  const next = { ...n }
  if (text.trim()) next[code] = { text, at: new Date().toISOString() }
  else delete next[code]
  return next
}

async function save(code: string, text: string) {
  const r = await fetch('/__notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, text }) })
  if (!r.ok) throw new Error('save failed')
}

/** خانة ملاحظات بتتحفظ لوحدها بعد ما تبطّل كتابة */
function NoteBox({
  code,
  title,
  value,
  onSaved,
  time,
  rows = 6,
}: {
  code: string
  title: string
  value: string
  onSaved: (text: string) => void
  time?: () => number | null
  rows?: number
}) {
  const [text, setText] = useState(value)
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const area = useRef<HTMLTextAreaElement>(null)
  const timer = useRef<number>(0)

  const change = (t: string) => {
    setText(t)
    setState('saving')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      save(code, t)
        .then(() => {
          setState('saved')
          onSaved(t)
        })
        .catch(() => setState('error'))
    }, 600)
  }

  const stamp = () => {
    const s = time?.()
    if (s == null) return
    const el = area.current
    const at = el ? el.selectionStart : text.length
    const tag = `[${clock(s)}] `
    const line = at > 0 && text[at - 1] !== '\n' ? `\n${tag}` : tag
    const next = text.slice(0, at) + line + text.slice(at)
    change(next)
    requestAnimationFrame(() => {
      el?.focus()
      const pos = at + line.length
      el?.setSelectionRange(pos, pos)
    })
  }

  return (
    <section style={{ ...card, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900, flex: 1 }}>{title}</h2>
        <span aria-live="polite" style={{ fontSize: 12.5, fontWeight: 700, color: state === 'error' ? c.danger : c.muted }}>
          {state === 'saving' ? 'بيحفظ…' : state === 'saved' ? 'اتحفظت ✓' : state === 'error' ? 'ماتحفظتش — السيرفر شغّال؟' : ''}
        </span>
        {time && (
          <button className="cq-btn" onClick={stamp} style={navBtn(false)} title="يحط الثانية اللي الفيديو واقف عندها">
            + الوقت الحالي
          </button>
        )}
      </div>
      <textarea
        ref={area}
        value={text}
        onChange={(e) => change(e.target.value)}
        rows={rows}
        placeholder="مثلاً: [0:21] «قُمرة» اتنطقت من غير قاف · المشهد ده طويل · عايز الزوم أقل هنا…"
        style={{
          width: '100%',
          boxSizing: 'border-box',
          resize: 'vertical',
          font: 'inherit',
          fontSize: 15,
          lineHeight: 1.8,
          padding: '12px 14px',
          borderRadius: 12,
          border: `1px solid ${c.line}`,
          background: c.bg,
          color: c.ink,
          direction: 'rtl',
        }}
      />
    </section>
  )
}

/** بيانات يوتيوب للحلقة — كل حقل بزرار نسخ وعدّاد على حدّ يوتيوب */
function YouTubeBox({ meta, file, seek }: { meta: YtMeta; file: string; seek: (t: number) => void }) {
  const post = useMemo(() => ytPost(meta, YT_LINKS as Record<string, string>), [meta])
  const [copied, setCopied] = useState('')
  const copy = (key: string, text: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(key)
        window.setTimeout(() => setCopied((k) => (k === key ? '' : k)), 1600)
      })
      .catch(() => {})
  }

  const field = (key: 'title' | 'description' | 'tags', label: string, body: React.ReactNode) => {
    const n = post[key].length
    const over = n > YT_LIMITS[key]
    return (
      <div style={{ borderTop: `1px solid ${c.line}`, padding: '14px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 900, flex: 1 }}>{label}</h3>
          <span style={{ fontSize: 12, color: over ? c.danger : c.muted2, direction: 'ltr' }}>
            {n.toLocaleString('en')} / {YT_LIMITS[key].toLocaleString('en')}
          </span>
          <button className="cq-btn" onClick={() => copy(key, post[key])} style={navBtn(false, copied === key)} aria-live="polite">
            {copied === key ? 'اتنسخ ✓' : 'نسخ'}
          </button>
        </div>
        {body}
      </div>
    )
  }

  return (
    <section style={{ ...card, padding: '16px 18px 4px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <Icon name="play" size={22} color={c.danger} />
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900, flex: 1 }}>بيانات يوتيوب</h2>
        <button
          className="cq-btn"
          onClick={() => copy('all', `${post.title}\n\n${post.description}\n\n${post.tags}`)}
          style={navBtn(false, copied === 'all')}
        >
          {copied === 'all' ? 'اتنسخ ✓' : 'نسخ الكل'}
        </button>
      </div>

      <div style={{ borderTop: `1px solid ${c.line}`, padding: '14px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 900, flex: 1 }}>الصورة المصغّرة</h3>
          <span style={{ fontSize: 12, color: c.muted2, direction: 'ltr' }}>1280 × 720</span>
          <a className="cq-btn" href={thumbSrc(meta.code)} download={`${file}.jpg`} style={{ ...navBtn(false), textDecoration: 'none' }}>
            تنزيل
          </a>
        </div>
        <img
          src={thumbSrc(meta.code)}
          alt={`الصورة المصغّرة للحلقة ${meta.code}`}
          style={{ display: 'block', width: '100%', maxWidth: 480, aspectRatio: '16 / 9', borderRadius: 12, border: `1px solid ${c.line}` }}
        />
      </div>

      {field('title', 'العنوان', <div style={{ fontSize: 17, fontWeight: 800, lineHeight: 1.6 }}>{post.title}</div>)}

      {meta.chapters.length > 0 && (
        <div style={{ borderTop: `1px solid ${c.line}`, padding: '14px 0' }}>
          <h3 style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 900 }}>الفصول</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {meta.chapters.map((ch) => (
              <button
                key={ch.t}
                className="cq-btn"
                onClick={() => seek(seconds(ch.t))}
                title="شغّل من هنا"
                style={{
                  font: 'inherit',
                  fontSize: 13,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: `1px solid ${c.line}`,
                  background: c.tint,
                  color: c.ink,
                }}
              >
                <span style={{ fontWeight: 900, color: c.brand, direction: 'ltr' }}>{ch.t}</span>
                {ch.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {field(
        'description',
        'الوصف',
        <pre
          style={{
            margin: 0,
            maxHeight: 260,
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            font: 'inherit',
            fontSize: 14,
            lineHeight: 1.8,
            padding: '12px 14px',
            borderRadius: 12,
            border: `1px solid ${c.line}`,
            background: c.bg,
          }}
        >
          {post.description}
        </pre>,
      )}

      {field(
        'tags',
        'التاجز',
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {meta.tags.map((t) => (
            <span key={t} style={{ fontSize: 12.5, padding: '3px 10px', borderRadius: 999, background: c.soft, color: c.ink2 }}>
              {t}
            </span>
          ))}
        </div>,
      )}
    </section>
  )
}

/** السطور المعلّمة اللي لسه ماتقالش عليها «تمام» */
function pendingFlags(check: VoiceCheck, decisions: Record<string, ReviewDecision>) {
  return check.lines.filter((l) => l.issues.length && decisions[l.text] !== 'ok').length
}

const DECISIONS: { key: ReviewDecision; label: string }[] = [
  { key: 'ok', label: 'تمام' },
  { key: 'regen', label: 'إعادة توليد' },
  { key: 'rephrase', label: 'إعادة صياغة' },
]

/** نتيجة فحص النطق للحلقة — السطور المعلّمة بوقتها، وقرارك على كل واحد */
function VoiceCheckBox({
  check,
  decisions,
  decide,
  seek,
}: {
  check: VoiceCheck
  decisions: Record<string, ReviewDecision>
  decide: (text: string, d: ReviewDecision | null) => void
  seek: (t: number) => void
}) {
  const flagged = check.lines.filter((l) => l.issues.length)
  const pending = pendingFlags(check, decisions)
  return (
    <section style={{ ...card, padding: '16px 18px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900, flex: 1 }}>فحص النطق</h2>
        <span style={{ fontSize: 13, fontWeight: 800, color: pending ? c.danger : c.brand }}>
          {pending
            ? `${ar(pending)} سطر محتاج مراجعة`
            : flagged.length
              ? `اتراجع كله ✓ · ${ar(check.lines.length)} سطر`
              : `كله سليم ✓ · ${ar(check.lines.length)} سطر`}
        </span>
      </div>

      {flagged.map((l) => {
        const d = decisions[l.text]
        return (
          <div key={l.text} style={{ borderTop: `1px solid ${c.line}`, marginTop: 12, paddingTop: 12, opacity: d === 'ok' ? 0.55 : 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              {l.t != null && (
                <button className="cq-btn" onClick={() => seek(l.t!)} title="اسمعه" style={{ ...navBtn(false), padding: '4px 10px', direction: 'ltr' }}>
                  ▶ {clock(l.t)}
                </button>
              )}
              {l.issues.map((x, k) => (
                <span key={k} style={{ fontSize: 12, fontWeight: 800, borderRadius: 999, padding: '3px 10px', background: x.kind === 'wrong' ? c.danger : c.soft, color: x.kind === 'wrong' ? c.surface : c.ink2 }}>
                  {ISSUE_LABEL[x.kind]}
                  {x.word ? `: ${x.word}` : ''}
                  {x.heard ? ` ← اتسمعت «${x.heard}»` : ''}
                </span>
              ))}
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.8 }}>
              <div>
                <span style={{ color: c.muted, fontWeight: 700 }}>السكريبت: </span>
                {l.text}
              </div>
              <div>
                <span style={{ color: c.muted, fontWeight: 700 }}>اتسمع: </span>
                {l.heard || '—'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {DECISIONS.map((o) => (
                <button
                  key={o.key}
                  className="cq-btn"
                  aria-pressed={d === o.key}
                  onClick={() => decide(l.text, d === o.key ? null : o.key)}
                  style={{ ...navBtn(false, d === o.key), padding: '5px 12px' }}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}

/** كل الملاحظات مع بعض — ملاحظات عامة، والحلقات اللي عليها ملاحظات، ونسخ الكل */
function AllNotes({ notes, onClose, onSaved }: { notes: Notes; onClose: () => void; onSaved: (code: string, text: string) => void }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [onClose])

  const list = EPISODES.filter((e) => notes[e.code])
  const asText = [
    notes.general?.text ? `ملاحظات عامة:\n${notes.general.text}` : '',
    ...list.map((e) => `${e.code} ${e.title}:\n${notes[e.code].text}`),
  ]
    .filter(Boolean)
    .join('\n\n')

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="كل الملاحظات"
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: `${c.night}88`, display: 'grid', placeItems: 'center', padding: 16, zIndex: 10 }}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ ...card, width: 'min(760px, 100%)', maxHeight: '90vh', overflow: 'auto', padding: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900, flex: 1 }}>كل الملاحظات</h2>
          <button
            className="cq-btn"
            onClick={() => {
              navigator.clipboard?.writeText(asText).then(() => setCopied(true))
            }}
            style={navBtn(!asText, true)}
            disabled={!asText}
          >
            {copied ? 'اتنسخت ✓' : 'نسخ الكل'}
          </button>
          <button className="cq-btn" onClick={onClose} style={navBtn(false)} aria-label="إغلاق">
            إغلاق
          </button>
        </div>
        <div style={{ fontSize: 13.5, color: c.muted, marginBottom: 14, lineHeight: 1.7 }}>
          الملاحظات محفوظة في المشروع نفسه. لما تخلّص، قولّي «اقرا ملاحظات الكورس» وهلاقيها.
        </div>
        <NoteBox code="general" title="ملاحظات عامة على الكورس كله" value={notes.general?.text ?? ''} onSaved={(t) => onSaved('general', t)} rows={4} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
          {list.length === 0 && <div style={{ color: c.muted, fontSize: 14 }}>لسه مافيش ملاحظات على حلقات.</div>}
          {list.map((e) => (
            <div key={e.code} style={{ border: `1px solid ${c.line}`, borderRadius: 12, padding: '12px 14px' }}>
              <div style={{ fontSize: 14, fontWeight: 900 }}>
                {e.code.replace(/\d/g, (d) => ar(Number(d))).replace('.', '٫')} {e.title}
              </div>
              <div style={{ whiteSpace: 'pre-wrap', fontSize: 14.5, lineHeight: 1.8, marginTop: 6, color: c.ink2 }}>{notes[e.code].text}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const card: CSSProperties = {
  background: c.surface,
  borderRadius: 16,
  border: `1px solid ${c.line}`,
  overflow: 'hidden',
  boxShadow: `0 12px 36px ${c.night}10`,
}

function headerBtn(solid: boolean): CSSProperties {
  return {
    appearance: 'none',
    font: 'inherit',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 800,
    borderRadius: 10,
    padding: '9px 16px',
    color: solid ? c.brandDeep : c.mint,
    background: solid ? c.mint : `${c.mint}14`,
    border: `1px solid ${c.mint}55`,
  }
}

function navBtn(disabled: boolean, solid = false): CSSProperties {
  return {
    appearance: 'none',
    font: 'inherit',
    cursor: disabled ? 'default' : 'pointer',
    fontSize: 13.5,
    fontWeight: 800,
    borderRadius: 10,
    padding: '8px 14px',
    border: `1px solid ${solid ? c.brand : c.line}`,
    background: solid ? c.brand : c.surface,
    color: solid ? c.surface : c.brandInk,
    opacity: disabled ? 0.45 : 1,
  }
}

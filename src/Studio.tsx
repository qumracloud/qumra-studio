import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { alpha, c, fontSans } from './brand/tokens.ts'
import logo from './brand/logo.svg?raw'
import { compile } from './engine/compile.ts'
import { DEVICES } from './engine/devices.ts'
import { clamp } from './engine/interp.ts'
import type { Capture, Timeline } from './engine/types.ts'
import type { VoiceManifest } from './engine/voice.ts'
import { Frame } from './Frame.tsx'
import { LESSONS } from './lessons/index.ts'
import { loadCapture, loadFonts, loadVoice, preload } from './shots.ts'
import { useVoice } from './useVoice.ts'

/**
 * صفحة المراجعة.
 *
 * الساعة هنا هي المكان الوحيد اللي بيقرا وقت المتصفح — كل اللي بتعمله
 * إنها بتزوّد `t`. التصدير بيبدّلها بلوب بيعدّ، وعشان كده اللي بتشوفه
 * هنا هو اللي هيطلع في الملف.
 *
 * كل خطوة ليها رقم ثابت، والرقم ده لغة المراجعة: «٤ الزوم تقيل» بدل ما
 * توصف اللحظة بالثواني.
 */
export function Studio() {
  const [id, setId] = useState(() => new URLSearchParams(location.search).get('lesson') ?? LESSONS[0].id)
  const lesson = LESSONS.find((l) => l.id === id) ?? LESSONS[0]

  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('lesson', lesson.id)
    history.replaceState(null, '', url)
  }, [lesson.id])

  /* البيان بيتعاد تحميله لما اللقط يخلص — Vite بيبعت إشارة من السيرفر */
  const [cap, setCap] = useState<Capture | null>(null)
  const [voice, setVoice] = useState<{ id: string; m: VoiceManifest | null } | null>(null)
  const [rev, setRev] = useState(0)
  useEffect(() => {
    let live = true
    loadCapture(lesson.id).then((x) => live && setCap(x))
    loadVoice(lesson.id).then((m) => live && setVoice({ id: lesson.id, m }))
    return () => {
      live = false
    }
  }, [lesson.id, rev])
  useEffect(() => {
    const on = (d: { id: string }) => d.id === lesson.id && setRev((r) => r + 1)
    import.meta.hot?.on('shots', on)
    return () => import.meta.hot?.off('shots', on)
  }, [lesson.id])

  const tl = useMemo(
    () => compile(lesson, cap && cap.lesson === lesson.id ? cap : null, voice?.id === lesson.id ? voice.m : null),
    [lesson, cap, voice],
  )
  useEffect(() => {
    void preload(tl)
    void loadFonts()
  }, [tl])

  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [muted, setMuted] = useState(false)
  useVoice(tl, t, playing, speed, muted)

  const seek = useCallback(
    (v: number) => {
      setPlaying(false)
      setT(clamp(v, 0, tl.duration))
    },
    [tl.duration],
  )

  useEffect(() => {
    setT(0)
    setPlaying(true)
  }, [lesson.id])

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * speed
      last = now
      setT((prev) => (prev + dt < tl.duration ? prev + dt : 0))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, tl.duration])

  /* مسافة تشغيل · الأسهم فريم فريم · الأقواس خطوة خطوة */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && el.getAttribute('type') !== 'range') return
      const jump = (dir: number) => {
        const times = tl.beats.map((b) => b.t0)
        const next = dir > 0 ? times.find((x) => x > t + 0.001) : [...times].reverse().find((x) => x < t - 0.001)
        seek(next ?? (dir > 0 ? tl.duration : 0))
      }
      if (e.code === 'Space') return e.preventDefault(), setPlaying((v) => !v)
      if (e.key === 'ArrowRight') return e.preventDefault(), seek(t + 1 / tl.fps)
      if (e.key === 'ArrowLeft') return e.preventDefault(), seek(t - 1 / tl.fps)
      if (e.key === ']') return jump(1)
      if (e.key === '[') return jump(-1)
      if (e.key === 'Home') return seek(0)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tl, t, seek])

  /* مقاس المعاينة من الصندوق نفسه */
  const boxRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.5)
  useLayoutEffect(() => {
    const el = boxRef.current
    if (!el) return
    const fit = () => setScale(Math.min((el.clientWidth - 48) / tl.w, (el.clientHeight - 48) / tl.h))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [tl.w, tl.h])

  let current = tl.beats[0]
  for (const b of tl.beats) if (b.t0 <= t) current = b

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '300px 1fr',
        height: '100vh',
        fontFamily: fontSans,
        background: c.bg,
        color: c.ink,
        direction: 'rtl',
      }}
    >
      {/* ── الشريط الجانبي ────────────────────────────────────────────── */}
      <aside
        style={{
          background: c.brandDeep,
          color: c.surface,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          backgroundImage: 'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.03) 0 1px, transparent 1px 74px)',
        }}
      >
        <div style={{ padding: '22px 20px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 72, height: 30, color: c.surface }} dangerouslySetInnerHTML={{ __html: logo }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: c.mint, borderInlineStart: `1px solid ${c.mint}4d`, paddingInlineStart: 12 }}>
            استوديو الشروحات
          </span>
        </div>

        <a
          href="/?view=videos"
          style={{
            margin: '0 12px 4px',
            padding: '10px 12px',
            borderRadius: 10,
            background: c.mint,
            color: c.brandDeep,
            fontSize: 13.5,
            fontWeight: 800,
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m10 9 5 3-5 3z" />
          </svg>
          كل الفيديوهات
        </a>

        <Label>الدروس</Label>
        <div style={{ padding: '0 12px', display: 'grid', gap: 4 }}>
          {LESSONS.map((l) => (
            <button
              key={l.id}
              onClick={() => setId(l.id)}
              style={{
                ...btnReset,
                textAlign: 'start',
                padding: '10px 12px',
                borderRadius: 10,
                background: l.id === lesson.id ? `${c.mint}24` : 'transparent',
                border: `1px solid ${l.id === lesson.id ? `${c.mint}55` : 'transparent'}`,
                color: c.surface,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 700 }}>{l.title}</div>
              <div style={{ fontSize: 12, color: c.heroMeta, marginTop: 2 }} dir="ltr">
                {l.id} · {DEVICES[l.device ?? 'laptop'].label}
              </div>
            </button>
          ))}
        </div>

        <Label>الخطوات</Label>
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 12px 16px' }}>
          {tl.beats.map((b) => {
            const on = b === current
            return (
              <button
                key={b.n}
                ref={on ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                onClick={() => seek(b.t0)}
                style={{
                  ...btnReset,
                  display: 'flex',
                  gap: 10,
                  width: '100%',
                  textAlign: 'start',
                  padding: '7px 8px',
                  borderRadius: 8,
                  background: on ? `${c.mint}1f` : 'transparent',
                  color: on ? c.surface : c.heroBody,
                  fontSize: 12.5,
                  lineHeight: 1.6,
                }}
              >
                <span style={{ color: on ? c.mint : c.heroDim, fontWeight: 800, minWidth: 18 }}>{b.n}</span>
                <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{b.label}</span>
                <span dir="ltr" style={{ color: c.heroDim, fontVariantNumeric: 'tabular-nums' }}>
                  {b.t0.toFixed(1)}
                </span>
              </button>
            )
          })}
        </div>
      </aside>

      {/* ── المعاينة ──────────────────────────────────────────────────── */}
      <main style={{ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0 }}>
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '14px 22px',
            background: c.surface,
            borderBottom: `1px solid ${c.line}`,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{lesson.title}</div>
            <CaptureNote tl={tl} cap={cap} />
          </div>
          <JobButton kind="capture" id={lesson.id} label="التقاط من app.qumra.cloud" />
          <JobButton kind="voice" id={lesson.id} label={tl.audio ? 'تحديث الصوت' : 'توليد الصوت'} />
          <JobButton kind="render" id={lesson.id} label="تصدير mp4" solid />
        </header>

        <div ref={boxRef} style={{ flex: 1, minHeight: 0, display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
          <div
            style={{
              width: tl.w * scale,
              height: tl.h * scale,
              borderRadius: 12,
              overflow: 'hidden',
              /* الغلاف المتصغّر أعرض من الصندوق قبل التصغير — في RTL كان
                 بيتعلّق من اليمين ويطلع نصّه بره */
              direction: 'ltr',
              boxShadow: `0 20px 60px ${c.night}33, 0 0 0 1px ${c.line}`,
            }}
          >
            <div style={{ transform: `scale(${scale})`, transformOrigin: '0 0', width: tl.w, height: tl.h }}>
              <Frame tl={tl} t={t} />
            </div>
          </div>
        </div>

        <footer
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '12px 22px 16px',
            background: c.surface,
            borderTop: `1px solid ${c.line}`,
          }}
        >
          <button
            onClick={() => setPlaying((v) => !v)}
            aria-label={playing ? 'إيقاف' : 'تشغيل'}
            style={{
              ...btnReset,
              width: 40,
              height: 40,
              borderRadius: 999,
              background: c.brand,
              color: c.surface,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              {playing ? <path d="M7 5h3v14H7zM14 5h3v14h-3z" /> : <path d="M8 5.5v13a.5.5 0 0 0 .77.42l10-6.5a.5.5 0 0 0 0-.84l-10-6.5A.5.5 0 0 0 8 5.5Z" />}
            </svg>
          </button>
          <span dir="ltr" style={{ fontSize: 13, fontWeight: 700, color: c.ink2, fontVariantNumeric: 'tabular-nums', minWidth: 92 }}>
            {fmt(t)} / {fmt(tl.duration)}
          </span>
          <span style={{ fontSize: 12, fontWeight: 800, color: c.brand, background: c.soft, borderRadius: 999, padding: '3px 10px' }}>
            #{current?.n ?? 0}
          </span>
          <input
            type="range"
            min={0}
            max={tl.duration}
            step={1 / tl.fps}
            value={t}
            onChange={(e) => seek(Number(e.target.value))}
            dir="ltr"
            style={{ flex: 1, accentColor: c.brand }}
            aria-label="الوقت"
          />
          {tl.audio && (
            <button
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
              title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
              style={{ ...btnReset, width: 34, height: 34, borderRadius: 8, display: 'grid', placeItems: 'center', color: muted ? c.muted : c.brand, background: c.soft }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5 6 9H2v6h4l5 4z" />
                {muted ? <path d="m22 9-6 6M16 9l6 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />}
              </svg>
            </button>
          )}
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="السرعة"
            style={{ fontFamily: fontSans, fontSize: 13, border: `1px solid ${c.line}`, borderRadius: 8, padding: '6px 8px', background: c.surface }}
          >
            {[0.25, 0.5, 1, 1.5].map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </footer>
      </main>
    </div>
  )
}

const btnReset = {
  appearance: 'none',
  border: 'none',
  background: 'none',
  font: 'inherit',
  cursor: 'pointer',
} as const

const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`

function Label({ children }: { children: string }) {
  return (
    <div style={{ padding: '18px 24px 8px', fontSize: 11.5, fontWeight: 800, color: c.heroMeta, letterSpacing: 0 }}>{children}</div>
  )
}

/** حالة اللقط تحت العنوان — أهم معلومة قبل ما تصدّر */
function CaptureNote({ tl, cap }: { tl: Timeline; cap: Capture | null }) {
  const tone =
    tl.capture === 'ok' && !tl.missing.length
      ? { fg: c.brand, text: `لُقط ${new Date(cap!.capturedAt).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })} من ${new URL(cap!.base).host}` }
      : tl.capture === 'stale'
        ? { fg: c.danger, text: 'الدرس اتغيّر بعد اللقط — التقط تاني قبل التصدير' }
        : tl.capture === 'none'
          ? { fg: c.muted, text: 'لسه مااتلقطش — اضغط «التقاط» وهيفتح app.qumra.cloud ويصوّر الخطوات' }
          : { fg: c.danger, text: `أهداف مالهاش مستطيل: ${tl.missing.join('، ')}` }
  return (
    <div style={{ fontSize: 12.5, color: tone.fg, marginTop: 3, display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ width: 7, height: 7, borderRadius: 99, background: tone.fg, flexShrink: 0 }} />
      {tone.text} · {fmt(tl.duration)} ·{' '}
      <span style={{ color: tl.audio && !tl.unvoiced ? c.brand : tl.audio ? c.danger : c.muted }}>
        {!tl.audio ? 'صامت' : tl.unvoiced ? `${tl.unvoiced} سطر من غير صوت — حدّث الصوت` : 'بصوت شهاب'}
      </span>
    </div>
  )
}

interface JobState {
  state: 'idle' | 'running' | 'done' | 'failed'
  percent?: number
  error?: string
}

/** زرار بيشغّل السكربت على السيرفر ويتابعه */
function JobButton({ kind, id, label, solid }: { kind: 'capture' | 'render' | 'voice'; id: string; label: string; solid?: boolean }) {
  const [job, setJob] = useState<JobState>({ state: 'idle' })

  useEffect(() => {
    let live = true
    let timer = 0
    const poll = async () => {
      const r = await fetch(`/__job/${kind}/${id}`).then((x) => x.json() as Promise<JobState>).catch(() => null)
      if (!live || !r) return
      setJob(r)
      if (r.state === 'running') timer = window.setTimeout(poll, 700)
    }
    void poll()
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [kind, id, job.state === 'running'])

  const start = async () => {
    await fetch(`/__job/${kind}/${id}`, { method: 'POST' })
    setJob({ state: 'running', percent: 0 })
  }

  const running = job.state === 'running'
  const bg = solid ? c.brand : c.surface
  const fg = solid ? c.surface : c.brandInk

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {job.state === 'failed' && (
        <span title={job.error} style={{ fontSize: 12, color: c.danger, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {job.error || 'وقع'}
        </span>
      )}
      {kind === 'render' && job.state === 'done' && (
        <a href={`/__job/render/${id}/file`} style={{ fontSize: 13, fontWeight: 800, color: c.brand }}>
          تحميل الفيديو ↓
        </a>
      )}
      <button
        onClick={start}
        disabled={running}
        style={{
          ...btnReset,
          position: 'relative',
          overflow: 'hidden',
          padding: '9px 16px',
          borderRadius: 10,
          fontSize: 13.5,
          fontWeight: 800,
          background: bg,
          color: fg,
          border: `1px solid ${solid ? c.brand : c.line}`,
          cursor: running ? 'progress' : 'pointer',
        }}
      >
        {running && (
          <span
            style={{
              position: 'absolute',
              insetBlock: 0,
              insetInlineStart: 0,
              width: `${job.percent ?? 0}%`,
              background: solid ? `${c.mint}${alpha(0.45)}` : c.soft,
            }}
          />
        )}
        <span style={{ position: 'relative' }}>{running ? `${label}… ${job.percent ?? 0}٪` : label}</span>
      </button>
    </div>
  )
}

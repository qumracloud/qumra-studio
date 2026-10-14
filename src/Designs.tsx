import { useEffect, useState, type ReactNode } from 'react'
import { c, fontSans } from './brand/tokens.ts'
import logo from './brand/logo.svg?raw'
import { DESIGN } from './design.ts'
import { fade } from './engine/interp.ts'
import { INTRO, OUTRO } from './engine/timing.ts'
import type { FrameState } from './engine/types.ts'
import { BOOKENDS, type BookendProps } from './layers/bookends.tsx'
import { CAPTIONS } from './layers/captions.tsx'
import { Cursor, Spotlight, Touch, unitFor } from './layers/Overlays.tsx'

/**
 * صفحة المقترحات — كل شكل متعروض متحرّك، أفقي وطولي، جنب الحالي.
 *
 * نفس المكوّنات اللي بتترسم في الفيديو بالظبط، بلقطات حقيقية من الدروس.
 * الساعة هنا بتلفّ في لوب، والمكوّنات نفسها مابتعرفش.
 */

const L = { w: 1920, h: 1080 }
const P = { w: 1080, h: 1920 }

/** لقطات حقيقية من الدرسين — المقاس في فضاء الصفحة × مقياس الإخراج */
const SCENES = {
  landscape: {
    size: L,
    title: 'إضافة منتج جديد',
    kicker: 'خطوتين بس — وأول منتج في متجرك جاهز',
    poster: '/shots/add-product/001.png',
    last: '/shots/add-product/012.png',
    shot: '/shots/add-product/003.png',
    rect: scale({ x: 869, y: 216, w: 465, h: 72.19 }, 4 / 3),
    text: 'اختار «منتج واحد» لو هتكتبه بنفسك',
    sub: 'أو «كتالوج كامل» لو منتجاتك في ملف إكسيل',
    index: 2,
  },
  portrait: {
    size: P,
    title: 'إضافة منتج من الموبايل',
    kicker: 'من الاسم للحفظ — بكل التفاصيل',
    poster: '/shots/add-product-mobile/001.png',
    last: '/shots/add-product-mobile/057.png',
    shot: '/shots/add-product-mobile/039.png',
    rect: scale({ x: 51, y: 421.19, w: 311, h: 44 }, 8 / 3),
    text: 'ولو عليه خصم، اكتب «السعر قبل الخصم»',
    sub: 'بيظهر للعميل مشطوب جنب السعر الجديد',
    index: 13,
  },
}
type Scene = (typeof SCENES)[keyof typeof SCENES]

function scale(r: { x: number; y: number; w: number; h: number }, k: number) {
  return { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k }
}

/** ساعة اللوب — المكان الوحيد هنا اللي بيقرا وقت المتصفح */
function useClock(running: boolean) {
  const [t, setT] = useState(0)
  useEffect(() => {
    if (!running) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      setT((v) => v + (now - last) / 1000)
      last = now
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running])
  return [t, setT] as const
}

export function Designs() {
  const [running, setRunning] = useState(true)
  const [t, setT] = useClock(running)

  return (
    <div style={{ minHeight: '100vh', background: c.bg, color: c.ink, fontFamily: fontSans, direction: 'rtl' }}>
      <header
        style={{
          background: c.brandDeep,
          backgroundImage: 'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 74px)',
          color: c.surface,
          padding: '24px 32px',
          position: 'sticky',
          top: 0,
          zIndex: 5,
        }}
      >
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ width: 80, height: 33 }} dangerouslySetInnerHTML={{ __html: logo }} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>مقترحات الشكل</h1>
            <div style={{ fontSize: 13.5, color: c.heroBody, marginTop: 4 }}>
              الجولة التانية — تنويعات على اللي اخترته، وهو أول واحد في كل قسم للمقارنة
            </div>
          </div>
          <button onClick={() => setT(0)} style={btn(false)}>
            ↺ من الأول
          </button>
          <button onClick={() => setRunning((r) => !r)} style={btn(true)}>
            {running ? '❚❚ إيقاف' : '▶ تشغيل'}
          </button>
          <a href="/" style={{ ...btn(false), textDecoration: 'none' }}>
            ← الاستوديو
          </a>
        </div>
      </header>

      <main style={{ maxWidth: 1400, margin: '0 auto', padding: '28px 32px 64px' }}>
        <Section n="١" title="المقدمة والخاتمة" note="أول تلات ثواني وآخر أربعة في كل فيديو">
          {Object.entries(BOOKENDS).map(([key, b], i) => (
            <Row key={key} label={i === 0 ? 'أ' : `أ${'٢٣٤٥٦'[i - 1]}`} name={b.name} desc={b.desc} active={DESIGN.bookend === key}>
              <Labeled label="المقدمة">
                <Stage size={L} width={420}>
                  <b.C {...bookendAt('intro', t, SCENES.landscape)} />
                </Stage>
              </Labeled>
              <Labeled label="الخاتمة">
                <Stage size={L} width={420}>
                  <b.C {...bookendAt('outro', t, SCENES.landscape)} />
                </Stage>
              </Labeled>
              <Labeled label="طولي">
                <Stage size={P} width={200}>
                  <b.C {...bookendAt('intro', t, SCENES.portrait)} />
                </Stage>
              </Labeled>
              <Labeled label="&nbsp;">
                <Stage size={P} width={200}>
                  <b.C {...bookendAt('outro', t, SCENES.portrait)} />
                </Stage>
              </Labeled>
            </Row>
          ))}
        </Section>

        <Section n="٢" title="الكلام على الشاشة" note="الكابشن اللي بيشرح كل خطوة — على لقطات حقيقية من الدروس">
          {Object.entries(CAPTIONS).map(([key, k], i) => (
            <Row key={key} label={i === 0 ? 'ب' : `ب${'٢٣٤'[i - 1]}`} name={k.name} desc={k.desc} active={DESIGN.caption === key}>
              <Labeled label="أفقي">
                <CaptionScene scene={SCENES.landscape} t={t} width={760} render={(p) => <k.C {...p} />} />
              </Labeled>
              <Labeled label="طولي">
                <CaptionScene scene={SCENES.portrait} t={t} width={240} render={(p) => <k.C {...p} />} />
              </Labeled>
            </Row>
          ))}
        </Section>

        <div style={{ color: c.muted, fontSize: 14, lineHeight: 1.9, marginTop: 8 }}>
          اختار واحد من كل قسم (مثلاً: «أ٣» و«ب٢»)، أو قول تاخد إيه من كل واحد ونخلطهم.
        </div>
      </main>
    </div>
  )
}

/* ── التوقيت ─────────────────────────────────────────────────────────────
   المقدمة بتلفّ كل INTRO+١٫٢ث، والخاتمة كل OUTRO+١ث — فيه وقفة على
   الشكل الأخير قبل ما تعيد. */
function bookendAt(kind: 'intro' | 'outro', t: number, s: Scene): BookendProps {
  const period = kind === 'intro' ? INTRO + 1.2 : OUTRO + 1
  return {
    bookend: { kind, local: t % period, fade: 1 },
    size: s.size,
    title: s.title,
    kicker: s.kicker,
    poster: s.poster,
    last: s.last,
  }
}

function CaptionScene({
  scene,
  t,
  width,
  render,
}: {
  scene: Scene
  t: number
  width: number
  render: (p: { caption: FrameState['caption']; w: number; h: number; spot: FrameState['spot'] }) => ReactNode
}) {
  const { w, h } = scene.size
  const period = 6.5
  const local = (t % period) - 0.5
  const p = fade(local, 0, 5.4, 0.3)
  const caption: FrameState['caption'] =
    p > 0 ? { text: scene.text, sub: scene.sub, p, top: false, local, dur: 5.1, index: scene.index, count: 20 } : null
  const spot = { ...scene.rect, p: 1 }
  const unit = unitFor(w)
  const portrait = h > w
  const cur = { x: scene.rect.x + scene.rect.w * 0.3, y: scene.rect.y + scene.rect.h * 0.55, scale: 1, opacity: 1 }

  return (
    <Stage size={scene.size} width={width}>
      <img src={scene.shot} alt="" style={{ position: 'absolute', inset: 0, width: w, height: h }} />
      <Spotlight spot={spot} unit={unit} />
      {portrait ? <Touch {...cur} size={unit * 2} /> : <Cursor {...cur} size={unit * 1.5} />}
      {render({ caption, w, h, spot })}
    </Stage>
  )
}

/** الكادر بمقاسه الحقيقي، متصغّر على قد الكرت */
function Stage({ size, width, children }: { size: { w: number; h: number }; width: number; children: ReactNode }) {
  const k = width / size.w
  return (
    <div
      style={{
        width,
        height: size.h * k,
        borderRadius: 10,
        overflow: 'hidden',
        boxShadow: `0 10px 30px ${c.night}22`,
        border: `1px solid ${c.line}`,
        direction: 'ltr',
        flexShrink: 0,
      }}
    >
      <div style={{ position: 'relative', width: size.w, height: size.h, transform: `scale(${k})`, transformOrigin: '0 0', overflow: 'hidden', background: c.bg }}>
        {children}
      </div>
    </div>
  )
}

function Section({ n, title, note, children }: { n: string; title: string; note: string; children: ReactNode }) {
  return (
    <section style={{ marginBottom: 44 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 16 }}>
        <span style={{ fontSize: 15, fontWeight: 900, color: c.brand }}>{n}</span>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>{title}</h2>
        <span style={{ fontSize: 14, color: c.muted }}>{note}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>{children}</div>
    </section>
  )
}

function Row({ label, name, desc, active, children }: { label: string; name: string; desc: string; active: boolean; children: ReactNode }) {
  return (
    <div
      style={{
        background: c.surface,
        border: `1.5px solid ${active ? c.brand : c.line}`,
        borderRadius: 16,
        padding: 20,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            display: 'grid',
            placeItems: 'center',
            fontSize: 21,
            fontWeight: 900,
            background: active ? c.brand : c.soft,
            color: active ? c.surface : c.brandInk,
            flexShrink: 0,
          }}
        >
          {label}
        </div>
        <div>
          <span style={{ fontSize: 18, fontWeight: 900 }}>{name}</span>
          {active && <span style={{ marginInlineStart: 10, fontSize: 12.5, fontWeight: 800, color: c.brand }}>● المستخدم دلوقتي</span>}
          <div style={{ fontSize: 13.5, color: c.muted, marginTop: 2 }}>{desc}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-start', flex: 1 }}>{children}</div>
    </div>
  )
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div style={{ fontSize: 12.5, fontWeight: 700, color: c.muted, marginBottom: 6 }} dangerouslySetInnerHTML={{ __html: label }} />
      {children}
    </div>
  )
}

function btn(solid: boolean) {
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
  } as const
}

import type { CSSProperties, ReactNode } from 'react'
import { alpha, c, fontSans } from '../brand/tokens.ts'
import { easeOutQuint } from '../engine/ease.ts'
import { progress } from '../engine/interp.ts'
import type { FrameState } from '../engine/types.ts'

/* ============================================================================
   الكلام على الشاشة.

   كل الأشكال نفس العقد: الكابشن من المحرّك (نصّه، ظهوره `p`، وقته
   المحلي، ورقمه) ومقاس الكادر. ولا واحد بيقرا وقت — الكلمات بتظهر
   من `local`.

   «…» في الكابشن هو اسم زرار أو حقل في اللوحة — بيتميّز دايماً، عشان
   العين تربط الكلام باللي على الشاشة.
   ========================================================================== */

export interface CaptionProps {
  caption: FrameState['caption']
  w: number
  h: number
  spot?: FrameState['spot']
}

type Cap = NonNullable<FrameState['caption']>

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
const arabic = (n: number) => n.toLocaleString('ar-EG')

/** المسافة بين ظهور كلمة واللي بعدها */
const WORD = 0.075

/** «…» ← عنصر مميّز، والباقي نص عادي */
function rich(text: string, mark: (s: string, i: number) => ReactNode) {
  return text.split(/(«[^»]+»)/).map((part, i) => (part.startsWith('«') ? mark(part.slice(1, -1), i) : part))
}

/**
 * النص ← كلمات بالترتيب؛ اسم الزرار بين «» كلمة واحدة مميّزة.
 *
 * اللي لازق في «» من غير مسافة بيتلزق في الكلمة نفسها: «و«المزيد»» كانت
 * بتطلع «و» لوحدها وبعدها مسافة وبعدها «المزيد» — كلمة مكسورة نصّين.
 */
function tokens(text: string) {
  const out: { s: string; hl: boolean; glue?: boolean }[] = []
  for (const part of text.split(/(«[^»]+»)/)) {
    if (!part) continue
    if (part.startsWith('«')) {
      const prev = out[out.length - 1]
      if (prev?.glue) {
        out.pop()
        out.push({ s: prev.s + part.slice(1, -1), hl: true })
      } else out.push({ s: part.slice(1, -1), hl: true })
      continue
    }
    const words = part.split(' ')
    words.forEach((w, i) => {
      if (!w) return
      const last = out[out.length - 1]
      /* أول كلمة لازقة في «» اللي قبلها (زي «».) بتدخل جوّاها */
      if (i === 0 && last?.hl && !part.startsWith(' ')) last.s += w
      else out.push({ s: w, hl: false, glue: i === words.length - 1 && !part.endsWith(' ') })
    })
  }
  return out
}

/** الكلمات بتطلع واحدة ورا التانية من تحت، والمميّزة بشكلها */
function Reveal({ cap, fs, mark }: { cap: Cap; fs: number; mark: CSSProperties }) {
  return (
    <>
      {tokens(cap.text).flatMap((t, i) => {
        const p = easeOutQuint(progress(cap.local, i * WORD, i * WORD + 0.35))
        return [
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: p,
              transform: `translateY(${((1 - p) * fs * 0.35).toFixed(2)}px)`,
              ...(t.hl ? mark : {}),
            }}
          >
            {t.s}
          </span>,
          ' ',
        ]
      })}
    </>
  )
}

/** السطر التاني بيظهر بعد ما الأول يخلص */
const subAt = (cap: Cap) => tokens(cap.text).length * WORD + 0.3

/** مكان الكلام: تحت، أو فوق لو الهدف تحت — وفوق واجهة الريلز في الطولي */
function Place({ cap, w, h, children, style }: { cap: Cap; w: number; h: number; children: ReactNode; style?: CSSProperties }) {
  const portrait = h > w
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: cap.top ? 'flex-start' : 'flex-end',
        paddingBottom: Math.round(h * (portrait ? 0.17 : 0.07)),
        paddingTop: Math.round(h * (portrait ? 0.11 : 0.07)),
        opacity: cap.p,
        pointerEvents: 'none',
        direction: 'rtl',
        fontFamily: fontSans,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

const sizeFor = (w: number, h: number) => Math.round(clamp(w * (h > w ? 0.064 : 0.028), 20, 54))

/** تظليل ناعم من الحافة — بيخلّي الأبيض مقروء على أي لقطة */
const scrim = (cap: Cap, portrait: boolean) =>
  `linear-gradient(${cap.top ? '180deg' : '0deg'}, ${c.night}${alpha(0.78)} 0%, ${c.night}${alpha(0.35)} ${portrait ? 26 : 30}%, transparent ${portrait ? 40 : 48}%)`

const line = (w: number, fs: number, extra = 26): CSSProperties => ({
  textAlign: 'center',
  maxWidth: Math.min(w - fs * 2, fs * extra),
  fontSize: fs,
  fontWeight: 900,
  lineHeight: 1.5,
})

const pill = (fs: number, bg: string, fg: string): CSSProperties => ({
  background: bg,
  color: fg,
  borderRadius: fs * 0.22,
  padding: `0 ${fs * 0.22}px`,
  margin: `0 ${fs * 0.08}px`,
})

/* ── ب. ترجمة ريلز ─────────────────────────────────────────────────────────
   مافيش صندوق: كلام أبيض كبير على تظليل ناعم، بيظهر كلمة كلمة، واسم
   الزرار بخلفية نعناعي زي قلم التحديد. */
function Subtitle({ caption, w, h }: CaptionProps) {
  if (!caption || caption.p <= 0) return null
  const portrait = h > w
  const fs = sizeFor(w, h)
  return (
    <Place cap={caption} w={w} h={h} style={{ background: scrim(caption, portrait) }}>
      <div style={{ ...line(w, fs), color: c.surface, textShadow: `0 ${fs * 0.06}px ${fs * 0.4}px ${c.night}aa` }}>
        <Reveal cap={caption} fs={fs} mark={pill(fs, c.mint, c.brandDeep)} />
      </div>
      {caption.sub && <Sub cap={caption} w={w} fs={fs} color={`${c.surface}d9`} hl={c.mint} shadow />}
    </Place>
  )
}

function Sub({ cap, w, fs, color, hl, shadow }: { cap: Cap; w: number; fs: number; color: string; hl: string; shadow?: boolean }) {
  const at = subAt(cap)
  return (
    <div
      style={{
        textAlign: 'center',
        maxWidth: Math.min(w - fs * 2, fs * 30),
        marginTop: fs * 0.3,
        fontSize: fs * 0.6,
        fontWeight: 600,
        color,
        lineHeight: 1.5,
        opacity: progress(cap.local, at, at + 0.35),
        textShadow: shadow ? `0 1px ${fs * 0.3}px ${c.night}` : undefined,
      }}
    >
      {rich(cap.sub ?? '', (s, i) => (
        <span key={i} style={{ color: hl, fontWeight: 800 }}>
          {s}
        </span>
      ))}
    </div>
  )
}

/* ── ب٢. ريلز بالخطوة ──────────────────────────────────────────────────────
   نفس الترجمة بالظبط، وفوقها شارة صغيرة «الخطوة ٣ من ٨» — المتفرّج
   عارف هو فين ولسه قد إيه. */
function Stepped({ caption, w, h }: CaptionProps) {
  if (!caption || caption.p <= 0) return null
  const portrait = h > w
  const fs = sizeFor(w, h)
  return (
    <Place cap={caption} w={w} h={h} style={{ background: scrim(caption, portrait) }}>
      <div
        style={{
          fontSize: fs * 0.48,
          fontWeight: 800,
          color: c.brandDeep,
          background: c.mint,
          borderRadius: 999,
          padding: `${fs * 0.12}px ${fs * 0.6}px`,
          marginBottom: fs * 0.35,
          opacity: progress(caption.local, 0, 0.25),
        }}
      >
        الخطوة {arabic(caption.index + 1)} من {arabic(caption.count)}
      </div>
      <div style={{ ...line(w, fs), color: c.surface, textShadow: `0 ${fs * 0.06}px ${fs * 0.4}px ${c.night}aa` }}>
        <Reveal cap={caption} fs={fs} mark={pill(fs, c.mint, c.brandDeep)} />
      </div>
      {caption.sub && <Sub cap={caption} w={w} fs={fs} color={`${c.surface}d9`} hl={c.mint} shadow />}
    </Place>
  )
}

/* ── ب٣. كاريوكي — سطر واحد ───────────────────────────────────────────────
   سطر واحد بس على الشاشة، والكلام بيتبدّل مقطع مقطع مع الصوت. جوّه
   المقطع الكلمة اللي بتتقال عليها نعناعي، واللي اتقال أبيض، واللي
   جاي باهت.

   الكابشن والسطر التاني بيتقالوا ورا بعض في الصوت، فهنا ماشيين ورا بعض
   برضه — بس كل واحد بمقاطعه، عشان مقطع مايبدأش في جملة ويخلص في التانية.

   الكلمات بتتوزّع على مدّة الكابشن بطولها بالحروف. مع الصوت المدّة دي
   مقاسة من الأداء نفسه، فالتوزيع بيقرب من النطق. */

/** الوقفة اللي في آخر الكابشن — الكلام بيخلص قبلها */
const KARAOKE_HOLD = 0.45

/** كلمات ← مقاطع سطر واحد، متوازنة بدل ما آخر مقطع يطلع كلمة يتيمة */
function chunksOf(words: { s: string; hl: boolean }[], maxWords: number, maxChars: number) {
  const len = (ws: { s: string }[]) => ws.reduce((n, x) => n + x.s.length + 1, 0)
  const n = Math.max(Math.ceil(words.length / maxWords), Math.ceil(len(words) / maxChars), 1)
  const target = len(words) / n
  const out: (typeof words)[] = [[]]
  let acc = 0
  for (const wd of words) {
    const cur = out[out.length - 1]
    const due = out.length < n && acc + (wd.s.length + 1) / 2 > target * out.length
    if (cur.length && (due || cur.length >= maxWords)) out.push([])
    out[out.length - 1].push(wd)
    acc += wd.s.length + 1
  }
  return out
}

function Karaoke({ caption, w, h }: CaptionProps) {
  if (!caption || caption.p <= 0) return null
  const portrait = h > w
  const fs = sizeFor(w, h)
  const maxW = Math.min(w - fs * 2, fs * 26)
  const [maxWords, maxChars] = portrait ? [4, 22] : [7, 40]

  const parts = [caption.text, caption.sub].filter(Boolean) as string[]
  const chunks = parts.flatMap((t) => chunksOf(tokens(t), maxWords, maxChars))

  /* توقيت كل كلمة بنسبة طولها من وقت الكلام */
  const all = chunks.flat()
  const total = all.reduce((n, x) => n + x.s.length + 1, 0)
  const speak = Math.max(0.6, caption.dur - KARAOKE_HOLD)
  let at = 0
  const timed = chunks.map((ch) =>
    ch.map((wd) => {
      const start = at
      at += ((wd.s.length + 1) / total) * speak
      return { ...wd, start, end: at }
    }),
  )
  let ci = 0
  for (let i = 0; i < timed.length; i++) if (caption.local >= timed[i][0].start) ci = i
  const chunk = timed[ci]
  const enter = easeOutQuint(progress(caption.local, chunk[0].start, chunk[0].start + 0.22))

  /* سطر واحد مهما حصل: لو المقطع أعرض من المساحة، الخط بيصغر */
  const est = chunk.reduce((n, x) => n + x.s.length + 1, 0) * fs * 0.56
  const size = est > maxW ? fs * (maxW / est) : fs

  return (
    <Place cap={caption} w={w} h={h} style={{ background: scrim(caption, portrait) }}>
      <div
        key={ci}
        style={{
          ...line(w, size),
          whiteSpace: 'nowrap',
          opacity: ci === 0 ? 1 : enter,
          transform: `translateY(${((ci === 0 ? 0 : 1 - enter) * size * 0.3).toFixed(2)}px)`,
          textShadow: `0 ${size * 0.06}px ${size * 0.4}px ${c.night}aa`,
        }}
      >
        {chunk.flatMap((t, i) => {
          const now = caption.local >= t.start && caption.local < t.end
          const said = caption.local >= t.end
          return [
            <span
              key={i}
              style={{
                display: 'inline-block',
                color: now ? c.brandDeep : t.hl ? c.mint : c.surface,
                background: now ? c.mint : 'transparent',
                borderRadius: size * 0.22,
                padding: `0 ${size * 0.18}px`,
                margin: `0 ${size * 0.03}px`,
                opacity: now || said ? 1 : 0.5,
                textShadow: now ? 'none' : undefined,
              }}
            >
              {t.s}
            </span>,
            ' ',
          ]
        })}
      </div>
    </Place>
  )
}

/* ── ب٤. شريط فاتح ─────────────────────────────────────────────────────────
   نفس الكلام كلمة كلمة، بس على شريط أبيض شبه شفاف بدل التظليل الغامق —
   بيكمّل المقدمة الفاتحة، واللقطة ماتغمقش. */
function Glass({ caption, w, h }: CaptionProps) {
  if (!caption || caption.p <= 0) return null
  const fs = sizeFor(w, h) * 0.9
  return (
    <Place cap={caption} w={w} h={h}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          maxWidth: w - fs * 2,
          padding: `${fs * 0.55}px ${fs * 1.1}px`,
          borderRadius: fs * 0.7,
          background: `${c.surface}e8`,
          backdropFilter: `blur(${fs * 0.5}px)`,
          border: `1px solid ${c.line}`,
          borderBottom: `${Math.max(3, fs * 0.12)}px solid ${c.mint}`,
          boxShadow: `0 ${fs * 0.5}px ${fs * 1.6}px ${c.brandDeep}33`,
        }}
      >
        <div style={{ ...line(w, fs, 28), color: c.ink }}>
          <Reveal cap={caption} fs={fs} mark={pill(fs, c.brand, c.surface)} />
        </div>
        {caption.sub && <Sub cap={caption} w={w} fs={fs} color={c.muted} hl={c.brand} />}
      </div>
    </Place>
  )
}

export const CAPTIONS = {
  subtitle: { name: 'ترجمة ريلز', desc: 'اللي اخترته — كلام أبيض كبير كلمة كلمة، واسم الزرار متحدّد', C: Subtitle },
  stepped: { name: 'ريلز بالخطوة', desc: 'نفس الترجمة، وفوقها «الخطوة ٣ من ٨»', C: Stepped },
  karaoke: { name: 'كاريوكي — سطر واحد', desc: 'سطر واحد بيتبدّل مع الكلام، والكلمة اللي بتتقال عليها نعناعي', C: Karaoke },
  glass: { name: 'شريط فاتح', desc: 'نفس الكلمة كلمة على شريط أبيض — بيكمّل المقدمة الفاتحة', C: Glass },
} as const

export type CaptionStyle = keyof typeof CAPTIONS

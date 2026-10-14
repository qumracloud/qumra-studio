import type { CSSProperties, ReactNode } from 'react'
import { alpha, c, fontSans } from '../brand/tokens.ts'
import logo from '../brand/logo.svg?raw'
import { easeInOutCubic, easeOutCubic, easeOutQuint, outBack } from '../engine/ease.ts'
import { clamp, interpolate, lerp, progress } from '../engine/interp.ts'
import { UiBell, UiCheck, UiSearch, UiUser } from '../icons/index.ts'
import { Icon } from '../layers/Scene.tsx'
import type { ReelProps } from './registry.ts'

/* ============================================================================
   ريل «يعني إيه بكسل؟» — سبع مشاهد متصمّمة.

   كلها على تيل الهوية، والنص فوق في التلت الأول، والنص التاني من تحت
   سايب مكان الكاريوكي وواجهة الريلز. كل حركة من `local` (من أول المشهد)
   أو `since[i]` (من لحظة العنصر) — مافيش ولا CSS animation.

   البرتقاني في السكريبت = `c.amber` بتاع الهوية (نفس لون زرار «إضافة منتج»).
   ========================================================================== */

const pop = outBack(1.8)
const ease = (p: number) => easeOutCubic(clamp(p, 0, 1))

/** نص كبير بيطلع من تحت قناع */
function Headline({ u, p, children, size = 7.2, color = c.surface, style }: { u: number; p: number; children: ReactNode; size?: number; color?: string; style?: CSSProperties }) {
  const e = easeOutQuint(clamp(p, 0, 1))
  return (
    <div style={{ overflow: 'hidden', paddingBottom: u * 2, ...style }}>
      <div
        style={{
          fontSize: u * size,
          fontWeight: 900,
          color,
          lineHeight: 1.3,
          textAlign: 'center',
          transform: `translateY(${((1 - e) * u * size).toFixed(2)}px)`,
          opacity: e,
        }}
      >
        {children}
      </div>
    </div>
  )
}

/** شخص — `ui-user` من أيقونات قُمرة، مليان باللون */
function Person({ size, color }: { size: number; color: string }) {
  return <UiUser size={size} label="" style={{ display: 'block', color }} />
}

const shell = (children: ReactNode): ReactNode => (
  <div style={{ position: 'absolute', inset: 0, fontFamily: fontSans, direction: 'rtl', overflow: 'hidden' }}>{children}</div>
)

const abs = (x: number, y: number, extra: CSSProperties = {}): CSSProperties => ({
  position: 'absolute',
  left: x,
  top: y,
  ...extra,
})

const ar = (n: number) => Math.round(n).toLocaleString('ar-EG')

/* ── ١. الهوك ────────────────────────────────────────────────────────────
   أول تلات ثواني لازم توقّف الصباع وهو بيقلّب: رقم فلوس كبير، وجملة
   بتخبط في الشاشة («إعلانك ده شغّال بجد؟»)، وبعدين الرقم بيتحرق قدام
   عينك («ولا بيحرق فلوسك؟») والشاشة بتهتز. بعدها المشكلة (ناس داخلة
   وخارجة)، وبعدين الوعد: «البكسل — وفي دقيقة هتفهمه». */
/** جملة بتخبط: بتيجي كبيرة وبتقع مكانها، والكادر بيتهز ثانية */
function Slam({ u, s, children, color = c.surface, size = 8.6 }: { u: number; s: number; children: ReactNode; color?: string; size?: number }) {
  if (s < 0) return null
  const p = clamp(s / 0.22, 0, 1)
  return (
    <div
      style={{
        fontSize: u * size,
        fontWeight: 900,
        color,
        lineHeight: 1.25,
        textAlign: 'center',
        opacity: p,
        transform: `scale(${lerp(1.7, 1, easeOutCubic(p)).toFixed(3)})`,
        textShadow: `0 ${u}px ${u * 4}px ${c.night}aa`,
      }}
    >
      {children}
    </div>
  )
}

const shakeOf = (s: number, u: number) => (s > 0.18 && s < 0.55 ? Math.sin(s * 95) * u * 1.1 * (1 - (s - 0.18) / 0.37) : 0)

function Hook({ u, w, h, local, reveal, since }: ReelProps) {
  const s0 = since[0] ?? -1
  const s1 = since[1] ?? -1
  const s2 = since[2] ?? -1
  const s3 = since[3] ?? -1
  const shake = shakeOf(s0, u) + shakeOf(s1, u)
  /* الفلوس: ثابتة لحد «بيحرق»، وبعدها بتخلص في تانية ونص */
  const burn = ease(clamp(s1 / 1.5, 0, 1))
  const money = Math.round(5000 * (1 - burn) / 10) * 10
  const out = ease(clamp(s2 / 0.5, 0, 1))
  const red = burn > 0 ? 0.25 + Math.abs(Math.sin(local * 9)) * 0.25 * (1 - out) : 0
  const q = reveal[3] ?? 0
  return shell(
    <div style={{ position: 'absolute', inset: 0, transform: `translate(${shake.toFixed(2)}px, ${(shake * 0.5).toFixed(2)}px)` }}>
      {/* وهج أحمر وهي بتتحرق */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(70% 50% at 50% 42%, ${c.danger}${alpha(red)}, transparent 70%)` }} />

      {/* الجمل اللي بتخبط */}
      <div style={abs(0, h * 0.1, { width: w, padding: `0 ${u * 5}px`, boxSizing: 'border-box', opacity: 1 - out, transform: `translateY(${(-out * h * 0.08).toFixed(2)}px)` })}>
        <Slam u={u} s={s0}>إعلانك ده شغّال بجد؟</Slam>
        <div style={{ height: u * 3 }} />
        <Slam u={u} s={s1} color={c.amber} size={9.4}>
          ولا بيحرق فلوسك؟
        </Slam>
      </div>

      {/* الفلوس */}
      <div
        style={abs(0, h * 0.4, {
          width: w,
          textAlign: 'center',
          opacity: ease(clamp(local / 0.25, 0, 1)) * (1 - out),
          transform: `scale(${(lerp(0.6, 1, pop(clamp(local / 0.4, 0, 1))) * (1 - out * 0.4)).toFixed(3)})`,
        })}
      >
        <div
          style={{
            fontSize: u * 19,
            fontWeight: 900,
            color: burn > 0 ? (burn > 0.85 ? c.danger : c.amber) : c.mint,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: -u * 0.2,
            textShadow: `0 0 ${u * 6}px ${burn > 0 ? c.danger : c.mint}66`,
          }}
        >
          {/* ٠ في الأرقام العربي نقطة — والفلوس خلصت، فبتتكتب */}
          {money > 0 ? ar(money) : 'صفر'}
        </div>
        <div style={{ fontSize: u * 5, fontWeight: 800, color: c.heroBody, marginTop: -u * 2 }}>جنيه على الإعلان</div>
      </div>

      {/* المشكلة: ناس داخلة وخارجة */}
      <div style={abs(0, h * 0.12, { width: w, padding: `0 ${u * 6}px`, boxSizing: 'border-box', opacity: (s2 > 0 ? 1 : 0) * (1 - q) })}>
        <Headline u={u} p={clamp(s2 / 0.6, 0, 1)} size={8}>
          جالك زوار..
          <br />
          <span style={{ color: c.amber }}>بس مين اشترى؟</span>
        </Headline>
      </div>
      {s2 > 0 &&
        Array.from({ length: 7 }, (_, i) => {
          const t0 = i * 0.28
          const p = clamp((s2 - t0) / 2.2, 0, 1)
          if (p <= 0 || p >= 1) return null
          const x = lerp(-u * 12, w + u * 2, easeInOutCubic(p))
          const op = Math.min(1, p * 6) * Math.min(1, (1 - p) * 4)
          return (
            <div key={i} style={abs(x, h * 0.44 + (i % 3) * u * 7, { opacity: op * (1 - q) })}>
              <Person size={u * 11} color={i === 3 ? c.amber : `${c.heroBody}cc`} />
            </div>
          )
        })}

      {/* الوعد */}
      {s3 > 0 && (
        <div style={abs(0, h * 0.26, { width: w, textAlign: 'center' })}>
          <div style={{ fontSize: u * 5.4, fontWeight: 800, color: c.heroBody, opacity: ease(q) }}>الحل سطر كود واحد</div>
          <div
            style={{
              fontSize: u * 19,
              fontWeight: 900,
              color: c.mint,
              opacity: ease(q),
              transform: `scale(${(0.6 + pop(clamp(q, 0, 1)) * 0.4).toFixed(4)})`,
              textShadow: `0 0 ${u * 8}px ${c.mint}88`,
            }}
          >
            البكسل
          </div>
          <div style={{ fontSize: u * 4.6, fontWeight: 800, color: c.amber, opacity: ease(clamp((s3 - 0.8) / 0.4, 0, 1)) }}>وفي دقيقة هتفهمه</div>
        </div>
      )}
    </div>,
  )
}

/* ── ٢. يعني إيه بكسل ────────────────────────────────────────────────────
   سطر كود بينزل جوّه نافذة موقع، ونقطة منوّرة بتتبع الزائر بين أربع
   صفحات بخط منقّط، وفي الآخر البيانات بتطير لمنصة الإعلانات. */
const STEPS = [
  { icon: 'monitor' as const, text: 'دخل صفحة' },
  { icon: 'package' as const, text: 'شاف منتج' },
  { icon: 'cart' as const, text: 'ضاف للسلة' },
  { icon: 'card' as const, text: 'اشترى' },
]

function What({ u, w, h, local, reveal, since }: ReelProps) {
  const ww = w * 0.86
  const wx = (w - ww) / 2
  const wy = h * 0.27
  const wh = h * 0.32
  const code = ease(progress(local, 0.1, 0.9))
  const drop = easeOutQuint(clamp((since[0] ?? -1) / 0.8, 0, 1))
  /* النقطة رايحة لآخر خطوة ظهرت */
  const step = [1, 2, 3, 4].reduce((a, i) => ((reveal[i] ?? 0) > 0 ? i - 1 + ease(reveal[i]) : a), -1)
  const slot = (i: number) => wx + ww - (ww / 4) * (i + 0.5)
  const dotX = step < 0 ? slot(0) : lerp(slot(Math.floor(step)), slot(Math.min(3, Math.ceil(step))), step - Math.floor(step))
  const send = reveal[5] ?? 0
  return shell(
    <>
      <div style={abs(0, h * 0.07, { width: w })}>
        <Headline u={u} p={progress(local, 0, 0.6)}>
          البكسل = <span style={{ color: c.mint }}>سطر كود صغير</span>
        </Headline>
      </div>

      {/* سطر الكود — بيتكتب فوق وبعدين بينزل جوّه الموقع */}
      <div
        style={abs(w / 2 - u * 34, lerp(h * 0.18, wy + u * 9, drop), {
          width: u * 68,
          direction: 'ltr',
          fontFamily: 'ui-monospace, Menlo, monospace',
          fontSize: u * 3.4,
          color: c.mint,
          background: c.brand900,
          border: `1px solid ${c.mint}55`,
          borderRadius: u * 1.6,
          padding: `${u * 1.4}px ${u * 2}px`,
          opacity: code * (1 - drop * 0.15),
          transform: `scale(${lerp(1, 0.8, drop).toFixed(3)})`,
          zIndex: 2,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        })}
      >
        {"<script>pixel('init')</script>".slice(0, Math.round(31 * code))}
      </div>

      {/* نافذة الموقع */}
      <div
        style={abs(wx, wy, {
          width: ww,
          height: wh,
          borderRadius: u * 2.6,
          background: c.surface,
          boxShadow: `0 ${u * 3}px ${u * 8}px ${c.night}66`,
          overflow: 'hidden',
          opacity: ease(progress(local, 0.2, 0.7)),
        })}
      >
        <div style={{ height: u * 6, background: c.soft, display: 'flex', gap: u, alignItems: 'center', padding: `0 ${u * 2}px`, direction: 'ltr' }}>
          {[c.danger, c.amber, c.mint].map((k) => (
            <span key={k} style={{ width: u * 1.6, height: u * 1.6, borderRadius: 999, background: k }} />
          ))}
        </div>
      </div>

      {/* الخطوات جوّه الموقع والخط المنقّط بينها */}
      <svg width={w} height={h} style={abs(0, 0, { overflow: 'visible' })}>
        <line x1={slot(0)} x2={slot(3)} y1={wy + wh * 0.62} y2={wy + wh * 0.62} stroke={`${c.brand}`} strokeWidth={u * 0.5} strokeDasharray={`${u} ${u * 1.2}`} opacity={0.5} />
      </svg>
      {STEPS.map((s, i) => {
        const p = reveal[i + 1] ?? 0
        return (
          <div key={i} style={abs(slot(i) - u * 8, wy + wh * 0.62 - u * 8, { width: u * 16, textAlign: 'center' })}>
            <div
              style={{
                width: u * 11,
                height: u * 11,
                margin: '0 auto',
                borderRadius: 999,
                background: p > 0 ? c.tint : c.bg,
                border: `${u * 0.4}px solid ${p > 0 ? c.brand : c.line}`,
                display: 'grid',
                placeItems: 'center',
                transform: `scale(${(0.8 + pop(clamp(p, 0, 1)) * 0.2).toFixed(4)})`,
              }}
            >
              <Icon name={s.icon} size={u * 5.4} color={p > 0 ? c.brand : c.muted2} mono={!(p > 0)} />
            </div>
          </div>
        )
      })}
      {step >= 0 && (
        <div
          style={abs(dotX - u * 2, wy + wh * 0.62 - u * 9.5, {
            width: u * 4,
            height: u * 4,
            borderRadius: 999,
            background: c.amber,
            boxShadow: `0 0 ${u * 3}px ${c.amber}, 0 0 ${u * 7}px ${c.amber}88`,
            opacity: 1 - send,
          })}
        />
      )}

      {/* الكلام: دخل صفحة ← شاف منتج ← … */}
      <div style={abs(0, wy + wh + u * 5, { width: w, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: u * 1.6, padding: `0 ${u * 4}px`, boxSizing: 'border-box' })}>
        {STEPS.map((s, i) => {
          const p = ease(reveal[i + 1] ?? 0)
          return (
            <span key={i} style={{ fontSize: u * 4.4, fontWeight: 800, color: c.surface, opacity: p, transform: `translateY(${((1 - p) * u * 2).toFixed(2)}px)`, display: 'inline-flex', gap: u * 1.6 }}>
              {s.text}
              {i < 3 && <span style={{ color: c.mint }}>←</span>}
            </span>
          )
        })}
      </div>

      {/* البيانات بتطير لمنصة الإعلانات */}
      {send > 0 && (
        <>
          {[0, 1, 2].map((k) => {
            const p = ease(clamp(((since[5] ?? 0) - k * 0.15) / 0.9, 0, 1))
            return (
              <span
                key={k}
                style={abs(w / 2 - u * 1.5, lerp(wy, h * 0.2, p), {
                  width: u * 3,
                  height: u * 3,
                  borderRadius: u * 0.6,
                  background: c.mint,
                  opacity: p > 0 && p < 1 ? 1 : 0,
                })}
              />
            )
          })}
          <div
            style={abs(w / 2 - u * 26, h * 0.17, {
              width: u * 52,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: u * 2,
              background: c.amber,
              color: c.brandDeep,
              borderRadius: 999,
              padding: `${u * 2}px 0`,
              fontSize: u * 4.4,
              fontWeight: 900,
              transform: `scale(${pop(clamp(send, 0, 1)).toFixed(4)})`,
            })}
          >
            <Icon name="megaphone" size={u * 5} color={c.brandDeep} stroke={2.2} />
            منصة الإعلانات
          </div>
        </>
      )}
    </>,
  )
}

/* ── ٣. بيعمل إيه ────────────────────────────────────────────────────────
   تلات كروت بتنزلق ورا بعض: عدّاد بيعدّ، وزائر ماشي والإعلان بيرجّعه،
   وشخص برتقاني والناس حواليه بتتلوّن زيّه. */
function Uses({ u, w, h, local, reveal, since }: ReelProps) {
  const cardW = w * 0.88
  const cardH = h * 0.19
  const x0 = (w - cardW) / 2
  const ys = [h * 0.15, h * 0.37, h * 0.59]
  const titles = ['قياس النتائج', 'ريتارجتنج', 'جمهور شبه عملائك']
  const subs = ['كل إعلان جاب كام عميل', 'رجّع اللي دخل ومشتراش', 'Lookalike']
  return shell(
    <>
      <div style={abs(0, h * 0.045, { width: w })}>
        <Headline u={u} p={progress(local, 0, 0.6)} size={6}>
          بالمعلومات دي تقدر:
        </Headline>
      </div>
      {ys.map((y, i) => {
        const p = easeOutQuint(clamp(reveal[i] ?? 0, 0, 1))
        const s = since[i] ?? -1
        return (
          <div
            key={i}
            style={abs(x0 + (1 - p) * w, y, {
              width: cardW,
              height: cardH,
              boxSizing: 'border-box',
              borderRadius: u * 3,
              background: `${c.surface}${alpha(0.07)}`,
              border: `1px solid ${c.mint}44`,
              display: 'flex',
              alignItems: 'center',
              gap: u * 3,
              padding: `0 ${u * 4}px`,
              opacity: p,
            })}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: u * 5.2, fontWeight: 900, color: c.surface }}>{titles[i]}</div>
              <div style={{ fontSize: u * 3.4, color: c.heroBody, marginTop: u, direction: i === 2 ? 'ltr' : 'rtl', textAlign: 'right' }}>{subs[i]}</div>
            </div>
            <div style={{ width: cardW * 0.42, height: cardH * 0.8, position: 'relative', direction: 'ltr' }}>{usesArt(i, u, cardW * 0.42, cardH * 0.8, s)}</div>
          </div>
        )
      })}
    </>,
  )
}

function usesArt(i: number, u: number, aw: number, ah: number, s: number): ReactNode {
  if (i === 0) {
    const n = 1250 * ease(clamp(s / 1.8, 0, 1))
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: u * 2 }}>
        <Icon name="megaphone" size={u * 8} color={c.amber} />
        <span style={{ fontSize: u * 8, fontWeight: 900, color: c.mint, fontVariantNumeric: 'tabular-nums' }}>{ar(n)}</span>
      </div>
    )
  }
  if (i === 1) {
    /* بيبعد عن المتجر، الإعلان بيلحقه، ويرجع */
    const away = ease(clamp(s / 0.8, 0, 1)) - ease(clamp((s - 1.6) / 0.8, 0, 1))
    const ad = clamp((s - 0.8) / 0.7, 0, 1)
    const px = lerp(aw * 0.28, aw * 0.78, away)
    return (
      <>
        <div style={abs(0, ah / 2 - u * 5)}>
          <Icon name="store" size={u * 10} color={c.mint} />
        </div>
        <div style={abs(px, ah / 2 - u * 4.5)}>
          <Person size={u * 9} color={c.heroBody} />
        </div>
        {ad > 0 && ad < 1 + 0.001 && (
          <div
            style={abs(lerp(-u * 6, px - u * 1, ease(ad)), lerp(-u * 2, ah / 2 - u * 8, ease(ad)), {
              width: u * 7,
              height: u * 5,
              borderRadius: u,
              background: c.amber,
              display: 'grid',
              placeItems: 'center',
              opacity: 1 - clamp((s - 1.8) / 0.5, 0, 1),
            })}
          >
            <Icon name="megaphone" size={u * 3.6} color={c.brandDeep} stroke={2.2} />
          </div>
        )}
      </>
    )
  }
  /* واحد برتقاني في النص، والرمادي حواليه بيتلوّن واحد واحد */
  const ring = 7
  const r = Math.min(aw, ah) * 0.38
  return (
    <>
      {Array.from({ length: ring }, (_, k) => {
        const a = (k / ring) * Math.PI * 2 - Math.PI / 2
        const on = s > 0.5 + k * 0.22
        return (
          <div key={k} style={abs(aw / 2 + Math.cos(a) * r - u * 2.6, ah / 2 + Math.sin(a) * r - u * 2.6)}>
            <Person size={u * 5.2} color={on ? c.amber : `${c.heroBody}66`} />
          </div>
        )
      })}
      <div style={abs(aw / 2 - u * 4, ah / 2 - u * 4)}>
        <Person size={u * 8} color={c.amber} />
      </div>
    </>
  )
}

/* ── ٤. مين يستخدمه ──────────────────────────────────────────────────────
   سلايدر «إعلانات مدفوعة» من OFF لـON، وأربع أيقونات بتطلع وتنوّر. */
const WHO = [
  { icon: 'store' as const, text: 'متجر إلكتروني' },
  { icon: 'users' as const, text: 'صاحب خدمة' },
  { icon: 'megaphone' as const, text: 'مسوّق' },
  { icon: 'monitor' as const, text: 'موقع ليدز' },
]

function Who({ u, w, h, local, reveal }: ReelProps) {
  const on = ease(reveal[0] ?? 0)
  const at = (i: number) => (i < 2 ? reveal[i + 1] : reveal[3]) ?? 0
  return shell(
    <>
      <div style={abs(0, h * 0.06, { width: w })}>
        <Headline u={u} p={progress(local, 0, 0.6)}>
          بتعلن؟ يبقى <span style={{ color: c.mint }}>محتاجه</span>
        </Headline>
      </div>
      {/* السلايدر */}
      <div style={abs(w / 2 - u * 30, h * 0.2, { width: u * 60, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: u * 3 })}>
        <span style={{ fontSize: u * 4.4, fontWeight: 800, color: c.surface }}>إعلانات مدفوعة</span>
        <div
          style={{
            width: u * 16,
            height: u * 8,
            borderRadius: 999,
            background: on > 0.5 ? c.mint : `${c.surface}33`,
            position: 'relative',
            direction: 'ltr',
            boxShadow: on > 0.5 ? `0 0 ${u * 4}px ${c.mint}88` : 'none',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: u,
              left: lerp(u, u * 9, on),
              width: u * 6,
              height: u * 6,
              borderRadius: 999,
              background: c.surface,
            }}
          />
        </div>
        <span style={{ fontSize: u * 3.6, fontWeight: 900, color: on > 0.5 ? c.mint : c.heroBody, direction: 'ltr' }}>{on > 0.5 ? 'ON' : 'OFF'}</span>
      </div>
      {/* الأيقونات */}
      <div style={abs(0, h * 0.32, { width: w, display: 'grid', gridTemplateColumns: '1fr 1fr', rowGap: u * 6, padding: `0 ${u * 10}px`, boxSizing: 'border-box' })}>
        {WHO.map((x, i) => {
          const p = at(i)
          const glow = on > 0.5 && p > 0.5
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: u * 2, opacity: Math.min(1, p * 2) }}>
              <div
                style={{
                  width: u * 18,
                  height: u * 18,
                  borderRadius: 999,
                  display: 'grid',
                  placeItems: 'center',
                  background: glow ? `${c.mint}26` : `${c.surface}10`,
                  border: `${u * 0.5}px solid ${glow ? c.mint : `${c.surface}33`}`,
                  boxShadow: glow ? `0 0 ${u * 5}px ${c.mint}77` : 'none',
                  transform: `scale(${pop(clamp(p, 0, 1)).toFixed(4)})`,
                }}
              >
                <Icon name={x.icon} size={u * 9} color={glow ? c.mint : c.heroBody} mono={!glow} />
              </div>
              <span style={{ fontSize: u * 4, fontWeight: 800, color: c.surface }}>{x.text}</span>
            </div>
          )
        })}
      </div>
      <div style={abs(0, h * 0.72, { width: w, opacity: ease(reveal[4] ?? 0), padding: `0 ${u * 6}px`, boxSizing: 'border-box' })}>
        <div style={{ fontSize: u * 3.8, color: c.heroBody, textAlign: 'center', lineHeight: 1.6 }}>
          مش بتعلن؟ <b style={{ color: c.amber }}>ركّبه بدري</b> عشان الداتا تتجمع
        </div>
      </div>
    </>,
  )
}

/* ── ٥. مين بيقدّمه ──────────────────────────────────────────────────────
   ختم «مجاني» بيدق، وأربع كروت بتلف وتستقر. أسامي المنصات كلام، مش
   لوجوهاتها. */
const PLATFORMS = ['Meta Pixel', 'TikTok Pixel', 'Snap Pixel', 'Google Tag']

function Platforms({ u, w, h, local, reveal, since }: ReelProps) {
  const st = since[0] ?? -1
  const stamp = clamp(st / 0.25, 0, 1)
  const shake = st > 0.25 && st < 0.6 ? Math.sin(st * 90) * u * 0.8 * (1 - (st - 0.25) / 0.35) : 0
  return shell(
    <div style={{ position: 'absolute', inset: 0, transform: `translate(${shake.toFixed(2)}px, ${(shake * 0.6).toFixed(2)}px)` }}>
      <div style={abs(0, h * 0.06, { width: w })}>
        <Headline u={u} p={progress(local, 0, 0.6)} size={6.4}>
          من منصة الإعلانات نفسها
        </Headline>
      </div>
      {/* الختم */}
      <div
        style={abs(w / 2 - u * 30, h * 0.16, {
          width: u * 60,
          textAlign: 'center',
          fontSize: u * 10,
          fontWeight: 900,
          color: c.amber,
          border: `${u * 1}px solid ${c.amber}`,
          borderRadius: u * 3,
          padding: `${u}px 0`,
          transform: `rotate(-6deg) scale(${lerp(2.4, 1, ease(stamp)).toFixed(3)})`,
          opacity: stamp,
        })}
      >
        مجاني ١٠٠٪
      </div>
      {/* الكروت */}
      <div style={abs(0, h * 0.34, { width: w, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: u * 3, padding: `0 ${u * 6}px`, boxSizing: 'border-box', perspective: u * 200 })}>
        {PLATFORMS.map((name, i) => {
          const p = ease(reveal[i + 1] ?? 0)
          return (
            <div
              key={name}
              style={{
                height: u * 22,
                borderRadius: u * 3,
                background: c.surface,
                display: 'grid',
                placeItems: 'center',
                transform: `rotateY(${((1 - p) * 90).toFixed(2)}deg)`,
                opacity: p > 0 ? 1 : 0,
                boxShadow: `0 ${u * 2}px ${u * 5}px ${c.night}55`,
              }}
            >
              <span style={{ direction: 'ltr', fontSize: u * 5, fontWeight: 900, color: c.brandDeep }}>{name}</span>
            </div>
          )
        })}
      </div>
      <div style={abs(0, h * 0.68, { width: w, opacity: ease(reveal[5] ?? 0), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: u * 2 })}>
        <div style={{ fontSize: u * 4.2, color: c.surface, fontWeight: 800 }}>
          بتحط الـ <span style={{ direction: 'ltr', unicodeBidi: 'isolate', color: c.mint }}>ID</span> بس، من غير كود
        </div>
        <div style={{ width: u * 18, height: (u * 18 * 40) / 97, color: c.mint }} dangerouslySetInnerHTML={{ __html: logo }} />
      </div>
    </div>,
  )
}

/* ── ٦. نصايح ────────────────────────────────────────────────────────────
   تشيك ليست، كل بند بيدخل من اليمين وعلامته بتترسم، وفوقها رسمة بتتغيّر
   مع كل نصيحة. */
const TIPS = [
  { text: 'اتأكد إنه شغّال', note: 'Pixel Helper' },
  { text: 'كمّله بالسيرفر', note: 'Conversions API' },
  { text: 'الأحداث المهمة بس', note: 'منتج · سلة · شراء' },
  { text: 'احترم الخصوصية', note: 'بلّغ عملاءك' },
]

function Tips({ u, w, h, local, reveal, since }: ReelProps) {
  const active = [0, 1, 2, 3].reduce((a, i) => ((reveal[i] ?? 0) > 0 ? i : a), -1)
  const s = active >= 0 ? (since[active] ?? 0) : 0
  const artH = h * 0.22
  const artY = h * 0.13
  return shell(
    <>
      <div style={abs(0, h * 0.04, { width: w })}>
        <Headline u={u} p={progress(local, 0, 0.6)} size={6}>
          نصايح من عندي
        </Headline>
      </div>
      <div style={abs(0, artY, { width: w, height: artH })}>{active >= 0 && tipArt(active, u, w, artH, s)}</div>
      <div style={abs(0, h * 0.4, { width: w, display: 'flex', flexDirection: 'column', gap: u * 2.6, padding: `0 ${u * 7}px`, boxSizing: 'border-box' })}>
        {TIPS.map((t, i) => {
          const p = easeOutQuint(clamp(reveal[i] ?? 0, 0, 1))
          const check = clamp(((since[i] ?? -1) - 0.25) / 0.4, 0, 1)
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: u * 3,
                transform: `translateX(${((1 - p) * w * 0.6).toFixed(2)}px)`,
                opacity: p,
                background: i === active ? `${c.mint}14` : 'transparent',
                borderRadius: u * 2.4,
                padding: `${u * 1.6}px ${u * 2.4}px`,
              }}
            >
              <div
                style={{
                  width: u * 8,
                  height: u * 8,
                  flexShrink: 0,
                  borderRadius: 999,
                  border: `${u * 0.35}px solid ${c.mint}55`,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <UiCheck size={u * 5} label="" style={{ display: 'block', color: c.mint, opacity: check, transform: `scale(${pop(check).toFixed(4)})` }} />
              </div>
              <div>
                <div style={{ fontSize: u * 4.8, fontWeight: 900, color: c.surface }}>{t.text}</div>
                <div style={{ fontSize: u * 3.2, color: c.heroBody, direction: /[A-Za-z]/.test(t.note) ? 'ltr' : 'rtl', textAlign: 'right' }}>{t.note}</div>
              </div>
            </div>
          )
        })}
      </div>
    </>,
  )
}

function tipArt(i: number, u: number, w: number, ah: number, s: number): ReactNode {
  const cx = w / 2
  const cy = ah / 2
  const fade = { opacity: ease(clamp(s / 0.4, 0, 1)) }
  if (i === 0) {
    /* عدسة بتلف حوالين نقطة البكسل */
    const a = s * 2
    return (
      <div style={{ position: 'absolute', inset: 0, ...fade }}>
        <span style={abs(cx - u * 2.5, cy - u * 2.5, { width: u * 5, height: u * 5, borderRadius: 999, background: c.amber, boxShadow: `0 0 ${u * 4}px ${c.amber}` })} />
        <UiSearch
          size={u * 22}
          label=""
          color={c.mint}
          accent={c.amber}
          style={abs(cx - u * 9 + Math.cos(a) * u * 3, cy - u * 9 + Math.sin(a) * u * 2)}
        />
      </div>
    )
  }
  if (i === 1) {
    /* خط بيانات بيتقطع، وخط السيرفر بيكمّله */
    const fix = ease(clamp((s - 0.5) / 0.8, 0, 1))
    const x0 = w * 0.12
    const x1 = w * 0.88
    return (
      <svg width={w} height={ah} style={{ position: 'absolute', inset: 0, ...fade }}>
        <line x1={x0} x2={lerp(x0, x1, 0.42)} y1={cy} y2={cy} stroke={c.heroBody} strokeWidth={u * 0.8} strokeLinecap="round" />
        <line x1={lerp(x0, x1, 0.58)} x2={x1} y1={cy} y2={cy} stroke={c.heroBody} strokeWidth={u * 0.8} strokeLinecap="round" />
        <line x1={x0} x2={lerp(x0, x1, fix)} y1={cy + u * 6} y2={cy + u * 6} stroke={c.mint} strokeWidth={u * 0.8} strokeLinecap="round" />
        <text x={x1} y={cy + u * 12} fill={c.mint} fontSize={u * 3} fontWeight={800} textAnchor="end" style={{ direction: 'ltr' }} opacity={fix}>
          server
        </text>
      </svg>
    )
  }
  if (i === 2) {
    /* أحداث كتير، وتلاتة بس بينوّروا */
    const names = ['زيارة', 'منتج', 'تمرير', 'سلة', 'بحث', 'شراء', 'خروج', 'نقرة']
    const lit = [1, 3, 5]
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: u * 1.6, padding: `0 ${u * 6}px`, ...fade }}>
        {names.map((n, k) => {
          const on = lit.includes(k) && s > 0.4 + lit.indexOf(k) * 0.3
          return (
            <span
              key={n}
              style={{
                fontSize: u * 3.6,
                fontWeight: 800,
                padding: `${u}px ${u * 2.4}px`,
                borderRadius: 999,
                background: on ? c.mint : `${c.surface}10`,
                color: on ? c.brandDeep : `${c.heroBody}99`,
                boxShadow: on ? `0 0 ${u * 3}px ${c.mint}88` : 'none',
              }}
            >
              {n}
            </span>
          )
        })}
      </div>
    )
  }
  /* درع بعلامة موافقة */
  const p = pop(clamp(s / 0.6, 0, 1))
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', ...fade }}>
      <div style={{ transform: `scale(${p.toFixed(4)})` }}>
        <Icon name="shield" size={u * 20} color={c.mint} stroke={1.6} />
      </div>
    </div>
  )
}

/* ── ٧. الخاتمة ──────────────────────────────────────────────────────────
   عين كبيرة بتبصّ، وبعدين بتتحوّل للوجو قُمرة، وزرار «اشترك» وجرس. */
function Outro({ u, w, h, local, reveal, since }: ReelProps) {
  const eye = ease(progress(local, 0, 0.7))
  const morph = ease(reveal[1] ?? 0)
  const sub = since[2] ?? -1
  const look = Math.sin(local * 1.6) * u * 3
  const blink = local % 3.2 > 3.05 ? 0.15 : 1
  const ex = w / 2
  const ey = h * 0.33
  return shell(
    <>
      <div style={abs(0, h * 0.06, { width: w })}>
        <Headline u={u} p={progress(local, 0.2, 0.8)} size={6.4}>
          البكسل = <span style={{ color: c.mint }}>عينك على إعلانك</span>
        </Headline>
      </div>
      {/* العين */}
      <svg
        width={u * 60}
        height={u * 34}
        viewBox="0 0 60 34"
        style={abs(ex - u * 30, ey - u * 17, { opacity: eye * (1 - morph), transform: `scale(${lerp(1, 0.4, morph).toFixed(3)})` })}
      >
        <path d="M2 17C12 4 48 4 58 17C48 30 12 30 2 17Z" fill={c.surface} transform={`translate(0 ${17 * (1 - blink)}) scale(1 ${blink})`} />
        <circle cx={30 + look / u} cy={17} r={8 * blink} fill={c.brand} />
        <circle cx={30 + look / u} cy={17} r={3.6 * blink} fill={c.brandDeep} />
        <circle cx={32.5 + look / u} cy={14.5} r={1.4 * blink} fill={c.surface} />
      </svg>
      {/* اللوجو */}
      <div
        style={abs(ex - u * 22, ey - u * 9, {
          width: u * 44,
          height: (u * 44 * 40) / 97,
          color: c.surface,
          opacity: morph,
          transform: `scale(${lerp(0.5, 1, morph).toFixed(3)})`,
        })}
        dangerouslySetInnerHTML={{ __html: logo }}
      />
      <div style={abs(0, h * 0.48, { width: w, opacity: morph, textAlign: 'center' })}>
        <div style={{ fontSize: u * 3.4, color: c.mint, fontWeight: 800 }}>الفيديو الجاي</div>
        <div style={{ fontSize: u * 5, color: c.surface, fontWeight: 900, marginTop: u }}>تركيب البكسل خطوة بخطوة</div>
      </div>
      {/* اشترك + الجرس */}
      {sub > 0 && (
        <div style={abs(0, h * 0.62, { width: w, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: u * 3 })}>
          <div
            style={{
              background: c.amber,
              color: c.brandDeep,
              fontSize: u * 5.4,
              fontWeight: 900,
              borderRadius: 999,
              padding: `${u * 2.2}px ${u * 8}px`,
              transform: `scale(${pop(clamp(sub / 0.5, 0, 1)).toFixed(4)})`,
              boxShadow: `0 ${u * 2}px ${u * 6}px ${c.amber}55`,
            }}
          >
            اشترك
          </div>
          <div style={{ transform: `rotate(${(Math.sin(sub * 22) * 18 * Math.max(0, 1 - sub / 1.2)).toFixed(2)}deg)`, transformOrigin: '50% 10%', opacity: clamp(sub / 0.3, 0, 1) }}>
            <UiBell size={u * 10} label="" color={c.mint} accent={c.amber} style={{ display: 'block' }} />
          </div>
        </div>
      )}
    </>,
  )
}

export const PIXEL_REEL = {
  'pixel-hook': Hook,
  'pixel-what': What,
  'pixel-uses': Uses,
  'pixel-who': Who,
  'pixel-platforms': Platforms,
  'pixel-tips': Tips,
  'pixel-outro': Outro,
}

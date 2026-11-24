import type { CSSProperties, ReactNode } from 'react'
import { c, fontSans } from '../brand/tokens.ts'
import { easeOutCubic, easeOutQuint, outBack } from '../engine/ease.ts'
import { clamp, lerp } from '../engine/interp.ts'
import { Icon } from '../layers/Scene.tsx'
import type { ReelProps } from './registry.ts'

/* ============================================================================
   ريل «السلة المتروكة» — أربع مشاهد قصيرة.

   نفس قواعد ريل البكسل: النص في التلت الأول، والتلت الأخير فاضي للكاريوكي
   وواجهة الريلز، وكل حركة من `local` أو `since[i]`.
   ========================================================================== */

const pop = outBack(1.8)
const ease = (p: number) => easeOutCubic(clamp(p, 0, 1))

const shell = (children: ReactNode): ReactNode => (
  <div style={{ position: 'absolute', inset: 0, fontFamily: fontSans, direction: 'rtl', overflow: 'hidden' }}>{children}</div>
)

const abs = (x: number, y: number, extra: CSSProperties = {}): CSSProperties => ({ position: 'absolute', left: x, top: y, ...extra })

function Headline({ u, p, children, size = 7.6, color = c.surface }: { u: number; p: number; children: ReactNode; size?: number; color?: string }) {
  const e = easeOutQuint(clamp(p, 0, 1))
  return (
    <div style={{ overflow: 'hidden', paddingBottom: u * 2 }}>
      <div style={{ fontSize: u * size, fontWeight: 900, color, lineHeight: 1.3, textAlign: 'center', transform: `translateY(${((1 - e) * u * size).toFixed(2)}px)`, opacity: e }}>
        {children}
      </div>
    </div>
  )
}

/* ── ١. الهوك ────────────────────────────────────────────────────────────
   عشر سلات بتنزل في شبكة، وفجأة سبعة منهم بيحمرّوا ويطيروا برّه والكادر
   بيتهز — «٧ من ١٠». بعدها الوعد. */
function Hook({ u, w, h, local, since }: ReelProps) {
  const s0 = since[0] ?? -1
  const s1 = since[1] ?? -1
  const lost = clamp((s0 - 0.5) / 0.9, 0, 1)
  const shake = s0 > 0.5 && s0 < 0.9 ? Math.sin(s0 * 90) * u * 1.2 * (1 - (s0 - 0.5) / 0.4) : 0
  const gw = w * 0.8
  const cell = gw / 5
  return shell(
    <div style={{ position: 'absolute', inset: 0, transform: `translate(${shake.toFixed(2)}px, 0)` }}>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(70% 45% at 50% 45%, ${c.danger}55, transparent 70%)`, opacity: lost * (1 - ease(s1 / 0.4)) }} />

      <div style={abs(0, h * 0.08, { width: w, textAlign: 'center' })}>
        <div style={{ fontSize: u * 17, fontWeight: 900, color: lost > 0 ? c.danger : c.surface, lineHeight: 1, transform: `scale(${lerp(1.8, 1, pop(clamp(s0 / 0.35, 0, 1))).toFixed(3)})`, opacity: clamp(s0 / 0.15, 0, 1) }}>
          ٧ من ١٠
        </div>
        <div style={{ fontSize: u * 6.4, fontWeight: 900, color: c.surface, marginTop: u * 3, opacity: ease((s0 - 0.3) / 0.4) }}>بيسيبوا السلة ويمشوا!</div>
      </div>

      {/* السلات */}
      {Array.from({ length: 10 }, (_, i) => {
        const col = i % 5
        const row = Math.floor(i / 5)
        const gone = i !== 1 && i !== 5 && i !== 8
        const inP = pop(clamp((local - i * 0.04) / 0.35, 0, 1))
        const fly = gone ? easeOutCubic(clamp((s0 - 0.5 - (i % 4) * 0.06) / 0.9, 0, 1)) : 0
        const x = (w - gw) / 2 + (4 - col) * cell + cell * 0.1
        const y = h * 0.36 + row * cell * 1.1 + fly * h * 0.25
        return (
          <div key={i} style={abs(x, y, { width: cell * 0.8, height: cell * 0.8, borderRadius: u * 3, background: gone && lost > 0 ? `${c.danger}33` : `${c.mint}22`, display: 'grid', placeItems: 'center', opacity: inP * (1 - fly), transform: `scale(${inP.toFixed(3)}) rotate(${(fly * (col % 2 ? 40 : -40)).toFixed(1)}deg)` })}>
            <Icon name="cart" size={cell * 0.5} color={gone && lost > 0 ? c.danger : c.mint} />
          </div>
        )
      })}

      {/* الوعد */}
      {s1 > 0 && (
        <div style={abs(0, h * 0.66, { width: w, textAlign: 'center', opacity: ease(s1 / 0.3), transform: `scale(${(0.7 + 0.3 * pop(clamp(s1 / 0.45, 0, 1))).toFixed(3)})` })}>
          <span style={{ display: 'inline-block', background: c.amber, color: c.brandDeep, fontSize: u * 5.4, fontWeight: 900, borderRadius: 999, padding: `${u * 2}px ${u * 6}px` }}>وفي ثواني هتعرف تعمل إيه</span>
        </div>
      )}
    </div>,
  )
}

/* ── ٢. ليه؟ ─────────────────────────────────────────────────────────────
   تلات أسباب بتنزل كروت واحد ورا التاني. */
const WHY = [
  { icon: 'truck' as const, text: 'الشحن غالي' },
  { icon: 'layers' as const, text: 'خطوات كتير' },
  { icon: 'phone' as const, text: 'اتلهى ومشي' },
]

function Why({ u, w, h, local, reveal }: ReelProps) {
  return shell(
    <>
      <div style={abs(0, h * 0.09, { width: w })}>
        <Headline u={u} p={local / 0.5} size={11}>
          ليه <span style={{ color: c.amber }}>بيمشوا؟</span>
        </Headline>
      </div>
      {WHY.map((it, i) => {
        const p = reveal[i] ?? 0
        const e = pop(clamp(p, 0, 1))
        return (
          <div key={i} style={abs(w * 0.1, h * (0.28 + i * 0.13), { width: w * 0.8, height: h * 0.105, borderRadius: u * 4, background: c.surface, display: 'flex', alignItems: 'center', gap: u * 4, padding: `0 ${u * 5}px`, boxSizing: 'border-box', opacity: clamp(p * 3, 0, 1), transform: `translateX(${((1 - e) * w * 0.4).toFixed(1)}px)`, boxShadow: `0 ${u * 2}px ${u * 6}px ${c.night}55` })}>
            <div style={{ width: u * 13, height: u * 13, borderRadius: u * 3.5, background: `${c.danger}1a`, display: 'grid', placeItems: 'center' }}>
              <Icon name={it.icon} size={u * 8.5} color={c.danger} />
            </div>
            <div style={{ fontSize: u * 7, fontWeight: 900, color: c.ink }}>{it.text}</div>
          </div>
        )
      })}
    </>,
  )
}

/* ── ٣. الحل ─────────────────────────────────────────────────────────────
   كرت «السلات المتروكة» بصفوف عملاء (أسامي متغبّشة)، وبعدين فقاعة رسالة
   بتطلع من صف منهم وعلامة صح. */
const ROWS = [
  { items: '٢ منتج', total: '٨٥٠ ج' },
  { items: '١ منتج', total: '٣٢٠ ج' },
  { items: '٣ منتجات', total: '١٬٤٠٠ ج' },
]

function Fix({ u, w, h, local, reveal, since }: ReelProps) {
  const msg = reveal[1] ?? 0
  const s1 = since[1] ?? -1
  const cw = w * 0.84
  const cx = (w - cw) / 2
  return shell(
    <>
      <div style={abs(0, h * 0.07, { width: w })}>
        <Headline u={u} p={local / 0.5} size={7}>
          الحل: <span style={{ color: c.mint }}>كلّمهم إنت</span>
        </Headline>
      </div>

      <div style={abs(cx, h * 0.22, { width: cw, borderRadius: u * 4, background: c.surface, overflow: 'hidden', boxShadow: `0 ${u * 3}px ${u * 8}px ${c.night}66`, opacity: ease(local / 0.4), transform: `translateY(${((1 - ease(local / 0.5)) * u * 10).toFixed(1)}px)` })}>
        <div style={{ display: 'flex', alignItems: 'center', gap: u * 2.5, padding: `${u * 3.5}px ${u * 4}px`, background: c.soft }}>
          <Icon name="cart" size={u * 6.5} color={c.brand} />
          <div style={{ fontSize: u * 4.8, fontWeight: 900, color: c.brandInk }}>السلات المتروكة</div>
        </div>
        {ROWS.map((r, i) => {
          const rp = ease((local - 0.3 - i * 0.18) / 0.4)
          const hot = i === 0 && msg > 0
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: u * 3, padding: `${u * 3.2}px ${u * 4}px`, borderTop: `1px solid ${c.line}`, opacity: rp, background: hot ? `${c.mint}26` : 'transparent' }}>
              <div style={{ width: u * 8, height: u * 8, borderRadius: 999, background: c.soft, display: 'grid', placeItems: 'center' }}>
                <Icon name="user" size={u * 5} color={c.muted} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ width: u * 22, height: u * 2.6, borderRadius: 999, background: c.line, filter: `blur(${u * 0.3}px)` }} />
                <div style={{ fontSize: u * 3.6, fontWeight: 700, color: c.muted, marginTop: u }}>{r.items}</div>
              </div>
              <div style={{ fontSize: u * 4.4, fontWeight: 900, color: c.ink }}>{r.total}</div>
            </div>
          )
        })}
      </div>

      {/* الرسالة */}
      {s1 > 0 && (
        <div style={abs(cx + u * 4, h * 0.545, { width: cw - u * 8, opacity: ease(s1 / 0.3), transform: `scale(${pop(clamp(s1 / 0.45, 0, 1)).toFixed(3)})`, transformOrigin: '80% 0%' })}>
          <div style={{ background: c.mint, color: c.brandDeep, borderRadius: u * 4, borderTopRightRadius: u, padding: `${u * 4}px ${u * 5}px`, fontSize: u * 5, fontWeight: 800, lineHeight: 1.5, boxShadow: `0 ${u * 2}px ${u * 6}px ${c.night}55` }}>
            أهلاً! طلبك لسه مستنيك في السلة
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: u * 3, opacity: ease((s1 - 0.6) / 0.3) }}>
            <div style={{ width: u * 11, height: u * 11, borderRadius: 999, background: c.amber, display: 'grid', placeItems: 'center', transform: `scale(${pop(clamp((s1 - 0.6) / 0.4, 0, 1)).toFixed(3)})` }}>
              <Icon name="check" size={u * 7} color={c.brandDeep} accent={c.surface} />
            </div>
          </div>
        </div>
      )}
    </>,
  )
}

/* ── ٤. الخاتمة ──────────────────────────────────────────────────────── */
function Outro({ u, w, h, local, since }: ReelProps) {
  const s1 = since[1] ?? -1
  return shell(
    <>
      <div style={abs(0, h * 0.14, { width: w, padding: `0 ${u * 6}px`, boxSizing: 'border-box' })}>
        <Headline u={u} p={local / 0.5} size={8}>
          السلة المتروكة
          <br />
          <span style={{ color: c.mint }}>مش خسارة..</span>
        </Headline>
        <Headline u={u} p={(local - 0.5) / 0.5} size={12} color={c.amber}>
          دي فرصة
        </Headline>
      </div>
      <div style={abs(w / 2 - u * 15, h * 0.47, { width: u * 30, height: u * 30, borderRadius: u * 8, background: `${c.mint}1f`, display: 'grid', placeItems: 'center', transform: `scale(${pop(clamp((local - 0.3) / 0.5, 0, 1)).toFixed(3)}) rotate(${(Math.sin(local * 3) * 4).toFixed(2)}deg)` })}>
        <Icon name="cart" size={u * 20} color={c.mint} />
      </div>
      {s1 > 0 && (
        <div style={abs(0, h * 0.66, { width: w, textAlign: 'center', opacity: ease(s1 / 0.3) })}>
          <span style={{ display: 'inline-block', background: c.amber, color: c.brandDeep, fontSize: u * 5.4, fontWeight: 900, borderRadius: 999, padding: `${u * 2.2}px ${u * 8}px`, transform: `scale(${pop(clamp(s1 / 0.5, 0, 1)).toFixed(3)})` }}>تابعنا</span>
        </div>
      )}
    </>,
  )
}

export const CART_REEL = {
  'cart-hook': Hook,
  'cart-why': Why,
  'cart-fix': Fix,
  'cart-outro': Outro,
}

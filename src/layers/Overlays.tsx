import { alpha, c } from '../brand/tokens.ts'
import type { FrameState } from '../engine/types.ts'

/* ============================================================================
   الطبقات الفوقية — منقولة من الاستوديو الأصلي.

   كلها في **فضاء الشاشة** بره تحويل الكاميرا: الماوس بيفضل بنفس الحجم
   مهما قرّبت، والكابشن مالوش علاقة باللقطة أصلاً. ولا واحدة فيهم بتقرا
   وقت — كلهم بياخدوا قيم جاهزة من `FrameState`.
   ========================================================================== */

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

/** مقاس مرجعي — كل الأبعاد نسبة منه عشان تتظبط مع أي جهاز */
export const unitFor = (w: number) => clamp(w * 0.024, 16, 46)

/**
 * مؤشّر الماوس — مسار على شبكة Lucide (٢٤×٢٤) من نفس عيلة أيقونات
 * اللوحة، وحدّ غامق عشان يفضل باين فوق الأبيض والغامق.
 */
export function Cursor({ x, y, scale, opacity, size }: FrameState['cursor'] & { size: number }) {
  if (opacity <= 0) return null
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        opacity,
        /* نقطة الضغط هي رأس السهم */
        transform: `translate(${(x - size * 0.22).toFixed(2)}px, ${(y - size * 0.11).toFixed(2)}px) scale(${scale.toFixed(4)})`,
        transformOrigin: `${size * 0.22}px ${size * 0.11}px`,
        pointerEvents: 'none',
        filter: `drop-shadow(0 3px 7px ${c.night}59)`,
      }}
    >
      <path
        d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87a.5.5 0 0 0 .35-.85L6.35 2.86a.5.5 0 0 0-.85.35Z"
        fill={c.surface}
        stroke={c.night}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * الصباع — على الموبايل مافيش ماوس. دايرة لمس شفافة بحدّ أبيض، وبتصغر
 * وتغمق مع الضغطة زي ما الصباع بيضغط على الشاشة.
 */
export function Touch({ x, y, scale, opacity, size }: FrameState['cursor'] & { size: number }) {
  if (opacity <= 0) return null
  const pressed = 1 - scale
  return (
    <div
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        borderRadius: 999,
        opacity,
        transform: `scale(${(0.85 + scale * 0.15).toFixed(4)})`,
        background: `${c.night}${alpha(0.22 + pressed * 1.6)}`,
        border: `${Math.max(2, size * 0.07)}px solid ${c.surface}`,
        boxShadow: `0 ${size * 0.12}px ${size * 0.4}px ${c.night}40`,
        pointerEvents: 'none',
      }}
    />
  )
}

/** حلقة الضغط — ملزوقة بمكان الضغطة مش بالماوس */
export function Ripples({ ripples, unit }: { ripples: FrameState['ripples']; unit: number }) {
  return (
    <>
      {ripples.map((r, i) => {
        const size = unit * (0.6 + r.p * 2.1)
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: r.x - size / 2,
              top: r.y - size / 2,
              width: size,
              height: size,
              borderRadius: 999,
              border: `${(1 - r.p) * (unit * 0.07) + 1}px solid ${c.brand}`,
              background: `${c.mint}${alpha((1 - r.p) * 0.25)}`,
              opacity: (1 - r.p) ** 1.6,
              pointerEvents: 'none',
            }}
          />
        )
      })}
    </>
  )
}

/** السبوت — ظل داخلي عملاق بدل أربع مستطيلات حوالين الفتحة */
export function Spotlight({ spot, unit }: { spot: FrameState['spot']; unit: number }) {
  if (!spot || spot.p <= 0) return null
  const pad = unit * 0.3
  return (
    <div
      style={{
        position: 'absolute',
        left: spot.x - pad,
        top: spot.y - pad,
        width: spot.w + pad * 2,
        height: spot.h + pad * 2,
        borderRadius: unit * 0.35,
        boxShadow: `0 0 0 9999px ${c.night}${alpha(spot.p * 0.58)}`,
        outline: `${Math.max(2, unit * 0.09)}px solid ${c.mint}${alpha(spot.p * 0.95)}`,
        outlineOffset: 2,
        pointerEvents: 'none',
      }}
    />
  )
}

/** شريط التقدّم على الحافة السفلية — ختم بصري ثابت بلون الهوية */
export function Progress({ p, w, h }: { p: number; w: number; h: number }) {
  const bh = Math.max(3, Math.round(h * 0.005))
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: h - bh,
        width: w,
        height: bh,
        background: `${c.night}1a`,
        direction: 'ltr',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: `${clamp(p, 0, 1) * 100}%`,
          height: '100%',
          background: `linear-gradient(90deg, ${c.brand}, ${c.mint})`,
        }}
      />
    </div>
  )
}

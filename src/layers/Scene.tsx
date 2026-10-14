import type { ReactNode } from 'react'
import {
  type QumraIcon,
  UiArchive,
  UiBox,
  UiCard,
  UiCart,
  UiChart,
  UiHeadset,
  UiCheck,
  UiClose,
  UiDesktop,
  UiPlay,
  UiFlag,
  UiGrid,
  UiLayers,
  UiMegaphone,
  UiMobile,
  UiPalette,
  UiShieldCheck,
  UiSparkle,
  UiStore,
  UiTruck,
  UiUser,
  UiUsers,
} from '../icons/index.ts'
import { alpha, c, fontSans } from '../brand/tokens.ts'
import { easeOutCubic, easeOutQuint, outBack } from '../engine/ease.ts'
import { interpolate, progress } from '../engine/interp.ts'
import type { IconName, SceneSpec } from '../engine/scene.ts'
import type { FrameState } from '../engine/types.ts'
import { REELS } from '../reels/registry.ts'

/* ============================================================================
   مشاهد الشرح — نفس لغة كرت المقدمة: تيل غامق، خطوط الشبكة، توهّج
   نعناعي، وخط Alexandria. كل حاجة نسبة من أصغر ضلع (`u`)، فنفس المشهد
   شغّال أفقي وطولي.

   الحركة بتوصّل الترتيب وبس: العنوان، وبعدين العناصر مع الكلام. مفيش
   حاجة بتلف ولا بتنط من غير سبب — الكورس للتعلّم مش للاستعراض.
   ========================================================================== */

type Size = { w: number; h: number }

/**
 * أيقونات قُمرة (`src/icons/` — طقم فنار وبيكمل هنا). طقم `ui-*` بلونين:
 * الجسم بلون `color` والتفصيلة بالكهرماني، و`mono` للي لسه ماتفعّلش.
 */
const ICONS: Record<IconName, QumraIcon> = {
  store: UiStore,
  package: UiBox,
  box: UiArchive,
  truck: UiTruck,
  users: UiUsers,
  user: UiUser,
  megaphone: UiMegaphone,
  headset: UiHeadset,
  card: UiCard,
  chart: UiChart,
  phone: UiMobile,
  monitor: UiDesktop,
  cart: UiCart,
  check: UiCheck,
  x: UiClose,
  palette: UiPalette,
  sparkles: UiSparkle,
  flag: UiFlag,
  shield: UiShieldCheck,
  grid: UiGrid,
  layers: UiLayers,
  play: UiPlay,
}

export function Icon({ name, size, color, accent, mono }: { name: IconName; size: number; color: string; stroke?: number; accent?: string; mono?: boolean }) {
  const Q = ICONS[name]
  return (
    <Q size={size} label="" color={color} accent={accent ?? c.amber} mono={mono} style={{ display: 'block' }} />
  )
}

/** مربّع الأيقونة — نفس شكل أيقونات اللوحة على أرضية غامقة */
function Tile({ icon, u, accent = c.mint, size = 9 }: { icon: IconName; u: number; accent?: string; size?: number }) {
  return (
    <div
      style={{
        width: u * size,
        height: u * size,
        borderRadius: u * size * 0.28,
        background: `${accent}1f`,
        border: `1px solid ${accent}4d`,
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <Icon name={icon} size={u * size * 0.52} color={accent} />
    </div>
  )
}

/** العنوان اللي فوق كل مشهد — بيطلع من تحت قناع، وتحته خط نعناعي */
function Heading({ text, u, local, center }: { text: string; u: number; local: number; center?: boolean }) {
  const p = easeOutQuint(progress(local, 0.05, 0.6))
  const bar = interpolate(local, [0.3, 0.9], [0, 1], easeOutCubic)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: center ? 'center' : 'flex-start', gap: u * 1.6 }}>
      {/* هامش تحت جوّه القناع — النقط والحروف النازلة (ج، ي، «») كانت بتتقص */}
      <div style={{ overflow: 'hidden', paddingBottom: u * 2 }}>
        <div
          style={{
            fontSize: u * 6.2,
            fontWeight: 900,
            color: c.surface,
            lineHeight: 1.2,
            transform: `translateY(${((1 - p) * u * 7).toFixed(2)}px)`,
            opacity: p,
            textAlign: center ? 'center' : 'start',
          }}
        >
          {text}
        </div>
      </div>
      <span style={{ display: 'block', width: u * 14 * bar, height: Math.max(3, u * 0.6), borderRadius: 999, background: `linear-gradient(90deg, ${c.mint}, ${c.brand})` }} />
    </div>
  )
}

/** ظهور عنصر: من تحت وبيبهت لجوّه */
const rise = (p: number, u: number) => ({
  opacity: easeOutCubic(p),
  transform: `translateY(${((1 - easeOutCubic(p)) * u * 3).toFixed(2)}px)`,
})

export function Scene({ scene, size }: { scene: FrameState['scene']; size: Size }) {
  if (!scene || scene.fade <= 0) return null
  const { spec, local, fade, reveal, since } = scene
  const u = Math.min(size.w, size.h) / 100
  const portrait = size.h > size.w
  const zoomIn = interpolate(local, [0, 0.8], [1.03, 1], easeOutCubic)

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: fade,
        overflow: 'hidden',
        direction: 'rtl',
        fontFamily: fontSans,
        background: [
          `radial-gradient(70% 80% at 100% 0%, ${c.mint}24, transparent 60%)`,
          `radial-gradient(80% 90% at 0% 100%, ${c.brand}55, transparent 65%)`,
          'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 74px)',
          c.brandDeep,
        ].join(', '),
      }}
    >
      {spec.kind === 'custom' ? (
        /* المشهد المتصمّم ماسك الكادر كله — من غير هوامش المشاهد العادية */
        (() => {
          const C = REELS[spec.name]
          return C ? <C u={u} w={size.w} h={size.h} local={local} reveal={reveal} since={since} /> : null
        })()
      ) : (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: portrait ? `${u * 22}px ${u * 8}px ${u * 34}px` : `${u * 9}px ${u * 12}px ${u * 16}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          transform: `scale(${zoomIn.toFixed(4)})`,
        }}
      >
        {/* الأفقي فيه مساحة أكتر بكتير من أصغر ضلع — النقط والكروت والمقارنة
            بتكبر ٢٥٪ عشان ماتبقاش جزيرة صغيرة في نص الكادر. الخطوات لأ:
            سبع خطوات جنب بعض ماليين العرض أصلاً */}
        {body(spec, portrait || spec.kind === 'flow' ? u : u * 1.25, local, reveal, portrait)}
      </div>
      )}
    </div>
  )
}

function body(spec: SceneSpec, u: number, local: number, reveal: number[], portrait: boolean): ReactNode {
  switch (spec.kind) {
    case 'custom':
      return null
    case 'title': {
      const chip = progress(local, 0.05, 0.5)
      const head = easeOutQuint(progress(local, 0.2, 0.9))
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: u * 3 }}>
          {spec.eyebrow && (
            <div
              style={{
                opacity: chip,
                fontSize: u * 2.6,
                fontWeight: 800,
                color: c.mint,
                background: `${c.mint}1f`,
                border: `1px solid ${c.mint}4d`,
                borderRadius: 999,
                padding: `${u * 0.9}px ${u * 2.6}px`,
              }}
            >
              {spec.eyebrow}
            </div>
          )}
          <div style={{ overflow: 'hidden', paddingBottom: u * 2.4 }}>
            <div
              style={{
                fontSize: u * 9,
                fontWeight: 900,
                color: c.surface,
                lineHeight: 1.18,
                transform: `translateY(${((1 - head) * u * 10).toFixed(2)}px)`,
                opacity: head,
              }}
            >
              {spec.title}
            </div>
          </div>
          {spec.note && (
            <div style={{ opacity: progress(local, 0.7, 1.2), fontSize: u * 3.4, color: c.heroBody, lineHeight: 1.6 }}>{spec.note}</div>
          )}
        </div>
      )
    }

    case 'points': {
      const two = !portrait && spec.items.length > 3
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: u * 5 }}>
          <Heading text={spec.title} u={u} local={local} />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: two ? '1fr 1fr' : '1fr',
              gap: `${u * 3}px ${u * 6}px`,
            }}
          >
            {spec.items.map((it, i) => {
              const p = reveal[i] ?? 0
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: u * 2.6, ...rise(p, u) }}>
                  <Tile icon={it.icon} u={u} size={8} />
                  <div>
                    <div style={{ fontSize: u * 3.6, fontWeight: 800, color: c.surface, lineHeight: 1.35 }}>{it.text}</div>
                    {it.sub && <div style={{ fontSize: u * 2.5, color: c.heroBody, marginTop: u * 0.4 }}>{it.sub}</div>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    case 'flow': {
      const n = spec.steps.length
      const vertical = portrait
      /* الخط اللي بيوصّل الخطوات بيتمد لحد آخر خطوة ظهرت */
      const shown = reveal.reduce((a, p, i) => (p > 0 ? i + p : a), 0)
      const lineP = n > 1 ? Math.min(1, Math.max(0, (shown - 1) / (n - 1))) : 0
      const dot = u * (n > 6 ? 11 : 13)
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: u * 7 }}>
          {spec.title && <Heading text={spec.title} u={u} local={local} />}
          <div style={{ position: 'relative', display: 'flex', flexDirection: vertical ? 'column' : 'row', justifyContent: 'space-between', gap: vertical ? u * 3 : 0 }}>
            <div
              style={{
                position: 'absolute',
                ...(vertical
                  ? { right: dot / 2 - 1, top: dot / 2, width: 3, height: `calc((100% - ${dot}px) * ${lineP})` }
                  : { right: dot / 2, top: dot / 2 - 1.5, height: 3, width: `calc((100% - ${dot}px) * ${lineP})` }),
                background: `linear-gradient(${vertical ? '180deg' : '270deg'}, ${c.mint}, ${c.brand})`,
                borderRadius: 999,
              }}
            />
            {spec.steps.map((s, i) => {
              const p = reveal[i] ?? 0
              const pop = outBack(1.6)(Math.min(1, p))
              return (
                <div
                  key={i}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: vertical ? 'row' : 'column',
                    alignItems: 'center',
                    gap: u * 2,
                    width: vertical ? 'auto' : dot * 1.7,
                    opacity: Math.min(1, p * 1.5),
                  }}
                >
                  <div
                    style={{
                      width: dot,
                      height: dot,
                      borderRadius: 999,
                      background: c.brandDeep,
                      border: `${Math.max(2, u * 0.4)}px solid ${c.mint}`,
                      display: 'grid',
                      placeItems: 'center',
                      transform: `scale(${(0.6 + pop * 0.4).toFixed(4)})`,
                      boxShadow: `0 0 0 ${u * 0.8}px ${c.brandDeep}`,
                    }}
                  >
                    <Icon name={s.icon} size={dot * 0.46} color={c.mint} />
                  </div>
                  <div style={{ fontSize: u * (n > 6 ? 2.6 : 3), fontWeight: 800, color: c.surface, textAlign: 'center', lineHeight: 1.35 }}>
                    {s.text}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    case 'cards': {
      const n = spec.cards.length
      const cols = portrait ? (n > 2 ? 2 : 1) : Math.min(n, 4)
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: u * 5.5 }}>
          {spec.title && <Heading text={spec.title} u={u} local={local} />}
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: u * 2.6 }}>
            {spec.cards.map((cd, i) => {
              const p = reveal[i] ?? 0
              const pop = easeOutQuint(Math.min(1, p))
              return (
                <div
                  key={i}
                  style={{
                    background: `${c.surface}${alpha(0.06)}`,
                    border: `1px solid ${c.mint}${alpha(0.15 + p * 0.25)}`,
                    borderRadius: u * 2.4,
                    padding: `${u * 3.4}px ${u * 3}px`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: u * 2,
                    opacity: pop,
                    transform: `translateY(${((1 - pop) * u * 4).toFixed(2)}px) scale(${(0.96 + pop * 0.04).toFixed(4)})`,
                  }}
                >
                  <Tile icon={cd.icon} u={u} size={8.5} />
                  <div style={{ fontSize: u * 3.4, fontWeight: 900, color: c.surface, lineHeight: 1.3 }}>{cd.title}</div>
                  {cd.sub && <div style={{ fontSize: u * 2.4, color: c.heroBody, lineHeight: 1.5 }}>{cd.sub}</div>}
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    case 'compare': {
      const sides = [
        { ...spec.right, accent: c.mint, p: reveal[0] ?? 0 },
        { ...spec.left, accent: c.amber, p: reveal[1] ?? 0 },
      ]
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: u * 5 }}>
          {spec.title && <Heading text={spec.title} u={u} local={local} />}
          <div style={{ display: 'grid', gridTemplateColumns: portrait ? '1fr' : '1fr 1fr', gap: u * 3 }}>
            {sides.map((sd, i) => (
              <div
                key={i}
                style={{
                  background: `${c.surface}${alpha(0.05)}`,
                  border: `1px solid ${sd.accent}55`,
                  borderTop: `${Math.max(3, u * 0.7)}px solid ${sd.accent}`,
                  borderRadius: u * 2.4,
                  padding: u * 3.4,
                  ...rise(sd.p, u),
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: u * 2, marginBottom: u * 2.6 }}>
                  <Tile icon={sd.icon} u={u} accent={sd.accent} size={7.5} />
                  <div style={{ fontSize: u * 4.2, fontWeight: 900, color: c.surface }}>{sd.label}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: u * 1.6 }}>
                  {sd.items.map((it, k) => {
                    const ip = progress(sd.p, 0.2 + k * 0.15, 0.55 + k * 0.15)
                    return (
                      <div key={k} style={{ display: 'flex', alignItems: 'center', gap: u * 1.6, opacity: ip }}>
                        <Icon name="check" size={u * 3} color={sd.accent} stroke={2.6} />
                        <div style={{ fontSize: u * 3, fontWeight: 700, color: c.surface }}>{it}</div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }
  }
}

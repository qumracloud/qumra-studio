import { easeOutCubic, easeOutQuint } from '../engine/ease.ts'
import { interpolate, progress } from '../engine/interp.ts'
import type { FrameState } from '../engine/types.ts'
import { c, fontSans } from '../brand/tokens.ts'
import logo from '../brand/logo.svg?raw'
import { UiCheck } from '../icons/index.ts'
import { SITE, SOCIAL } from '../brand/social.ts'

/* ============================================================================
   مقترحات المقدمة والخاتمة.

   كلهم نفس العقد: `bookend` من المحرّك (نوعه، وقته المحلي، وذوبانه)،
   ومقاس الكادر، وعنوان الدرس. كله نسبة من أصغر ضلع (`u`) فنفس التكوين
   شغّال على ١٦:٩ و٩:١٦. ولا واحد فيهم بيقرا وقت — الحركة من `local` بس.

   `poster` و`last` أول وآخر لقطة في الدرس — «كرت عايم» و«لمحة من الشاشة» بيستخدموهم،
   والباقي بيتجاهلهم.
   ========================================================================== */

export interface BookendProps {
  bookend: FrameState['bookend']
  size: { w: number; h: number }
  title: string
  kicker?: string
  poster?: string
  last?: string
  cta?: string
}

function Logo({ width, color }: { width: number; color: string }) {
  return (
    <div
      style={{ width, height: (width * 40) / 97, color, display: 'block' }}
      dangerouslySetInnerHTML={{ __html: logo }}
    />
  )
}

function Socials({ u, local, at, color, ring }: { u: number; local: number; at: number; color: string; ring: string }) {
  return (
    <div style={{ display: 'flex', gap: u * 1.8 }}>
      {SOCIAL.map((s, i) => (
        <span
          key={s.name}
          style={{
            opacity: progress(local, at + i * 0.1, at + 0.5 + i * 0.1),
            width: u * 7,
            height: u * 7,
            borderRadius: 999,
            border: `1px solid ${ring}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <s.Icon size={u * 4.4} label="" style={{ display: 'block' }} />
        </span>
      ))}
    </div>
  )
}

/** كلمة كلمة — كل كلمة بتطلع من تحت قناع، بفرق بسيط عن اللي قبلها */
function Words({ text, local, at, step = 0.09, rise }: { text: string; local: number; at: number; step?: number; rise: number }) {
  return (
    <>
      {text.split(' ').map((w, i) => {
        const s = at + i * step
        const p = easeOutQuint(progress(local, s, s + 0.55))
        return (
          <span key={i} style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', paddingBottom: '0.12em' }}>
            <span style={{ display: 'inline-block', transform: `translateY(${((1 - p) * rise).toFixed(2)}px)`, opacity: p }}>
              {w}
              {' '}
            </span>
          </span>
        )
      })}
    </>
  )
}

const shell = (fade: number, background: string) =>
  ({
    position: 'absolute',
    inset: 0,
    opacity: fade,
    overflow: 'hidden',
    direction: 'rtl',
    fontFamily: fontSans,
    background,
    pointerEvents: 'none',
  }) as const

const titleScale = (title: string) => (title.length > 24 ? 6.4 : title.length > 15 ? 8 : 9.4)

/* ── أ. فاتح ونضيف ─────────────────────────────────────────────────────────
   نفس أرضية اللوحة نفسها: فاتح، خطوط الشبكة، واللون في التفاصيل بس.
   التاجر بيشوف الفيديو كأنه امتداد للمنتج اللي هيفتحه بعده. */
function Light({ bookend, size, title, kicker, cta = 'سهّلناها عليك' }: BookendProps) {
  if (!bookend || bookend.fade <= 0) return null
  const { kind, local, fade } = bookend
  const u = Math.min(size.w, size.h) / 100
  const intro = kind === 'intro'
  const bar = interpolate(local, [0.9, 1.6], [0, 1], easeOutCubic)
  const blob = interpolate(local, [0, 2.4], [0.85, 1], easeOutCubic)

  return (
    <div
      style={shell(
        fade,
        [
          `repeating-linear-gradient(90deg, ${c.line} 0 1px, transparent 1px 74px)`,
          c.bg,
        ].join(', '),
      )}
    >
      {/* توهّج نعناعي في الركن — بيدّي دفا من غير ما يزاحم الكلام */}
      <div
        style={{
          position: 'absolute',
          width: u * 90,
          height: u * 90,
          left: -u * 30,
          bottom: -u * 40,
          borderRadius: 999,
          background: `radial-gradient(circle, ${c.mint}55, transparent 65%)`,
          transform: `scale(${blob.toFixed(4)})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: u * 8,
          gap: u * 4,
        }}
      >
        <div style={{ opacity: progress(local, 0.05, 0.5), transform: `scale(${interpolate(local, [0.05, 0.7], [0.9, 1], easeOutCubic).toFixed(4)})` }}>
          <Logo width={u * (intro ? 20 : 30)} color={c.brand} />
        </div>
        {intro ? (
          <>
            <div
              style={{
                opacity: progress(local, 0.3, 0.7),
                fontSize: u * 2.4,
                fontWeight: 700,
                color: c.brand,
                background: c.surface,
                border: `1px solid ${c.line}`,
                boxShadow: `0 ${u * 0.4}px ${u * 1.6}px ${c.brandDeep}14`,
                borderRadius: 999,
                padding: `${u * 0.9}px ${u * 2.4}px`,
              }}
            >
              شرح قمرة
            </div>
            <div style={{ fontSize: u * titleScale(title), fontWeight: 900, color: c.ink, lineHeight: 1.25 }}>
              <Words text={title} local={local} at={0.45} rise={u * 6} />
            </div>
            <span style={{ display: 'block', width: u * 16 * bar, height: Math.max(3, u * 0.7), borderRadius: 999, background: c.mint, marginTop: -u * 1.5 }} />
            {kicker && (
              <div style={{ opacity: progress(local, 1, 1.5), fontSize: u * 3.2, fontWeight: 500, color: c.muted, lineHeight: 1.6 }}>
                {kicker}
              </div>
            )}
          </>
        ) : (
          <>
            <div style={{ fontSize: u * 8, fontWeight: 900, color: c.ink, lineHeight: 1.25 }}>
              <Words text={cta} local={local} at={0.35} rise={u * 6} />
            </div>
            <div
              style={{
                opacity: progress(local, 0.9, 1.4),
                transform: `translateY(${interpolate(local, [0.9, 1.5], [u * 2, 0], easeOutCubic).toFixed(2)}px)`,
                background: c.brand,
                color: c.surface,
                fontSize: u * 3.6,
                fontWeight: 800,
                borderRadius: u * 1.6,
                padding: `${u * 1.4}px ${u * 4}px`,
                direction: 'ltr',
                boxShadow: `0 ${u * 1}px ${u * 3}px ${c.brand}40`,
              }}
            >
              {SITE}
            </div>
            <Socials u={u} local={local} at={1.4} color={c.brand} ring={`${c.brand}40`} />
          </>
        )}
      </div>
    </div>
  )
}

/** أرضية فاتحة بخطوط الشبكة — مشتركة بين كل التنويعات */
const paper = [`repeating-linear-gradient(90deg, ${c.line} 0 1px, transparent 1px 74px)`, c.bg].join(', ')

/** زرار الموقع — نفس زرار الهوية الصلب */
function SiteButton({ u, local, at }: { u: number; local: number; at: number }) {
  return (
    <div
      style={{
        opacity: progress(local, at, at + 0.5),
        transform: `translateY(${interpolate(local, [at, at + 0.6], [u * 2, 0], easeOutCubic).toFixed(2)}px)`,
        background: c.brand,
        color: c.surface,
        fontSize: u * 3.6,
        fontWeight: 800,
        borderRadius: u * 1.6,
        padding: `${u * 1.4}px ${u * 4}px`,
        direction: 'ltr',
        boxShadow: `0 ${u}px ${u * 3}px ${c.brand}40`,
      }}
    >
      {SITE}
    </div>
  )
}

/* ── أ٢. كرت عايم فوق الدرس ────────────────────────────────────────────────
   نفس الفاتح، بس الكلام جوّه كرت أبيض عايم، ووراه أول لقطة من الدرس
   (وآخر لقطة في الخاتمة) مغبّشة. الخلفية بتقول «إحنا جوّه اللوحة»
   من غير ما تزاحم العنوان. */
function Float({ bookend, size, title, kicker, poster, last, cta = 'سهّلناها عليك' }: BookendProps) {
  if (!bookend || bookend.fade <= 0) return null
  const { kind, local, fade } = bookend
  const u = Math.min(size.w, size.h) / 100
  const intro = kind === 'intro'
  const portrait = size.h > size.w
  const img = intro ? poster : last
  const pop = easeOutCubic(progress(local, 0.1, 0.7))
  const bar = interpolate(local, [0.9, 1.6], [0, 1], easeOutCubic)

  return (
    <div style={shell(fade, paper)}>
      {img && (
        <img
          src={img}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: `blur(${u * 1.4}px)`,
            opacity: 0.45,
            transform: `scale(${interpolate(local, [0, 3], [1.12, 1.06], easeOutCubic).toFixed(4)})`,
          }}
        />
      )}
      <div style={{ position: 'absolute', inset: 0, background: `${c.bg}99` }} />
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
        <div
          style={{
            width: portrait ? size.w * 0.84 : Math.min(size.w * 0.6, u * 130),
            padding: `${u * 7}px ${u * 6}px`,
            background: c.surface,
            borderRadius: u * 4,
            border: `1px solid ${c.line}`,
            boxShadow: `0 ${u * 3}px ${u * 10}px ${c.brandDeep}26`,
            opacity: pop,
            transform: `translateY(${((1 - pop) * u * 4).toFixed(2)}px) scale(${(0.96 + pop * 0.04).toFixed(4)})`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: u * 3.4,
          }}
        >
          <Logo width={u * (intro ? 18 : 24)} color={c.brand} />
          {intro ? (
            <>
              <div style={{ fontSize: u * titleScale(title) * 0.92, fontWeight: 900, color: c.ink, lineHeight: 1.25 }}>
                <Words text={title} local={local} at={0.5} rise={u * 6} />
              </div>
              <span style={{ display: 'block', width: u * 14 * bar, height: Math.max(3, u * 0.7), borderRadius: 999, background: c.mint, marginTop: -u * 1.2 }} />
              {kicker && (
                <div style={{ opacity: progress(local, 1, 1.5), fontSize: u * 3.1, fontWeight: 500, color: c.muted, lineHeight: 1.6 }}>{kicker}</div>
              )}
            </>
          ) : (
            <>
              <div style={{ fontSize: u * 7.4, fontWeight: 900, color: c.ink, lineHeight: 1.25 }}>
                <Words text={cta} local={local} at={0.4} rise={u * 6} />
              </div>
              <SiteButton u={u} local={local} at={0.9} />
              <Socials u={u} local={local} at={1.4} color={c.brand} ring={`${c.brand}40`} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── أ٣. على الحافة ────────────────────────────────────────────────────────
   نفس الفاتح، بس الكتلة مركونة على اليمين — أول ما العين العربي بتبدأ —
   وعمود نعناعي بينزل على الحافة. العنوان أكبر، والإحساس أقرب لغلاف
   مجلة منه لكرت. */
function Edge({ bookend, size, title, kicker, cta = 'سهّلناها عليك' }: BookendProps) {
  if (!bookend || bookend.fade <= 0) return null
  const { kind, local, fade } = bookend
  const u = Math.min(size.w, size.h) / 100
  const intro = kind === 'intro'
  const drop = easeOutQuint(progress(local, 0, 0.9))
  const pad = u * 12

  return (
    <div style={shell(fade, paper)}>
      <div
        style={{
          position: 'absolute',
          width: u * 80,
          height: u * 80,
          left: -u * 25,
          top: -u * 30,
          borderRadius: 999,
          background: `radial-gradient(circle, ${c.mint}44, transparent 65%)`,
        }}
      />
      <div style={{ position: 'absolute', top: 0, right: 0, width: u * 1.8, height: size.h * drop, background: c.mint }} />
      <div style={{ position: 'absolute', top: u * 7, right: pad, opacity: progress(local, 0.1, 0.5) }}>
        <Logo width={u * 16} color={c.brand} />
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: `0 ${pad}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'flex-start',
          gap: u * 3,
        }}
      >
        {intro ? (
          <>
            <div style={{ opacity: progress(local, 0.3, 0.7), fontSize: u * 2.8, fontWeight: 800, color: c.brand }}>شرح قمرة</div>
            <div style={{ fontSize: u * titleScale(title) * 1.15, fontWeight: 900, color: c.ink, lineHeight: 1.18 }}>
              <Words text={title} local={local} at={0.4} step={0.08} rise={u * 8} />
            </div>
            {kicker && (
              <div style={{ opacity: progress(local, 1, 1.5), fontSize: u * 3.4, fontWeight: 500, color: c.muted, lineHeight: 1.6 }}>{kicker}</div>
            )}
          </>
        ) : (
          <>
            <div style={{ fontSize: u * 9.4, fontWeight: 900, color: c.ink, lineHeight: 1.18 }}>
              <Words text={cta} local={local} at={0.3} step={0.08} rise={u * 8} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: u * 3, marginTop: u * 2, flexWrap: 'wrap' }}>
              <SiteButton u={u} local={local} at={0.9} />
              <Socials u={u} local={local} at={1.3} color={c.brand} ring={`${c.brand}40`} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ── أ٤. ختم اللوجو ────────────────────────────────────────────────────────
   نفس الفاتح، بس بيبدأ بلحظة: دايرة نعناعي بتنفتح في النص واللوجو جوّاها
   مع موجتين بيطلعوا منها، وبعدين بتطلع لفوق وتفسح للعنوان. افتتاحية
   بتتعرف بيها قمرة من أول ثانية. */
function Burst({ bookend, size, title, kicker, cta = 'سهّلناها عليك' }: BookendProps) {
  if (!bookend || bookend.fade <= 0) return null
  const { kind, local, fade } = bookend
  const u = Math.min(size.w, size.h) / 100
  const intro = kind === 'intro'
  const open = easeOutQuint(progress(local, 0, 0.6))
  const lift = easeOutCubic(progress(local, 0.6, 1.2))
  const r = u * 13
  const textIn = 0.8

  const rings = [0.15, 0.4].map((at, i) => {
    const p = progress(local, at, at + 1.1)
    if (p <= 0 || p >= 1) return null
    const d = r * 2 * (1 + p * 1.6)
    return (
      <span
        key={i}
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: d,
          height: d,
          marginLeft: -d / 2,
          marginTop: -d / 2,
          borderRadius: 999,
          border: `${Math.max(2, u * 0.4)}px solid ${c.mint}`,
          opacity: (1 - p) * 0.8,
        }}
      />
    )
  })

  return (
    <div style={shell(fade, paper)}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: u * 8,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: r * 2,
            height: r * 2,
            flexShrink: 0,
            marginBottom: u * 4 * lift,
          }}
        >
          {rings}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 999,
              background: c.mint,
              transform: `scale(${open.toFixed(4)})`,
              display: 'grid',
              placeItems: 'center',
              boxShadow: `0 ${u}px ${u * 4}px ${c.brand}33`,
            }}
          >
            <div style={{ opacity: progress(local, 0.25, 0.6) }}>
              <Logo width={r * 1.25} color={c.brandDeep} />
            </div>
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: u * 3,
            maxHeight: lift * size.h,
            overflow: 'visible',
            opacity: lift > 0 ? 1 : 0,
          }}
        >
          {intro ? (
            <>
              <div style={{ fontSize: u * titleScale(title), fontWeight: 900, color: c.ink, lineHeight: 1.25 }}>
                <Words text={title} local={local} at={textIn} rise={u * 6} />
              </div>
              {kicker && (
                <div style={{ opacity: progress(local, 1.3, 1.8), fontSize: u * 3.2, fontWeight: 500, color: c.muted, lineHeight: 1.6 }}>{kicker}</div>
              )}
            </>
          ) : (
            <>
              <div style={{ fontSize: u * 8, fontWeight: 900, color: c.ink, lineHeight: 1.25 }}>
                <Words text={cta} local={local} at={textIn} rise={u * 6} />
              </div>
              <SiteButton u={u} local={local} at={1.3} />
              <Socials u={u} local={local} at={1.7} color={c.brand} ring={`${c.brand}40`} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── لمحة من الشاشة ────────────────────────────────────────────────────────
   المقدمة بتوري أول لقطة من الدرس — المتفرّج بيعرف من أول ثانية هيتعلّم
   إيه وفين. والخاتمة بتوري آخر لقطة بعلامة ✓: «ده اللي عملناه».

   ── التقسيمة ──────────────────────────────────────────────────────────────
   الأفقي: الكلام عمود على اليمين (أول القراية)، واللقطة نافذة متصفّح
   كبيرة على الشمال **طالعة بره الكادر** ومايلة ناحية الكلام. اللقطة
   الصغيرة اللي في النص كانت بتتقري كصورة مصغّرة؛ الكبيرة المقصوصة
   بتتقري كمنتج حقيقي ورا الكلام.

   الطولي: الكلام فوق، والموبايل تحت طالع من الحافة السفلية — نفس فكرة
   «المنتج طالع من الكادر».

   نسختين: غامقة على تيل الهوية، وفاتحة على أرضية اللوحة. */
function Preview({ bookend, size, title, kicker, poster, last, cta = 'سهّلناها عليك', dark }: BookendProps & { dark: boolean }) {
  if (!bookend || bookend.fade <= 0) return null
  const { kind, local, fade } = bookend
  const u = Math.min(size.w, size.h) / 100
  const intro = kind === 'intro'
  const portrait = size.h > size.w
  const img = intro ? poster : last
  const ink = dark ? c.surface : c.ink
  const body = dark ? c.heroBody : c.muted
  const accent = dark ? c.mint : c.brand

  /* اللقطة بتدخل من بره الكادر وتستقر، وبعدين بتفضل تقرّب ببطء — عشان
     الكادر مايبقاش صورة ثابتة وإحنا بنقرا العنوان */
  const shotIn = easeOutCubic(progress(local, 0.1, 1.2))
  const drift = interpolate(local, [0.5, 3.6], [1, 1.035], (p) => p)
  const done = easeOutQuint(progress(local, 1.1, 1.6))

  const check = !intro && (
    <div
      style={{
        position: 'absolute',
        top: -u * 3,
        right: -u * 3,
        width: u * 10,
        height: u * 10,
        borderRadius: 999,
        background: c.mint,
        display: 'grid',
        placeItems: 'center',
        transform: `scale(${done.toFixed(4)})`,
        boxShadow: `0 0 0 ${u * 1.2}px ${dark ? c.brandDeep : c.bg}, 0 ${u}px ${u * 4}px ${c.night}55`,
      }}
    >
      <UiCheck size={u * 5.6} label="" style={{ display: 'block', color: c.brandDeep }} />
    </div>
  )

  /* نافذة متصفّح في الأفقي، وموبايل في الطولي */
  const winW = portrait ? size.w * 0.74 : size.w * 0.6
  const bar = portrait ? 0 : u * 4.4
  const frame = img && (
    <div
      style={{
        position: 'absolute',
        width: winW,
        ...(portrait
          ? { left: (size.w - winW) / 2, top: size.h * 0.5 + (1 - shotIn) * size.h * 0.3 }
          : { left: -size.w * 0.04 - (1 - shotIn) * u * 14, top: size.h * 0.16 }),
        opacity: shotIn,
        transform: portrait
          ? `scale(${drift.toFixed(4)})`
          : `perspective(${u * 300}px) rotateY(${(10 + (1 - shotIn) * 10).toFixed(2)}deg) scale(${drift.toFixed(4)})`,
        transformOrigin: portrait ? '50% 0' : '100% 50%',
      }}
    >
      <div
        style={{
          position: 'relative',
          borderRadius: portrait ? u * 6 : u * 1.6,
          overflow: 'hidden',
          background: c.surface,
          border: portrait ? `${u * 1.4}px solid ${c.brand900}` : `1px solid ${dark ? `${c.mint}40` : c.line}`,
          boxShadow: `0 ${u * 5}px ${u * 14}px ${c.night}${dark ? '99' : '33'}`,
        }}
      >
        {!portrait && (
          <div style={{ height: bar, display: 'flex', alignItems: 'center', gap: u * 0.9, padding: `0 ${u * 1.8}px`, background: c.soft, direction: 'ltr' }}>
            {[c.danger, c.amber, c.mint].map((k) => (
              <span key={k} style={{ width: u * 1.3, height: u * 1.3, borderRadius: 999, background: k, opacity: 0.85 }} />
            ))}
            <span
              style={{
                margin: '0 auto',
                fontSize: u * 1.7,
                fontWeight: 600,
                color: c.muted,
                background: c.surface,
                borderRadius: 999,
                padding: `${u * 0.4}px ${u * 4}px`,
              }}
            >
              app.qumra.cloud
            </span>
          </div>
        )}
        <img src={img} alt="" style={{ width: '100%', display: 'block' }} />
      </div>
      {check}
    </div>
  )

  const text = (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: u * 3 }}>
      <div style={{ opacity: progress(local, 0, 0.45), marginBottom: u * 2 }}>
        <Logo width={u * 17} color={dark ? c.surface : c.brand} />
      </div>
      {intro ? (
        <>
          <div
            style={{
              opacity: progress(local, 0.25, 0.65),
              fontSize: u * 2.4,
              fontWeight: 800,
              color: accent,
              border: `1px solid ${accent}4d`,
              background: `${accent}14`,
              borderRadius: 999,
              padding: `${u * 0.8}px ${u * 2.2}px`,
            }}
          >
            شرح قمرة
          </div>
          <div style={{ fontSize: u * titleScale(title), fontWeight: 900, color: ink, lineHeight: 1.2 }}>
            <Words text={title} local={local} at={0.4} rise={u * 6} />
          </div>
          {kicker && <div style={{ opacity: progress(local, 0.9, 1.4), fontSize: u * 3.1, color: body, lineHeight: 1.6 }}>{kicker}</div>}
          <span
            style={{
              display: 'block',
              width: u * 18 * interpolate(local, [1, 1.7], [0, 1], easeOutCubic),
              height: Math.max(3, u * 0.7),
              borderRadius: 999,
              background: `linear-gradient(90deg, ${c.mint}, ${c.brand})`,
              marginTop: u,
            }}
          />
        </>
      ) : (
        <>
          <div style={{ fontSize: u * (portrait ? 8.6 : 7.2), fontWeight: 900, color: ink, lineHeight: 1.2, whiteSpace: 'nowrap' }}>
            <Words text={cta} local={local} at={0.3} rise={u * 6} />
          </div>
          <div
            style={{
              opacity: progress(local, 0.9, 1.3),
              fontSize: u * 3.6,
              fontWeight: 900,
              color: dark ? c.brandDeep : c.surface,
              background: accent,
              borderRadius: u * 1.4,
              padding: `${u * 1.2}px ${u * 3.4}px`,
              direction: 'ltr',
              marginTop: u,
            }}
          >
            {SITE}
          </div>
          <Socials u={u} local={local} at={1.3} color={accent} ring={`${accent}4d`} />
        </>
      )}
    </div>
  )

  return (
    <div
      style={shell(
        fade,
        dark
          ? [
              `radial-gradient(70% 90% at ${portrait ? '50% 85%' : '22% 55%'}, ${c.brand}80, transparent 70%)`,
              'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 74px)',
              c.brandDeep,
            ].join(', ')
          : [`radial-gradient(70% 90% at ${portrait ? '50% 85%' : '22% 55%'}, ${c.mint}55, transparent 70%)`, paper].join(', '),
      )}
    >
      {frame}
      <div
        style={{
          position: 'absolute',
          ...(portrait
            ? { top: 0, left: 0, right: 0, height: size.h * 0.5, padding: `${u * 14}px ${u * 9}px 0` }
            : { top: 0, bottom: 0, right: 0, width: size.w * 0.4, padding: `0 ${u * 9}px 0 ${u * 2}px` }),
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        {text}
      </div>
    </div>
  )
}

export const BOOKENDS = {
  light: { name: 'فاتح ونضيف', desc: 'اللي اخترته — العنوان في النص كلمة كلمة', C: Light },
  float: { name: 'كرت عايم فوق الدرس', desc: 'الكلام في كرت أبيض، ووراه لقطة من الدرس مغبّشة', C: Float },
  edge: { name: 'على الحافة', desc: 'الكتلة على اليمين بعنوان أكبر، وعمود نعناعي على الحافة', C: Edge },
  burst: { name: 'ختم اللوجو', desc: 'دايرة نعناعي بتنفتح باللوجو وموجتين، وبعدين العنوان', C: Burst },
  preview: {
    name: 'لمحة من الشاشة',
    desc: 'أول لقطة من الدرس في إطار — والخاتمة آخر لقطة بعلامة ✓',
    C: (p: BookendProps) => <Preview {...p} dark />,
  },
  previewLight: {
    name: 'لمحة من الشاشة — فاتح',
    desc: 'نفس اللمحة على أرضية فاتحة، عشان تمشي مع اختيارك',
    C: (p: BookendProps) => <Preview {...p} dark={false} />,
  },
} as const

export type BookendStyle = keyof typeof BOOKENDS

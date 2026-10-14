import type { CSSProperties, ReactNode } from 'react'
import { c, fontSans } from './brand/tokens.ts'
import logo from './brand/logo.svg?raw'
import { EPISODES } from './course.ts'
import { THUMB_H, THUMB_W, THUMBS } from './thumbs.ts'

/* ============================================================================
   الصورة المصغّرة — ١٢٨٠×٧٢٠، نفس هوية كروت الفيديو: تيل غامق وخطوط
   الشبكة وتوهّج نعناعي وخط Alexandria.

   يمين: اللوجو، ورقم الحلقة، وجملة كبيرة تتقري في مقاس الموبايل،
   والكلمة المهمة متعلّمة بالنعناعي (نفس تعليم الكاريوكي في الفيديو).
   شمال: لقطة حقيقية من اللوحة في إطار متصفح مايل، وفوق ركنها أيقونة
   الحلقة من طقم قُمرة.

   `/?view=thumb&ep=2.1` — اللقطة بتتختار من `thumbShots`، و`scripts/thumbs.ts`
   بيصوّر. `ep=playlist` لصورة قائمة التشغيل.
   ========================================================================== */

const abs = (x: number, y: number, extra: CSSProperties = {}): CSSProperties => ({ position: 'absolute', left: x, top: y, ...extra })

function Stage({ children }: { children: ReactNode }) {
  return (
    <div
      data-thumb
      style={{
        position: 'relative',
        width: THUMB_W,
        height: THUMB_H,
        overflow: 'hidden',
        direction: 'rtl',
        fontFamily: fontSans,
        background: `radial-gradient(900px 620px at 22% 58%, ${c.brand}cc 0%, transparent 62%), linear-gradient(160deg, ${c.brandDeep} 0%, ${c.brand900} 100%)`,
      }}
    >
      {/* خطوط الشبكة — زي كروت المقدمة */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.045) 0 1px, transparent 1px 80px)',
        }}
      />
      {children}
    </div>
  )
}

/** لقطة اللوحة في إطار متصفح */
function Browser({ src, w, style }: { src: string; w: number; style?: CSSProperties }) {
  return (
    <div
      style={{
        width: w,
        borderRadius: 18,
        overflow: 'hidden',
        background: c.surface,
        boxShadow: `0 40px 90px ${c.night}aa, 0 0 0 1px ${c.surface}22`,
        ...style,
      }}
    >
      <div style={{ height: 34, background: c.soft, display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px', direction: 'ltr' }}>
        {['#f87171', '#fbbf24', '#34d399'].map((col) => (
          <span key={col} style={{ width: 11, height: 11, borderRadius: 999, background: col }} />
        ))}
        <span style={{ marginLeft: 14, fontSize: 13, color: c.muted2, fontFamily: fontSans }}>app.qumra.cloud</span>
      </div>
      {/* مقرّبة على يمين الصفحة — المحتوى العربي بيبدأ من هناك، فالواجهة تبان أكبر */}
      <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden' }}>
        <img src={src} alt="" style={{ position: 'absolute', top: 0, right: 0, width: '138%', display: 'block' }} />
      </div>
    </div>
  )
}

function Logo({ x, y, w }: { x: number; y: number; w: number }) {
  return <div style={abs(x, y, { width: w, height: (w * 40) / 97, color: c.surface })} dangerouslySetInnerHTML={{ __html: logo }} />
}

/** الجملة الكبيرة والكلمة المتعلّمة */
function Headline({ text, hi, size }: { text: string; hi: string; size: number }) {
  const i = text.indexOf(hi)
  const parts = i < 0 ? [text] : [text.slice(0, i), hi, text.slice(i + hi.length)]
  return (
    <div style={{ fontSize: size, fontWeight: 900, lineHeight: 1.32, color: c.surface, letterSpacing: 0 }}>
      {parts.map((p, k) =>
        k === 1 ? (
          <span
            key={k}
            style={{
              background: c.mint,
              color: c.brandDeep,
              borderRadius: size * 0.16,
              padding: `0 ${size * 0.14}px`,
              boxDecorationBreak: 'clone',
              WebkitBoxDecorationBreak: 'clone',
            }}
          >
            {p}
          </span>
        ) : (
          <span key={k}>{p}</span>
        ),
      )}
    </div>
  )
}

export function Thumb({ ep, shots }: { ep: string; shots: string[] }) {
  if (ep === 'playlist') return <PlaylistThumb shots={shots} />
  const shot = shots[0]
  const e = EPISODES.find((x) => x.code === ep)
  const t = THUMBS[ep]
  if (!e || !t) return <div style={{ padding: 40 }}>مافيش حلقة «{ep}»</div>
  const size = t.text.length > 15 ? 92 : t.text.length > 11 ? 104 : 120
  const I = t.icon

  return (
    <Stage>
      {/* اللقطة — مايلة ناحية الكلام وخارجة من الحافة */}
      <div style={abs(-70, 150, { perspective: 1400 })}>
        {shot && <Browser src={shot} w={700} style={{ transform: 'rotateY(16deg) rotateZ(-2deg)', transformOrigin: '0 50%' }} />}
      </div>

      {/* أيقونة الحلقة فوق ركن اللقطة */}
      <div
        style={abs(470, 430, {
          width: 168,
          height: 168,
          borderRadius: 44,
          background: c.surface,
          display: 'grid',
          placeItems: 'center',
          boxShadow: `0 26px 60px ${c.night}99, 0 0 0 10px ${c.mint}33`,
          transform: 'rotate(-6deg)',
        })}
      >
        <I size={104} label="" color={c.brand} accent={c.amber} />
      </div>

      {/* الكلام */}
      <div style={abs(640, 0, { width: 580, height: THUMB_H, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 })}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              fontSize: 30,
              fontWeight: 900,
              color: c.brandDeep,
              background: c.amber,
              borderRadius: 999,
              padding: '6px 22px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            الحلقة <span style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{e.code}</span>
          </span>
          <span style={{ fontSize: e.unit.title.length > 24 ? 21 : 26, fontWeight: 700, color: c.heroBody, lineHeight: 1.35 }}>{e.unit.title}</span>
        </div>
        <Headline text={t.text} hi={t.hi} size={size} />
      </div>

      <Logo x={THUMB_W - 210} y={42} w={170} />
      <div style={abs(40, 48, { fontSize: 26, fontWeight: 800, color: c.mint, direction: 'rtl' })}>كورس قُمرة</div>
    </Stage>
  )
}

/** صورة قائمة التشغيل: موزاييك لقطات من الكورس كله */
function PlaylistThumb({ shots }: { shots: string[] }) {
  const cols = 3
  return (
    <Stage>
      <div style={abs(-120, -60, { perspective: 1600 })}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, 300px)`,
            gap: 22,
            transform: 'rotateY(18deg) rotateZ(-8deg)',
            transformOrigin: '0 50%',
            opacity: 0.95,
          }}
        >
          {shots.slice(0, 12).map((s, i) => (
            <img
              key={i}
              src={s}
              alt=""
              style={{ width: 300, height: 169, objectFit: 'cover', objectPosition: '100% 0', borderRadius: 14, boxShadow: `0 18px 40px ${c.night}aa` }}
            />
          ))}
        </div>
      </div>
      {/* تظليل عشان الكلام يتقري فوق الموزاييك */}
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(270deg, ${c.brandDeep} 38%, ${c.brandDeep}cc 55%, transparent 80%)` }} />

      <div style={abs(500, 0, { width: 720, height: THUMB_H, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 24 })}>
        <div style={{ width: 230, height: (230 * 40) / 97, color: c.surface }} dangerouslySetInnerHTML={{ __html: logo }} />
        <Headline text="كورس قُمرة كامل" hi="كامل" size={100} />
        <div style={{ fontSize: 34, fontWeight: 800, color: c.heroBody, lineHeight: 1.5 }}>
          <span style={{ color: c.amber }}>{EPISODES.length} حلقة</span> من أول حساب لحد ما متجرك يبيع
        </div>
      </div>
    </Stage>
  )
}

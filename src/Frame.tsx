import { c, fontSans } from './brand/tokens.ts'
import { sample } from './engine/sample.ts'
import type { Timeline } from './engine/types.ts'
import { DESIGN } from './design.ts'
import { BOOKENDS } from './layers/bookends.tsx'
import { CAPTIONS } from './layers/captions.tsx'
import { Scene } from './layers/Scene.tsx'
import { Cursor, Progress, Ripples, Spotlight, Touch, unitFor } from './layers/Overlays.tsx'

/** رابط لقطة على القرص — `public/shots/<id>/<file>` */
export const shotUrl = (id: string, file: string) => `/shots/${id}/${file}`

/**
 * الفريم.
 *
 * دي كل الصورة عند لحظة واحدة: اللقطة جوّه تحويل الكاميرا، والطبقات
 * الفوقية بره التحويل. مافيش انتقالات CSS ولا keyframes — أي حركة
 * شايفها جاية من إن `t` اتغيّرت والقيم اتحسبت من جديد.
 *
 * نفس المكوّن في المعاينة وفي التصدير. الفرق الوحيد مين بيمرّر `t`.
 */
const Caption = CAPTIONS[DESIGN.caption].C
const Bookend = BOOKENDS[DESIGN.bookend].C

export function Frame({ tl, t }: { tl: Timeline; t: number }) {
  const { w: W, h: H } = tl
  const f = sample(tl, t)
  const unit = unitFor(W)
  const { plate, cam } = f

  /* الكاميرا: النقطة المركزية في نص الكادر، وكل حاجة متكبّرة حواليها */
  const tx = W / 2 - cam.f.x * cam.s
  const ty = H / 2 - cam.f.y * cam.s

  const img = (file: string, style: React.CSSProperties) => (
    <img
      key={file}
      src={shotUrl(tl.id, file)}
      alt=""
      draggable={false}
      style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, display: 'block', ...style }}
    />
  )

  /* التمرير: اللقطة القديمة بتطلع لفوق وتبهت، والجديدة جاية من تحت —
     إحساس بالحركة من غير ما نحتاج نعرف الصفحة اتمرّرت قد إيه بالظبط */
  const drift = H * 0.06
  const layers =
    !plate.file ? null : plate.p >= 1 || !plate.prev || plate.mode === 'cut' ? (
      img(plate.file, {})
    ) : plate.mode === 'scroll' ? (
      <>
        {img(plate.prev, { opacity: 1 - plate.p, transform: `translateY(${(-drift * plate.p).toFixed(2)}px)` })}
        {img(plate.file, { opacity: plate.p, transform: `translateY(${(drift * (1 - plate.p)).toFixed(2)}px)` })}
      </>
    ) : (
      <>
        {img(plate.prev, {})}
        {img(plate.file, { opacity: plate.p })}
      </>
    )

  return (
    <div
      data-frame
      style={{
        position: 'relative',
        width: W,
        height: H,
        overflow: 'hidden',
        background: c.bg,
        fontFamily: fontSans,
        /* الفريم مساحة إحداثيات مش نص: في صفحة RTL العنصر الأعرض من
           غلافه بيتعلّق من اليمين ويطلع بره من الشمال. الطبقات اللي
           فيها كلام بتحدّد اتجاهها بنفسها. */
        direction: 'ltr',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: W,
          height: H,
          transformOrigin: '0 0',
          transform: `translate(${tx.toFixed(3)}px, ${ty.toFixed(3)}px) scale(${cam.s.toFixed(5)})`,
        }}
      >
        {/* فيديو كله مشاهد (ريلز) — أرضية الهوية بدل رسالة «لسه مالقطناش» */}
        {layers ?? (tl.capture === 'none' && tl.scenes.length ? <div style={{ position: 'absolute', inset: 0, background: c.brandDeep }} /> : <Missing tl={tl} />)}
      </div>

      <Spotlight spot={f.spot} unit={unit} />
      <Ripples ripples={f.ripples} unit={unit} />
      {tl.touch ? <Touch {...f.cursor} size={unit * 2} /> : <Cursor {...f.cursor} size={unit * 1.5} />}
      <Scene scene={f.scene} size={{ w: W, h: H }} />
      <Caption caption={f.caption} w={W} h={H} spot={f.spot} />
      {tl.bookends && <Progress p={f.progress} w={W} h={H} />}
      <Bookend
        bookend={f.bookend}
        size={{ w: W, h: H }}
        title={tl.title}
        kicker={tl.kicker}
        poster={tl.swaps[0] && shotUrl(tl.id, tl.swaps[0].file)}
        last={tl.swaps.at(-1) && shotUrl(tl.id, tl.swaps.at(-1)!.file)}
      />
    </div>
  )
}

/** مافيش لقطات لسه — الدرس بيتعرض بالكابشنز والحركة على أرضية فاضية */
function Missing({ tl }: { tl: Timeline }) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        direction: 'rtl',
        color: c.muted,
        background: `repeating-linear-gradient(90deg, ${c.line} 0 1px, transparent 1px 74px), ${c.bg}`,
        fontSize: Math.max(16, tl.w * 0.016),
        fontWeight: 600,
        textAlign: 'center',
        lineHeight: 1.8,
      }}
    >
      <div>
        لسه مالقطناش app.qumra.cloud للدرس ده
        <div dir="ltr" style={{ color: c.brand, fontWeight: 800 }}>
          pnpm capture {tl.id}
        </div>
      </div>
    </div>
  )
}

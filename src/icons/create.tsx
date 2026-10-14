import { createElement as h, useId, useMemo, type CSSProperties, type ReactElement, type ReactNode, type SVGProps } from 'react'

/* ============================================================================
   أيقونات قُمرة — المحرّك.

   كل أيقونة شجرة SVG على شبكة ٣٢×٣٢: `[وسم، خصائص، أبناء]`. الطقم بدأ
   نسخة من `qumra-icons` (أيقونات فنار ١٫١٩) وبيكمل هنا بنفس الأسلوب.

   الفرق عن فنار: مفيش CSS ولا حركة خالص. الفيديو بيترسم فريم فريم كدالة
   في الزمن، فأي حركة لازم تيجي من المشهد نفسه (scale/opacity على الحاوية).

   الألوان:
   · `color` (أو `style.color`) — جسم أيقونات `ui-*` (currentColor).
   · `accent` — التفصيلة (`--qi-accent`)، والافتراضي الكهرماني.
   · `mono` — رمادي باهت، للعنصر اللي لسه ماتفعّلش.
   ========================================================================== */

export type IconNode = [string, Record<string, unknown>, IconNode[]?]

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  /** المقاس بالبكسل أو بأي وحدة CSS — الافتراضي ٣٢ */
  size?: number | string
  /** لون التفصيلة — الافتراضي الكهرماني */
  accent?: string
  /** رمادي باهت */
  mono?: boolean
  /** نص aria-label — الافتراضي الاسم العربي؛ "" = زخرفة */
  label?: string
}

export type QumraIcon = ((props: IconProps) => ReactElement) & { iconName: string; label: string }

export const ACCENT = '#E8A94F'

/** معرّفات التدرّج جوه SVG عامّة على مستوى الصفحة — كل نسخة لازم لاحقة خاصة بيها */
function build(node: IconNode, uid: string, key: number): ReactNode {
  const [type, props, kids] = node
  const p: Record<string, unknown> = { key }
  for (const k in props) {
    let v = props[k]
    if (k === 'id') v = `${v}-${uid}`
    else if (typeof v === 'string' && v.includes('url(#')) v = v.replace(/url\(#([\w-]+)\)/g, (_, g) => `url(#${g}-${uid})`)
    p[k] = v
  }
  return h(type, p, kids?.map((c, i) => build(c, uid, i)))
}

export function icon(iconName: string, label: string, tree: IconNode[]): QumraIcon {
  function Icon({ size = 32, accent, mono, label: aria, color, style, ...rest }: IconProps) {
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
    const children = useMemo(() => tree.map((n, i) => build(n, uid, i)), [uid])
    const s: CSSProperties = {
      color,
      ...(accent ? ({ '--qi-accent': accent } as CSSProperties) : null),
      ...(mono ? { filter: 'grayscale(1)', opacity: 0.62 } : null),
      ...style,
    }
    return h(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 32 32',
        width: size,
        height: size,
        overflow: 'visible',
        role: aria === '' ? 'presentation' : 'img',
        'aria-label': aria === '' ? undefined : (aria ?? label),
        'aria-hidden': aria === '' ? true : undefined,
        'data-icon': iconName,
        style: s,
        ...rest,
      },
      children,
    )
  }
  return Object.assign(Icon, { iconName, label })
}

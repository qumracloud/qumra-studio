/* ============================================================================
   ألوان هوية قمرة — منقولة من `packages/qumra-manara/src/tokens.css` (الوضع
   الفاتح). نفس الأسماء اللي في الاستوديو الأصلي، فأي طبقة بتتنقل بينهم
   من غير تعديل. مفيش لون بالإيد في أي طبقة: كله من هنا.
   ========================================================================== */

export const c = {
  surface: '#ffffff',
  bg: '#f7f9f9',
  line: '#edf1f1',
  ink: '#020809',
  ink2: '#3d4545',
  muted: '#5f6a6a',
  muted2: '#687373',
  soft: '#eaf2f3',
  brandInk: '#0f4a4e',
  brand: '#207982',
  brand900: '#0a2528',
  brandDeep: '#0b3b3e',
  tint: '#f4faf8',
  mint: '#7dd3c0',
  amber: '#f8ac33',
  danger: '#c94134',
  night: '#0b0f12',
  heroBody: '#bfd9d8',
  heroMeta: '#8fb3b2',
  heroDim: '#5e7a79',
} as const

export const fontSans = '"Alexandria", system-ui, sans-serif'

/** شفافية ٠–١ ← → زوج هيكس، عشان الألوان تفضل جاية من التوكنز */
export function alpha(a: number) {
  return Math.round(Math.min(Math.max(a, 0), 1) * 255)
    .toString(16)
    .padStart(2, '0')
}

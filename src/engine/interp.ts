import { easeInOutCubic, type Ease } from './ease.ts'

export const clamp = (v: number, min: number, max: number) =>
  v < min ? min : v > max ? max : v

/** موقعك بين لحظتين، مقصوص على [٠،١] — بيرجّع ١ لو الوقت عدّى النهاية */
export function progress(t: number, t0: number, t1: number) {
  if (t1 <= t0) return t >= t1 ? 1 : 0
  return clamp((t - t0) / (t1 - t0), 0, 1)
}

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p

/**
 * القيمة عند لحظة معيّنة.
 *
 * دي العملية الوحيدة اللي بتحرّك أي حاجة في المشروع. مفيش حاجة
 * «بتتحرّك» — كل قيمة بتتحسب من `t` كل فريم من الأول.
 */
export function interpolate(
  t: number,
  [t0, t1]: [number, number],
  [v0, v1]: [number, number],
  ease: Ease = easeInOutCubic,
) {
  return lerp(v0, v1, ease(progress(t, t0, t1)))
}

/** ظهور واختفاء: بتطلع من ٠ لـ١، تفضل ١، وترجع ٠ قبل النهاية */
export function fade(t: number, t0: number, t1: number, dur = 0.28) {
  if (t < t0 || t > t1) return 0
  const span = Math.min(dur, (t1 - t0) / 2)
  return Math.min(progress(t, t0, t0 + span), 1 - progress(t, t1 - span, t1))
}

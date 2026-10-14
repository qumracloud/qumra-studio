import { useEffect, useRef } from 'react'
import type { Timeline } from './engine/types.ts'

/**
 * الصوت في المعاينة.
 *
 * الساعة هي المصدر والصوت تابع — نفس قاعدة الأصل. كل فريم بنسأل «إيه
 * المفروض يتسمع عند `t`؟» ونظبّط المشغّل على الإجابة، فالسحب على الشريط
 * شغّال: تقف على ١٢٫٤ث، الصوت بيروح للحظة دي في سطرها.
 *
 * التصحيح بيحصل بس لو الفرق عدّى ٢٠٠ms — التصحيح كل فريم بيعمل تقطيع
 * مسموع، وتحت كده محدش بيحسّه.
 */
export function useVoice(tl: Timeline, t: number, playing: boolean, speed: number, muted: boolean) {
  const ref = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (!tl.audio) return
    const a = new Audio(`/voice/${tl.id}/${tl.audio}`)
    a.preload = 'auto'
    ref.current = a
    return () => {
      a.pause()
      ref.current = null
    }
  }, [tl.id, tl.audio])

  useEffect(() => {
    const a = ref.current
    if (!a) return
    const line = tl.speech.find((s) => t >= s.t0 && t < s.t0 + (s.to - s.from))
    if (!playing || muted || !line) {
      if (!a.paused) a.pause()
      return
    }
    const want = line.from + (t - line.t0)
    a.playbackRate = speed
    if (Math.abs(a.currentTime - want) > 0.2) a.currentTime = want
    if (a.paused) void a.play().catch(() => {})
  }, [tl, t, playing, speed, muted])
}

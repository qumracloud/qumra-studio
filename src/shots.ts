import type { Capture, Timeline } from './engine/types.ts'
import type { VoiceManifest } from './engine/voice.ts'
import { shotUrl } from './Frame.tsx'

/** بيان اللقط من القرص — `null` لو الدرس لسه مااتلقطش */
export async function loadCapture(id: string): Promise<Capture | null> {
  try {
    const r = await fetch(`/shots/${id}/manifest.json`, { cache: 'no-store' })
    if (!r.ok || !r.headers.get('content-type')?.includes('json')) return null
    return (await r.json()) as Capture
  } catch {
    return null
  }
}

/** بيان الصوت — `null` لو الدرس صامت */
export async function loadVoice(id: string): Promise<VoiceManifest | null> {
  try {
    const r = await fetch(`/voice/${id}/manifest.json`, { cache: 'no-store' })
    if (!r.ok || !r.headers.get('content-type')?.includes('json')) return null
    return (await r.json()) as VoiceManifest
  } catch {
    return null
  }
}

/**
 * تحميل كل اللقطات قبل أول فريم.
 *
 * صورة لسه بتنزل وقت التصدير = فريم أبيض في الفيديو. فبنفكّها كلها
 * مقدّماً، والمتصفح بيفضل ماسكها في الذاكرة.
 */
export async function preload(tl: Timeline) {
  const files = [...new Set(tl.swaps.map((s) => s.file))]
  await Promise.all(
    files.map((f) => {
      const img = new Image()
      img.src = shotUrl(tl.id, f)
      return img.decode().catch(() => {})
    }),
  )
}

/** الخط لازم يكون نازل قبل أول كابشن، وإلا أول فريمات بتترسم بخط النظام */
export async function loadFonts() {
  await Promise.all(
    ['500', '700', '800', '900'].map((w) => document.fonts.load(`${w} 24px Alexandria`, 'أبجد').catch(() => [])),
  )
  await document.fonts.ready
}

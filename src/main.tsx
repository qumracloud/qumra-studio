import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { compile } from './engine/compile.ts'
import { Frame } from './Frame.tsx'
import { LESSONS } from './lessons/index.ts'
import { loadCapture, loadFonts, loadVoice, preload } from './shots.ts'
import { Course } from './Course.tsx'
import { Designs } from './Designs.tsx'
import { Gallery } from './Gallery.tsx'
import { Icons } from './Icons.tsx'
import { Studio } from './Studio.tsx'
import { Thumb } from './Thumb.tsx'
import { thumbShots } from './thumbs.ts'
import { EPISODES } from './course.ts'

declare global {
  interface Window {
    __ready?: boolean
    __meta?: {
      title: string
      w: number
      h: number
      fps: number
      duration: number
      audio: string | null
      speech: { t0: number; from: number; to: number }[]
    }
    __setFrame?: (t: number) => Promise<void>
  }
}

const root = createRoot(document.getElementById('root')!)
const q = new URLSearchParams(location.search)

if (q.get('render')) {
  /* ── وضع التصدير ────────────────────────────────────────────────────
     الفريم لوحده على الصفحة، والساعة في إيد الـCLI: `__setFrame(t)`
     بترسم اللحظة دي بالظبط وبتستنّى الصور قبل ما ترجع. */
  const lesson = LESSONS.find((l) => l.id === q.get('lesson')) ?? LESSONS[0]
  const [cap, voice] = await Promise.all([loadCapture(lesson.id), loadVoice(lesson.id)])
  const tl = compile(lesson, cap, voice)
  await Promise.all([preload(tl), loadFonts()])

  const draw = (t: number) => flushSync(() => root.render(<Frame tl={tl} t={t} />))
  window.__setFrame = async (t) => {
    draw(t)
    const imgs = [...document.querySelectorAll<HTMLImageElement>('[data-frame] img')]
    await Promise.all(imgs.map((i) => (i.complete ? null : i.decode().catch(() => {}))))
  }
  draw(0)
  window.__meta = {
    title: lesson.title,
    w: tl.w,
    h: tl.h,
    fps: tl.fps,
    duration: tl.duration,
    audio: tl.audio,
    speech: tl.speech,
  }
  window.__ready = true
} else if (q.get('view') === 'thumb') {
  /* ── الصورة المصغّرة ── `scripts/thumbs.ts` بيستنّى `__ready` ويصوّر */
  const ep = q.get('ep') ?? '1.1'
  const [shots] = await Promise.all([thumbShots(ep, EPISODES), loadFonts()])
  flushSync(() => root.render(<Thumb ep={ep} shots={shots} />))
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
  window.__ready = true
} else {
  const view = q.get('view')
  root.render(
    view === 'videos' ? <Gallery /> : view === 'designs' ? <Designs /> : view === 'course' ? <Course /> : view === 'icons' ? <Icons /> : <Studio />,
  )
}

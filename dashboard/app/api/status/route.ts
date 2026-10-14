import { requireUser, route } from '@/lib/auth'
import { keysStatus } from '@/lib/config'
import { flaggedLines, studioStatus } from '@/lib/studio'

export const GET = route(async (req: Request) => {
  await requireUser()
  const id = new URL(req.url).searchParams.get('id')
  const lessons = await studioStatus()
  if (id) {
    const lesson = lessons.find((l) => l.id === id)
    if (!lesson) return Response.json({ error: 'مافيش فيديو بالاسم ده' }, { status: 404 })
    return Response.json({ lesson, flagged: flaggedLines(id) })
  }
  return Response.json({ lessons, keys: keysStatus() })
})

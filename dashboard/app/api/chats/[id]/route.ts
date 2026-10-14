import { requireUser, route } from '@/lib/auth'
import { chatLog, getChat, isRunning, pendingFor } from '@/lib/agent'

type Ctx = { params: Promise<{ id: string }> }

export const GET = route(async (_req: Request, { params }: Ctx) => {
  await requireUser()
  const { id } = await params
  const chat = getChat(id)
  if (!chat) return Response.json({ error: 'المحادثة مش موجودة' }, { status: 404 })
  const pending = new Set(pendingFor(id))
  /* طلبات موافقة اتقفلت من غير ما تترد (السيرفر اتعاد تشغيله) بتظهر مقفولة */
  const log = chatLog(id)
  const answered = new Set(log.flatMap((e) => (e.t === 'approval_done' ? [e.requestId] : [])))
  return Response.json({
    chat,
    log,
    running: isRunning(id),
    open: log.flatMap((e) => (e.t === 'approval' && pending.has(e.requestId) && !answered.has(e.requestId) ? [e.requestId] : [])),
  })
})

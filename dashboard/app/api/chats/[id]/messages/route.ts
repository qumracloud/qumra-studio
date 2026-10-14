import { requireUser, route } from '@/lib/auth'
import { getChat, isRunning, sendMessage } from '@/lib/agent'

type Ctx = { params: Promise<{ id: string }> }

export const POST = route(async (req: Request, { params }: Ctx) => {
  const user = await requireUser()
  const { id } = await params
  const { text } = (await req.json()) as { text: string }
  if (!text?.trim()) throw new Error('اكتب رسالتك')
  if (!getChat(id)) return Response.json({ error: 'المحادثة مش موجودة' }, { status: 404 })
  if (isRunning(id)) throw new Error('الوكيل لسه شغّال — استنّاه أو وقّفه')
  void sendMessage(id, text.trim(), user).catch(() => {})
  return Response.json({ ok: true })
})

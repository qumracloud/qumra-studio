import { requireUser, route } from '@/lib/auth'
import { createChat, isRunning, listChats, sendMessage } from '@/lib/agent'

export const GET = route(async () => {
  await requireUser()
  return Response.json({ chats: listChats().map((c) => ({ ...c, running: isRunning(c.id) })) })
})

/** محادثة جديدة بأول رسالة — الوكيل بيبدأ في الخلفية والصفحة بتتابع بالبث */
export const POST = route(async (req: Request) => {
  const user = await requireUser()
  const { text } = (await req.json()) as { text: string }
  if (!text?.trim()) throw new Error('اكتب طلبك')
  const chat = createChat(user, text.trim().split('\n')[0])
  void sendMessage(chat.id, text.trim(), user).catch(() => {})
  return Response.json({ chat })
})

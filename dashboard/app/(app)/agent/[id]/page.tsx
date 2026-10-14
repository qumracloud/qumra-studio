import { notFound } from 'next/navigation'
import { ChatView } from '@/components/ChatView'
import { chatLog, getChat, isRunning, pendingFor } from '@/lib/agent'
import { currentUser } from '@/lib/auth'
import { studioStatus } from '@/lib/studio'

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const chat = getChat(id)
  if (!chat) notFound()
  const [user, lessons] = await Promise.all([currentUser(), studioStatus()])
  const log = chatLog(id)
  const pending = new Set(pendingFor(id))
  return (
    <ChatView
      key={id}
      initial={{ chat, log, running: isRunning(id), open: log.flatMap((e) => (e.t === 'approval' && pending.has(e.requestId) ? [e.requestId] : [])) }}
      lessonIds={lessons.map((l) => l.id)}
      isAdmin={user?.role === 'admin'}
    />
  )
}

import { requireUser, route } from '@/lib/auth'
import { answerApproval } from '@/lib/agent'

export const POST = route(async (req: Request) => {
  const user = await requireUser()
  const { requestId, allow } = (await req.json()) as { requestId: string; allow: boolean }
  answerApproval(requestId, !!allow, user)
  return Response.json({ ok: true })
})

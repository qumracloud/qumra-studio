import { requireUser, route } from '@/lib/auth'
import { stopChat } from '@/lib/agent'

type Ctx = { params: Promise<{ id: string }> }

export const POST = route(async (_req: Request, { params }: Ctx) => {
  await requireUser()
  stopChat((await params).id)
  return Response.json({ ok: true })
})

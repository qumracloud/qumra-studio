import { deleteUser, HttpError, requireUser, route, setPassword } from '@/lib/auth'

type Ctx = { params: Promise<{ id: string }> }

export const DELETE = route(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser('admin')
  const { id } = await params
  if (id === me.id) throw new HttpError(400, 'ماينفعش تمسح حسابك وانت داخل بيه')
  deleteUser(id)
  return Response.json({ ok: true })
})

/** تغيير الباسورد — المدير لأي حد، وكل واحد لنفسه */
export const PATCH = route(async (req: Request, { params }: Ctx) => {
  const me = await requireUser()
  const { id } = await params
  if (id !== me.id && me.role !== 'admin') throw new HttpError(403, 'الصلاحية دي للمدير بس')
  const { password } = (await req.json()) as { password: string }
  setPassword(id, password)
  return Response.json({ ok: true })
})

import { createUser, listUsers, publicUser, requireUser, route, type Role } from '@/lib/auth'

export const GET = route(async () => {
  await requireUser('admin')
  return Response.json({ users: listUsers().map(publicUser) })
})

export const POST = route(async (req: Request) => {
  await requireUser('admin')
  const body = (await req.json()) as { email: string; name: string; password: string; role: Role }
  const user = createUser({ ...body, role: body.role === 'admin' ? 'admin' : 'editor' })
  return Response.json({ user: publicUser(user) })
})

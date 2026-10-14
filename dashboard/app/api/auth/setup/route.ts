import { cookies } from 'next/headers'
import { COOKIE, cookieOptions, createUser, hasUsers, publicUser, route, sessionToken } from '@/lib/auth'

/** أول مدير — بيشتغل مرة واحدة بس، لما مافيش أي مستخدم */
export const POST = route(async (req: Request) => {
  if (hasUsers()) return Response.json({ error: 'اللوحة متجهّزة بالفعل — سجّل دخول' }, { status: 409 })
  const body = (await req.json()) as { email: string; name: string; password: string }
  const user = createUser({ ...body, role: 'admin' })
  ;(await cookies()).set(COOKIE, sessionToken(user.id), cookieOptions)
  return Response.json({ user: publicUser(user) })
})

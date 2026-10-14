import { cookies } from 'next/headers'
import { COOKIE, cookieOptions, publicUser, route, sessionToken, verify } from '@/lib/auth'

export const POST = route(async (req: Request) => {
  const { email, password } = (await req.json()) as { email?: string; password?: string }
  const user = email && password ? verify(email, password) : null
  if (!user) return Response.json({ error: 'الإيميل أو الباسورد غلط' }, { status: 401 })
  ;(await cookies()).set(COOKIE, sessionToken(user.id), cookieOptions)
  return Response.json({ user: publicUser(user) })
})

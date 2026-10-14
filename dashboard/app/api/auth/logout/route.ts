import { cookies } from 'next/headers'
import { COOKIE, route } from '@/lib/auth'

export const POST = route(async () => {
  ;(await cookies()).delete(COOKIE)
  return Response.json({ ok: true })
})

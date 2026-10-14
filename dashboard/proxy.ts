import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE, readToken } from './lib/auth'

/**
 * كل صفحة ومسار API محتاجين دخول — ما عدا صفحات الدخول والإعداد نفسها.
 * التوقيع بيتراجع هنا (Node) قبل ما الطلب يوصل لأي حاجة.
 */
const OPEN = ['/login', '/setup', '/api/auth/']

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (OPEN.some((p) => pathname === p || pathname.startsWith(p))) return NextResponse.next()
  if (readToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next()
  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'سجّل دخول الأول' }, { status: 401 })
  const url = req.nextUrl.clone()
  url.pathname = '/login'
  url.search = pathname === '/' ? '' : `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ['/((?!_next/|favicon.ico|brand/).*)'],
}

import 'server-only'
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { cookies } from 'next/headers'
import { dataPath, readJson, writeJson } from './config'

/* ============================================================================
   الدخول — حسابات محلية في `data/users.json`.

   · الباسورد متخزّن scrypt بملح لكل مستخدم، مش نص.
   · الجلسة كوكي موقّع (HMAC) فيه رقم المستخدم والانتهاء — مافيش جدول
     جلسات. السر بيتولّد مرة في `data/secret` (مقروء لصاحب الجهاز بس).
   · أول دخول على اللوحة من غير مستخدمين = صفحة الإعداد بتعمل المدير.

   الأدوار: admin (المستخدمين والإعدادات والصوت اللي بيصرف رصيد)،
   editor (الوكيل والتصدير والمراجعة).
   ========================================================================== */

export type Role = 'admin' | 'editor'

export interface User {
  id: string
  email: string
  name: string
  role: Role
  salt: string
  hash: string
  createdAt: string
}

export type PublicUser = Omit<User, 'salt' | 'hash'>

export const COOKIE = 'qs_session'
const MAX_AGE = 60 * 60 * 24 * 14

const USERS = () => dataPath('users.json')

function secret(): Buffer {
  const p = dataPath('secret')
  if (!existsSync(p)) writeJson(p, randomBytes(48).toString('hex'), true)
  return Buffer.from(JSON.parse(readFileSync(p, 'utf8')) as string, 'hex')
}

export const listUsers = (): User[] => readJson<User[]>(USERS(), [])
export const hasUsers = () => listUsers().length > 0
export const publicUser = ({ salt: _s, hash: _h, ...u }: User): PublicUser => u

const hashOf = (password: string, salt: string) => scryptSync(password, salt, 64).toString('hex')

export function createUser(input: { email: string; name: string; password: string; role: Role }): User {
  const email = input.email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('الإيميل مش صحيح')
  if (input.password.length < 8) throw new Error('الباسورد لازم ٨ حروف على الأقل')
  if (!input.name.trim()) throw new Error('اكتب الاسم')
  const users = listUsers()
  if (users.some((u) => u.email === email)) throw new Error('الإيميل ده متسجّل قبل كده')
  const salt = randomBytes(16).toString('hex')
  const user: User = { id: randomUUID(), email, name: input.name.trim(), role: input.role, salt, hash: hashOf(input.password, salt), createdAt: new Date().toISOString() }
  writeJson(USERS(), [...users, user], true)
  return user
}

export function deleteUser(id: string) {
  const users = listUsers()
  const left = users.filter((u) => u.id !== id)
  if (!left.some((u) => u.role === 'admin')) throw new Error('لازم يفضل مدير واحد على الأقل')
  writeJson(USERS(), left, true)
}

export function setPassword(id: string, password: string) {
  if (password.length < 8) throw new Error('الباسورد لازم ٨ حروف على الأقل')
  const users = listUsers().map((u) => {
    if (u.id !== id) return u
    const salt = randomBytes(16).toString('hex')
    return { ...u, salt, hash: hashOf(password, salt) }
  })
  writeJson(USERS(), users, true)
}

export function verify(email: string, password: string): User | null {
  const u = listUsers().find((x) => x.email === email.trim().toLowerCase())
  /* نفس الحساب حتى لو الإيميل مش موجود — عشان الوقت مايكشفش الحسابات */
  const expected = Buffer.from(u?.hash ?? '0'.repeat(128), 'hex')
  const got = Buffer.from(hashOf(password, u?.salt ?? 'x'), 'hex')
  return u && timingSafeEqual(expected, got) ? u : null
}

/* ── الكوكي الموقّع ─────────────────────────────────────────────────── */

const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url')

export function sessionToken(userId: string) {
  const payload = Buffer.from(JSON.stringify({ u: userId, e: Date.now() + MAX_AGE * 1000 })).toString('base64url')
  return `${payload}.${sign(payload)}`
}

export function readToken(token: string | undefined): string | null {
  if (!token) return null
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null
  const want = Buffer.from(sign(payload))
  const have = Buffer.from(sig)
  if (want.length !== have.length || !timingSafeEqual(want, have)) return null
  try {
    const { u, e } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { u: string; e: number }
    return e > Date.now() ? u : null
  } catch {
    return null
  }
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: MAX_AGE,
  secure: process.env.NODE_ENV === 'production' && process.env.DASHBOARD_INSECURE_COOKIE !== '1',
}

/** المستخدم الحالي من الكوكي — null لو مش داخل */
export async function currentUser(): Promise<User | null> {
  const id = readToken((await cookies()).get(COOKIE)?.value)
  return id ? (listUsers().find((u) => u.id === id) ?? null) : null
}

/** للـAPI: المستخدم أو خطأ ٤٠١/٤٠٣ */
export async function requireUser(role?: Role): Promise<User> {
  const u = await currentUser()
  if (!u) throw new HttpError(401, 'سجّل دخول الأول')
  if (role === 'admin' && u.role !== 'admin') throw new HttpError(403, 'الصلاحية دي للمدير بس')
  return u
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

/** غلاف لمسارات الـAPI: أي خطأ بيرجع JSON برسالة عربي */
export function route<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args)
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 400
      return Response.json({ error: err instanceof Error ? err.message : 'حصل خطأ' }, { status })
    }
  }
}

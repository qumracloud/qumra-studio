import { createReadStream, statSync } from 'node:fs'
import { Readable } from 'node:stream'
import { requireUser, route } from '@/lib/auth'
import { mediaPath } from '@/lib/studio'

type Ctx = { params: Promise<{ kind: string; name: string }> }

/** الفيديوهات بـRange عشان السحب في المشغّل يشتغل من غير ما ينزّل الفيديو كله */
export const GET = route(async (req: Request, { params }: Ctx) => {
  await requireUser()
  const { kind, name } = await params
  if (kind !== 'video' && kind !== 'preview' && kind !== 'thumb') return new Response('not found', { status: 404 })
  const path = mediaPath(kind, decodeURIComponent(name))
  if (!path) return new Response('not found', { status: 404 })
  const size = statSync(path).size
  const type = kind === 'thumb' ? 'image/jpeg' : 'video/mp4'
  const headers = { 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=60' }
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') ?? '')
  if (range && kind !== 'thumb') {
    const start = range[1] ? Number(range[1]) : 0
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
    if (start >= size || end < start) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } })
    const body = Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream
    return new Response(body, { status: 206, headers: { ...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1) } })
  }
  return new Response(Readable.toWeb(createReadStream(path)) as ReadableStream, { headers: { ...headers, 'content-length': String(size) } })
})

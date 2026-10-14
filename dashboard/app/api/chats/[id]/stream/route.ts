import { requireUser, route } from '@/lib/auth'
import { isRunning, subscribe, type LiveEvent } from '@/lib/agent'

type Ctx = { params: Promise<{ id: string }> }

/** بث مباشر (SSE) لأحداث المحادثة — الكتابة الحيّة والأدوات وطلبات الموافقة */
export const GET = route(async (req: Request, { params }: Ctx) => {
  await requireUser()
  const { id } = await params
  const enc = new TextEncoder()
  let close = () => {}
  const stream = new ReadableStream({
    start(ctrl) {
      const send = (e: LiveEvent) => {
        try {
          ctrl.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`))
        } catch {
          close()
        }
      }
      send({ t: 'running', running: isRunning(id) })
      const off = subscribe(id, send)
      const ping = setInterval(() => {
        try {
          ctrl.enqueue(enc.encode(': ping\n\n'))
        } catch {
          close()
        }
      }, 20000)
      close = () => {
        off()
        clearInterval(ping)
      }
      req.signal.addEventListener('abort', () => {
        close()
        try {
          ctrl.close()
        } catch {}
      })
    },
    cancel() {
      close()
    },
  })
  return new Response(stream, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive' } })
})

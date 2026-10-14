import { HttpError, requireUser, route } from '@/lib/auth'
import { listJobs, logTail, startJob, type JobKind } from '@/lib/studio'

const KINDS: JobKind[] = ['render', 'preview', 'voice-check', 'voice', 'capture', 'thumbs', 'youtube', 'batch']

export const GET = route(async () => {
  await requireUser()
  return Response.json({ jobs: listJobs().map((j) => ({ ...j, log: logTail(j.log) })) })
})

export const POST = route(async (req: Request) => {
  const user = await requireUser()
  const { kind, target } = (await req.json()) as { kind: JobKind; target?: string }
  if (!KINDS.includes(kind)) throw new HttpError(400, 'نوع مش معروف')
  if (kind === 'voice' && user.role !== 'admin') throw new HttpError(403, 'توليد الصوت بيصرف رصيد — للمدير بس')
  const job = startJob(kind, target ?? '', user.name)
  return Response.json({ job: { ...job, log: logTail(job.log) } })
})

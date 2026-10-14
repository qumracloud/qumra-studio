import { requireUser, route } from '@/lib/auth'
import { getSettings, keysStatus, MODELS, saveSettings } from '@/lib/config'

export const GET = route(async () => {
  await requireUser()
  const { anthropicKey: _k, ...s } = getSettings()
  return Response.json({ settings: s, keys: keysStatus(), models: MODELS })
})

export const PATCH = route(async (req: Request) => {
  const me = await requireUser('admin')
  const body = (await req.json()) as { model?: string; budgetUsd?: number; anthropicKey?: string | null; authMode?: 'api' | 'subscription' }
  const patch: Parameters<typeof saveSettings>[0] = {}
  /* وضع الاشتراك بيتربط باللي شغّله — هو بس اللي يكلّم الوكيل بيه */
  if (body.authMode === 'subscription') {
    patch.authMode = 'subscription'
    patch.ownerId = me.id
  } else if (body.authMode === 'api') patch.authMode = 'api'
  if (body.model && MODELS.some((m) => m.id === body.model)) patch.model = body.model
  if (typeof body.budgetUsd === 'number' && body.budgetUsd > 0 && body.budgetUsd <= 100) patch.budgetUsd = body.budgetUsd
  if (body.anthropicKey === null) patch.anthropicKey = undefined
  else if (typeof body.anthropicKey === 'string') {
    if (!body.anthropicKey.startsWith('sk-ant-')) throw new Error('ده مش شكل مفتاح Anthropic (بيبدأ بـ sk-ant-)')
    patch.anthropicKey = body.anthropicKey.trim()
  }
  saveSettings(patch)
  return Response.json({ ok: true, keys: keysStatus() })
})

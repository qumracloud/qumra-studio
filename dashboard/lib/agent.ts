import 'server-only'
import { randomUUID } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { query, type CanUseTool } from '@anthropic-ai/claude-agent-sdk'
import { anthropicKey, claudeLogin, dataPath, getSettings, readJson, STUDIO_ROOT, writeJson } from './config'
import type { User } from './auth'

/* ============================================================================
   الوكيل — Claude Agent SDK شغّال على مشروع الاستوديو نفسه.

   نفس القواعد اللي في `CLAUDE.md` (بتتحمّل من `settingSources: project`)،
   ونفس أدوات `mcp/server.ts`. كل محادثة = جلسة SDK بتتكمّل بـ`resume`.

   الأمان:
   · تلقائي: القراية والتعديل جوّه الاستوديو، والمعاينة والتصدير والفحص.
   · بموافقة من اللوحة: الصوت (بيصرف رصيد — المدير بس)، واللقط على متجر
     حقيقي، وأي أمر طرفية مش في القايمة.
   · ممنوع: الصوت من الطرفية (عشان مايعدّيش الموافقة)، `.env` وجلسة الدخول،
     ملفات اللوحة نفسها، و`git push`.
   ========================================================================== */

export type ChatEvent =
  | { t: 'user'; text: string; by: string; at: string }
  | { t: 'text'; text: string }
  | { t: 'tool'; id: string; name: string; summary: string }
  | { t: 'tool_result'; id: string; ok: boolean; text?: string; image?: string }
  | { t: 'approval'; requestId: string; tool: string; summary: string; adminOnly: boolean }
  | { t: 'approval_done'; requestId: string; allow: boolean; by: string }
  | { t: 'result'; costUsd: number; turns: number; error?: string }
  | { t: 'error'; message: string }

/** أحداث مابتتحفظش — الكتابة الحيّة وحالة التشغيل */
export type LiveEvent = ChatEvent | { t: 'delta'; text: string } | { t: 'running'; running: boolean }

export interface Chat {
  id: string
  title: string
  sessionId?: string
  createdBy: string
  createdAt: string
  updatedAt: string
  costUsd: number
}

const AUTO = [
  'Read',
  'Glob',
  'Grep',
  'Edit',
  'Write',
  'NotebookEdit',
  'TodoWrite',
  'WebSearch',
  'WebFetch',
  'mcp__studio__list_lessons',
  'mcp__studio__lesson_status',
  'mcp__studio__render',
  'mcp__studio__job_wait',
  'mcp__studio__frames',
  'mcp__studio__course_notes',
  'mcp__studio__voice_check',
  'mcp__studio__publish_assets',
  'Bash(pnpm typecheck)',
  'Bash(pnpm render *)',
  'Bash(pnpm batch *)',
  'Bash(pnpm thumbs *)',
  'Bash(pnpm youtube)',
  'Bash(pnpm icons)',
  'Bash(pnpm voice:check *)',
  'Bash(node scripts/status.ts *)',
  'Bash(git status *)',
  'Bash(git diff *)',
  'Bash(git log *)',
  'Bash(ls *)',
]

const DENY = [
  'Bash(pnpm voice *)',
  'Bash(node scripts/voice.ts *)',
  'Bash(git push *)',
  'Bash(rm -rf *)',
  'Read(./.env)',
  'Read(./.auth/**)',
  'Read(./dashboard/data/**)',
  'Edit(./dashboard/**)',
  'Write(./dashboard/**)',
]

/** أدوات محتاجة المدير يوافق — بتصرف فلوس */
const ADMIN_ONLY = new Set(['mcp__studio__voice'])

const APPEND = `
انت شغّال من لوحة تحكم استوديو قُمرة على الويب. اللي بيكلّمك من فريق قُمرة، وبيشوف المحادثة بس — مش الطرفية ولا الملفات.
· استخدم أدوات studio (list_lessons، render، frames، job_wait…) للشغل على الفيديوهات. الأدوات بترجع شغلانة؛ استنّاها بـjob_wait.
· شوف شغلك بعينك: صدّر معاينة (render بـfps 2) واطلب frames قبل ما تقول خلصت.
· الصوت (voice) بيصرف رصيد وبيحتاج موافقة المدير — اطلبه بس في الآخر لما السكريبت يتقفل، وقول ليه.
· اللقط (capture) بيدوس على متجر حقيقي وبيحتاج موافقة — قول هيعمل إيه قبله.
· لما تخلص فيديو، اكتب اسم الدرس (مثلاً course-2-1) عشان اللوحة تعرض الفيديو.
· ردودك بالمصري، قصيرة وواضحة: عملت إيه، والنتيجة، والمحتاج من المستخدم.`

/* ── التخزين ──────────────────────────────────────────────────────── */

const CHATS = () => dataPath('chats.json')
const logPath = (id: string) => {
  mkdirSync(dataPath('chats'), { recursive: true })
  return dataPath('chats', `${id}.jsonl`)
}

export const listChats = () => readJson<Chat[]>(CHATS(), []).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
export const getChat = (id: string) => listChats().find((c) => c.id === id) ?? null

function saveChat(c: Chat) {
  writeJson(CHATS(), [c, ...readJson<Chat[]>(CHATS(), []).filter((x) => x.id !== c.id)])
}

export function createChat(user: User, title: string): Chat {
  const now = new Date().toISOString()
  const chat: Chat = { id: randomUUID(), title: title.slice(0, 80) || 'محادثة جديدة', createdBy: user.name, createdAt: now, updatedAt: now, costUsd: 0 }
  saveChat(chat)
  return chat
}

export function chatLog(id: string): ChatEvent[] {
  const p = logPath(id)
  if (!/^[\w-]+$/.test(id) || !existsSync(p)) return []
  return readFileSync(p, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l) as ChatEvent)
}

/* ── التشغيل والاشتراك ──────────────────────────────────────────────── */

interface Pending {
  chatId: string
  adminOnly: boolean
  resolve: (allow: boolean, by: string) => void
}
interface Runtime {
  running: Map<string, AbortController>
  subs: Map<string, Set<(e: LiveEvent) => void>>
  pending: Map<string, Pending>
}
const g = globalThis as unknown as { __qsAgent?: Runtime }
const rt = (g.__qsAgent ??= { running: new Map(), subs: new Map(), pending: new Map() })

export const isRunning = (chatId: string) => rt.running.has(chatId)
export const pendingFor = (chatId: string) => [...rt.pending.entries()].filter(([, p]) => p.chatId === chatId).map(([id]) => id)

export function subscribe(chatId: string, fn: (e: LiveEvent) => void) {
  const set = rt.subs.get(chatId) ?? new Set()
  set.add(fn)
  rt.subs.set(chatId, set)
  return () => set.delete(fn)
}

function emit(chatId: string, e: LiveEvent, persist = true) {
  if (persist && e.t !== 'delta' && e.t !== 'running') appendFileSync(logPath(chatId), `${JSON.stringify(e)}\n`)
  for (const fn of rt.subs.get(chatId) ?? []) fn(e)
}

/** ملخّص قصير لاستدعاء أداة — اللي يتعرض في المحادثة */
function summarize(name: string, input: Record<string, unknown>): string {
  if (name === 'Bash') return String(input.command ?? '')
  if (input.file_path) return String(input.file_path).replace(`${STUDIO_ROOT}/`, '')
  if (input.pattern) return String(input.pattern)
  const short = JSON.stringify(input)
  return short === '{}' ? '' : short.length > 160 ? `${short.slice(0, 160)}…` : short
}

/** أخطاء الـSDK الشايعة بالعربي — والباقي زي ما هو من غير سطور التنبيهات */
function friendly(raw: string): string {
  if (/invalid api key|authentication_error|401/i.test(raw)) return 'الدخول على Anthropic وقع — مفتاح غلط، أو دخول Claude Code انتهى (شغّل claude وسجّل تاني).'
  if (/usage limit|limit reached|5-hour|weekly limit/i.test(raw)) return 'حد استخدام اشتراك Claude خلص — استنّى لحد ما يتجدّد.'
  if (/credit balance|billing|insufficient/i.test(raw)) return 'رصيد حساب Anthropic خلص — اشحنه من console.anthropic.com.'
  if (/rate.?limit|429|overloaded|529/i.test(raw)) return 'Anthropic مشغول دلوقتي — استنّى دقيقة وابعت «كمّل».'
  return raw
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('⚠'))
    .join('\n')
    .slice(-800)
}

export function answerApproval(requestId: string, allow: boolean, user: User) {
  const p = rt.pending.get(requestId)
  if (!p) throw new Error('الطلب ده اتقفل')
  if (allow && p.adminOnly && user.role !== 'admin') throw new Error('الموافقة دي للمدير بس — بتصرف رصيد')
  p.resolve(allow, user.name)
}

export function stopChat(chatId: string) {
  rt.running.get(chatId)?.abort()
}

export async function sendMessage(chatId: string, text: string, user: User) {
  const chat = getChat(chatId)
  if (!chat) throw new Error('المحادثة مش موجودة')
  if (rt.running.has(chatId)) throw new Error('الوكيل لسه شغّال على الرسالة اللي فاتت')
  const settings = getSettings()
  const key = anthropicKey()
  const subscription = settings.authMode === 'subscription'
  if (subscription) {
    if (!claudeLogin()) throw new Error('Claude Code مش داخل على الجهاز ده — شغّل claude وسجّل دخول')
    if (user.id !== settings.ownerId) throw new Error('الوكيل شغّال باشتراك Claude الشخصي لصاحبه بس. علشان الفريق يستخدمه، حط مفتاح API من الإعدادات.')
  } else if (!key) throw new Error('مفتاح Anthropic مش متحط — من الإعدادات')
  /* وضع الاشتراك: من غير أي مفتاح في البيئة، فـClaude Code بيستخدم دخوله */
  const { ANTHROPIC_API_KEY: _a, ANTHROPIC_AUTH_TOKEN: _t, ...baseEnv } = process.env
  const env = subscription ? baseEnv : { ...baseEnv, ANTHROPIC_API_KEY: key }

  const abort = new AbortController()
  rt.running.set(chatId, abort)

  const canUseTool: CanUseTool = (toolName, input, { signal }) =>
    new Promise((done) => {
      const requestId = randomUUID()
      const adminOnly = ADMIN_ONLY.has(toolName)
      const finish = (allow: boolean, by: string) => {
        rt.pending.delete(requestId)
        emit(chatId, { t: 'approval_done', requestId, allow, by })
        done(allow ? { behavior: 'allow', updatedInput: input } : { behavior: 'deny', message: `${by} رفض الخطوة دي. اسأله أو جرّب طريقة تانية.` })
      }
      rt.pending.set(requestId, { chatId, adminOnly, resolve: finish })
      signal.addEventListener('abort', () => rt.pending.has(requestId) && finish(false, 'الإيقاف'))
      emit(chatId, { t: 'approval', requestId, tool: toolName, summary: summarize(toolName, input), adminOnly })
    })

  let stderr = ''
  try {
    emit(chatId, { t: 'user', text, by: user.name, at: new Date().toISOString() })
    emit(chatId, { t: 'running', running: true }, false)
    const q = query({
      prompt: text,
      options: {
        cwd: STUDIO_ROOT,
        model: settings.model,
        resume: chat.sessionId,
        settingSources: ['project'],
        systemPrompt: { type: 'preset', preset: 'claude_code', append: APPEND },
        mcpServers: { studio: { type: 'stdio', command: process.execPath, args: [resolve(STUDIO_ROOT, 'mcp/server.ts')] } },
        permissionMode: 'default',
        allowedTools: AUTO,
        disallowedTools: DENY,
        canUseTool,
        includePartialMessages: true,
        maxBudgetUsd: settings.budgetUsd,
        abortController: abort,
        env: { ...env, CLAUDE_AGENT_SDK_CLIENT_APP: 'qumra-studio-dashboard/0.1' },
        stderr: (d) => (stderr = (stderr + d).slice(-2000)),
      },
    })

    for await (const m of q) {
      if (m.type === 'system' && m.subtype === 'init' && m.session_id !== chat.sessionId) {
        chat.sessionId = m.session_id
        saveChat({ ...chat, updatedAt: new Date().toISOString() })
      } else if (m.type === 'stream_event') {
        const ev = m.event
        if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') emit(chatId, { t: 'delta', text: ev.delta.text }, false)
      } else if (m.type === 'assistant' && !m.parent_tool_use_id) {
        for (const b of m.message.content) {
          if (b.type === 'text' && b.text.trim()) emit(chatId, { t: 'text', text: b.text })
          else if (b.type === 'tool_use') emit(chatId, { t: 'tool', id: b.id, name: b.name, summary: summarize(b.name, b.input as Record<string, unknown>) })
        }
      } else if (m.type === 'user' && !m.parent_tool_use_id && Array.isArray(m.message.content)) {
        for (const b of m.message.content) {
          if (typeof b !== 'object' || b.type !== 'tool_result') continue
          const parts = typeof b.content === 'string' ? [{ type: 'text' as const, text: b.content }] : (b.content ?? [])
          const txt = parts
            .flatMap((p) => (p.type === 'text' ? [p.text] : []))
            .join('\n')
            .slice(0, 3000)
          const img = parts.find((p) => p.type === 'image')
          const image = img && img.type === 'image' && img.source.type === 'base64' ? `data:${img.source.media_type};base64,${img.source.data}` : undefined
          emit(chatId, { t: 'tool_result', id: b.tool_use_id, ok: !b.is_error, text: txt || undefined, image })
        }
      } else if (m.type === 'result') {
        /* التكلفة تراكمية على الجلسة (الـresume بيكمّل من المحفوظ) — آخر رقم هو الإجمالي */
        const latest = getChat(chatId) ?? chat
        saveChat({ ...latest, costUsd: m.total_cost_usd, updatedAt: new Date().toISOString() })
        emit(chatId, {
          t: 'result',
          costUsd: m.total_cost_usd,
          turns: m.num_turns,
          error:
            m.subtype === 'success'
              ? undefined
              : m.subtype === 'error_max_budget_usd'
                ? `وقف عند حد الميزانية (${settings.budgetUsd}$) — ابعت «كمّل» لو عايزه يكمّل`
                : m.errors.join(' · ') || m.subtype,
        })
      }
    }
  } catch (err) {
    const raw = `${err instanceof Error ? err.message : String(err)}\n${stderr}`
    const msg = abort.signal.aborted ? 'اتوقف.' : friendly(raw)
    try {
      emit(chatId, { t: 'error', message: msg })
    } catch {
      /* حتى لو الكتابة وقعت، المحادثة لازم ماتفضلش «شغّالة» */
    }
  } finally {
    rt.running.delete(chatId)
    for (const [id, p] of rt.pending) if (p.chatId === chatId) p.resolve(false, 'انتهاء الرسالة')
    emit(chatId, { t: 'running', running: false }, false)
  }
}

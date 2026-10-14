import 'server-only'
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/* ============================================================================
   أماكن الملفات وإعدادات اللوحة.

   اللوحة جوّه مشروع الاستوديو (`dashboard/`) وبتشغّل سكريبتاته هو — مش
   نسخة. بياناتها (المستخدمين، المحادثات، المفاتيح) في `dashboard/data/`
   ومتجاهلة في git.
   ========================================================================== */

const HERE = dirname(fileURLToPath(import.meta.url))
export const DASH_ROOT = resolve(HERE, '..')
export const STUDIO_ROOT = resolve(DASH_ROOT, '..')
export const DATA = resolve(DASH_ROOT, 'data')

export function dataPath(...parts: string[]) {
  mkdirSync(DATA, { recursive: true })
  return resolve(DATA, ...parts)
}

export function readJson<T>(path: string, fallback: T): T {
  try {
    return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : fallback
  } catch {
    return fallback
  }
}

/** كتابة لملف أسرار — مقروء لصاحب الجهاز بس */
export function writeJson(path: string, value: unknown, secret = false) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)
  if (secret) chmodSync(path, 0o600)
}

/* ── الإعدادات ──────────────────────────────────────────────────────── */

export interface Settings {
  /** موديل الوكيل */
  model: string
  /** أقصى تكلفة تقديرية لكل رسالة للوكيل بالدولار */
  budgetUsd: number
  /** مفتاح Anthropic لو اتحط من اللوحة (وإلا من البيئة أو `.env` الاستوديو) */
  anthropicKey?: string
  /**
   * subscription = دخول Claude Code على الجهاز ده (اشتراك Claude) بدل مفتاح API.
   * الاشتراك شخصي: الوكيل بيشتغل بيه لصاحبه بس (`ownerId`) — Anthropic مابتسمحش
   * بمشاركة اشتراك مع ناس تانية عن طريق تطبيق.
   */
  authMode: 'api' | 'subscription'
  ownerId?: string
}

const SETTINGS = () => dataPath('settings.json')
const DEFAULTS: Settings = { model: 'claude-opus-5-5', budgetUsd: 5, authMode: 'api' }

export const MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 — الأدق (افتراضي)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 — أسرع وأرخص' },
  { id: 'claude-fable-5-1', label: 'Claude Fable 5.1 — الأقوى والأغلى' },
]

export function getSettings(): Settings {
  return { ...DEFAULTS, ...readJson<Partial<Settings>>(SETTINGS(), {}) }
}

export function saveSettings(patch: Partial<Settings>) {
  writeJson(SETTINGS(), { ...getSettings(), ...patch }, true)
}

/** متغيّرات `.env` الاستوديو — نفس الملف اللي سكريبتات الصوت بتقراه */
function studioEnv(): Record<string, string> {
  const p = resolve(STUDIO_ROOT, '.env')
  if (!existsSync(p)) return {}
  const out: Record<string, string> = {}
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line)
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return out
}

/** مفتاح Anthropic: اللوحة ← البيئة ← `.env` الاستوديو */
export function anthropicKey(): string | undefined {
  return getSettings().anthropicKey || process.env.ANTHROPIC_API_KEY || studioEnv().ANTHROPIC_API_KEY || undefined
}

/** Claude Code داخل بحساب claude.ai على الجهاز ده؟ */
export const claudeLogin = () => existsSync(resolve(process.env.CLAUDE_CONFIG_DIR ?? resolve(homedir(), '.claude'), '.credentials.json'))

export function keysStatus() {
  const env = studioEnv()
  const s = getSettings()
  return {
    authMode: s.authMode,
    ownerId: s.ownerId,
    claudeLogin: claudeLogin(),
    anthropic: !!anthropicKey(),
    anthropicSource: getSettings().anthropicKey ? 'اللوحة' : process.env.ANTHROPIC_API_KEY ? 'البيئة' : env.ANTHROPIC_API_KEY ? '.env' : null,
    elevenlabs: !!(process.env.ELEVENLABS_API_KEY || env.ELEVENLABS_API_KEY),
    qumraLogin: existsSync(resolve(STUDIO_ROOT, '.auth/state.json')),
    whisper: existsSync(resolve(STUDIO_ROOT, '.whisper/bin/python')),
  }
}

/** الوكيل جاهز للمستخدم ده؟ — null = أيوه، وإلا السبب */
export function agentBlocker(userId: string): string | null {
  const s = getSettings()
  if (s.authMode === 'subscription') {
    if (!claudeLogin()) return 'Claude Code مش داخل على الجهاز ده — شغّل claude في الطرفية وسجّل دخول.'
    if (s.ownerId !== userId) return 'الوكيل شغّال باشتراك Claude الشخصي لصاحبه بس. علشان تستخدمه، المدير يحط مفتاح API من الإعدادات.'
    return null
  }
  return anthropicKey() ? null : 'الوكيل محتاج دخول: اشتراك Claude Code على الجهاز ده، أو مفتاح API — من الإعدادات.'
}

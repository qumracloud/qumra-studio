#!/usr/bin/env node
/**
 * توليد التعليق الصوتي من ElevenLabs.
 *
 *   pnpm voice add-product
 *   pnpm voice add-product --force      ← يعيد التوليد حتى لو مافيش تغيير
 *
 * نفس منطق `render/voice-core.mjs` في الاستوديو الأصلي:
 *
 * · **نداء واحد للدرس كله**، مع توقيت كل حرف، وبعدين بنقسّمه لسطور.
 *   كل نداء لوحده بيبدأ من الصفر فالأصوات بتطلع كأنها مش لنفس الشخص —
 *   الأداء الواحد مستحيل يزوغ بين السطور لأنه مافيهوش «بين».
 * · البصمة من الصوت والموديل والإعدادات والنص: لو مافيش تغيير، مافيش
 *   استهلاك. التوليد بيتحاسب بالحرف.
 * · المحاذاة بتتقارن بالنص حرف بحرف قبل التقسيم — لو الموديل عدّل النص
 *   الحدود بتزيح، وأحسن نوقف بصوت عالي من إننا نطلّع كلام مقصوص.
 *
 * المفتاح في `.env` جنب المشروع (متجاهَل في git).
 */
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import ffmpegStatic from 'ffmpeg-static'
import { spokenLines, type VoiceManifest } from '../src/engine/voice.ts'
import { LESSONS } from '../src/lessons/index.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ffmpeg = (ffmpegStatic as unknown as string | null) ?? 'ffmpeg'
const run = promisify(execFile)

/** الفاصل بين السطور في النص الموحّد — سطرين بيدّوا وقفة طبيعية */
const SEP = '\n\n'
/** هامش حوالين كل سطر عشان أول وآخر حرف مايتقصّوش */
const PAD = 0.06

/* ── .env ────────────────────────────────────────────────────────────────
   اللي في البيئة بيكسب اللي في الملف */
const envFile = join(ROOT, '.env')
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const argv = process.argv.slice(2)
const id = argv.find((a) => !a.startsWith('--'))
const force = argv.includes('--force')
const lesson = LESSONS.find((l) => l.id === id)
if (!lesson) {
  console.error(`مافيش درس بالاسم «${id ?? ''}». الموجود: ${LESSONS.map((l) => l.id).join(' · ')}`)
  process.exit(1)
}

const key = process.env.ELEVENLABS_API_KEY
if (!key) {
  console.error('مافيش ELEVENLABS_API_KEY.\n  انسخ .env.example لـ.env وحطّ المفتاح فيه.')
  process.exit(1)
}

/* صوت قمرة على eleven_v4 بأداء حماسي — اختيار ١٣ أكتوبر (العيّنة
   A-hype): ثبات أقل وأسلوب أعلى وسرعة أعلى سنة. الثبات الكامل كان
   بيطلّع الصوت هادي ورتيب. والبذرة ثابتة — نفس النص بيدّي نفس الصوت */
const cfg = {
  voiceId: process.env.ELEVENLABS_VOICE_ID || 'B1W8tTuESCJzhOnd15nC',
  modelId: process.env.ELEVENLABS_MODEL_ID || 'eleven_v4',
  seed: Number(process.env.ELEVENLABS_SEED || '20260801'),
  voice: {
    stability: Number(process.env.ELEVENLABS_STABILITY || '0.35'),
    similarity_boost: 0.85,
    style: 0.6,
    use_speaker_boost: true,
    speed: 1.08,
  },
}

async function durationOf(file: string) {
  const { stderr } = await run(ffmpeg, ['-hide_banner', '-i', file]).catch((e) => e)
  const m = /Duration:\s*(\d+):(\d+):(\d+\.\d+)/.exec(stderr ?? '')
  if (!m) throw new Error(`مش قادر أقرا مدّة ${file}`)
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
}

/* ── الحدود على السكتات ─────────────────────────────────────────────────
   توقيت الحروف من eleven_v4 بيزوغ لحد ربع ثانية — والجملة اللي بتخلص
   باسم الزرار كانت بتتقص آخر كلمتها، وده بيتسمع كأن الصوت اتقطع مع
   الضغطة. فالحد بين كل سطرين بيتشدّ لأقرب سكتة حقيقية في الملف: الفاصل
   بين السطور (سطرين فاضيين) بيعمل وقفة واضحة، فالسكتة دي هي الحد
   الحقيقي. ولو مالقيناش سكتة قريبة، الحد بيفضل زي ما المحاذاة قالت. */
async function silencesOf(file: string) {
  const { stderr } = await run(ffmpeg, ['-hide_banner', '-i', file, '-af', 'silencedetect=n=-38dB:d=0.08', '-f', 'null', '-']).catch(
    (e) => e,
  )
  const out: [number, number][] = []
  let open: number | null = null
  for (const m of String(stderr ?? '').matchAll(/silence_(start|end): ([\d.]+)/g)) {
    if (m[1] === 'start') open = Number(m[2])
    else if (open !== null) {
      out.push([open, Number(m[2])])
      open = null
    }
  }
  return out
}

/** هامش جوّه السكتة — النَفَس الأخير مايتقصّش */
const EDGE = 0.07
/** أبعد مسافة بين حد المحاذاة والسكتة اللي هيتشدّ لها */
const REACH = 0.8

/** علوّ الصوت كل ٢٠ms — للحدود اللي مالهاش سكتة */
async function loudnessOf(file: string) {
  const { stdout } = (await run(ffmpeg, ['-v', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], {
    encoding: 'buffer',
    maxBuffer: 256 * 1024 * 1024,
  } as never)) as unknown as { stdout: Buffer }
  const pcm = new Int16Array(stdout.buffer, stdout.byteOffset, Math.floor(stdout.length / 2))
  const win = 160
  const out: number[] = []
  for (let i = 0; i + win <= pcm.length; i += win) {
    let sum = 0
    for (let j = i; j < i + win; j++) sum += pcm[j] * pcm[j]
    out.push(Math.sqrt(sum / win))
  }
  return out
}
const WIN = 0.02
/** أهدى نقطة — لو الأداء وصل سطرين ببعض من غير وقفة خالص */
const DIP = 0.35

const SNAP_VERSION = 3
/** أقصر سطر مسموح بعد الضبط — مافيش حد يعدّي على اللي قبله */
const MIN_LINE = 0.25
/** أقصى زوغان بيتنقل من حد للي بعده */
const MAX_DRIFT = 0.8

/**
 * الحدود ← على الصوت الحقيقي.
 *
 * بيشتغل على حدود المحاذاة الخام (مابيعدّلش فيها)، وبيطلّع حدود جديدة
 * متسلسلة: كل حد بعد اللي قبله بـ`MIN_LINE` على الأقل. النسخة اللي قبل
 * كده كانت بتعدّل في السطور وهي ماشية، فالحد ساعات كان بيعدّي على أول
 * السطر نفسه — وسطور الأداء السريع كانت بتطلع مدّتها بالسالب.
 */
function snapLines(
  raw: VoiceManifest['lines'],
  silences: [number, number][],
  dur: number,
  loud: number[],
): VoiceManifest['lines'] {
  const texts = Object.keys(raw)
  const R = texts.map((t) => raw[t])
  const out = R.map((l) => ({ start: l.start, end: l.end }))
  let drift = 0
  let prev = R[0]?.start ?? 0
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[i]
    const b = R[i + 1]
    const mid0 = (a.end + b.start) / 2
    const at = mid0 + drift
    /* الحد لازم يبقى بين آخر السطر ده وأول اللي بعده — مش في نصّ واحد فيهم */
    const lo = Math.max(prev + MIN_LINE, a.start + (a.end - a.start) * 0.6 + drift)
    const hi = Math.min(b.end - MIN_LINE, b.start + (b.end - b.start) * 0.4 + drift)
    let endA = mid0
    let startB = mid0
    let cut = mid0
    if (hi > lo) {
      let best: [number, number] | null = null
      let score = -Infinity
      for (const sil of silences) {
        const dist = at < sil[0] ? sil[0] - at : at > sil[1] ? at - sil[1] : 0
        const m = (sil[0] + sil[1]) / 2
        if (dist > REACH || m < lo || m > hi) continue
        /* الوقفة بين السطور أطول من وقفة الفاصلة — الأطول والأقرب يكسب */
        const sc = sil[1] - sil[0] - dist * 0.5
        if (sc > score) [best, score] = [sil, sc]
      }
      if (best) {
        cut = (best[0] + best[1]) / 2
        endA = Math.min(best[0] + EDGE, cut)
        startB = Math.max(best[1] - EDGE, cut)
      } else {
        /* مافيش سكتة: الأداء وصل السطرين ببعض — أهدى ٢٠ms بين الكلمتين */
        let min = Infinity
        for (let k = Math.max(0, Math.floor(Math.max(lo, at - DIP) / WIN)); k * WIN <= Math.min(hi, at + DIP); k++) {
          if (k >= loud.length) break
          if (loud[k] < min) [min, cut] = [loud[k], k * WIN + WIN / 2]
        }
        endA = startB = cut
      }
    } else {
      /* السطر أقصر من إن يتظبط — المحاذاة زي ما هي، بس بعد اللي قبله */
      cut = endA = startB = Math.max(mid0, prev + MIN_LINE)
    }
    out[i].end = Number(endA.toFixed(3))
    out[i + 1].start = Number(startB.toFixed(3))
    drift = Math.max(-MAX_DRIFT, Math.min(MAX_DRIFT, cut - mid0))
    prev = startB
  }
  const head = silences[0]
  if (out.length && head && head[0] < 0.02) out[0].start = Number(Math.max(0, Math.min(head[1] - EDGE, out[0].end - MIN_LINE)).toFixed(3))
  const tail = silences[silences.length - 1]
  if (out.length && tail && tail[1] > dur - 0.05) {
    const last = out[out.length - 1]
    last.end = Number(Math.min(dur, Math.max(tail[0] + EDGE, last.start + MIN_LINE)).toFixed(3))
  }
  return Object.fromEntries(texts.map((t, i) => [t, out[i]]))
}

const lines = spokenLines(lesson)

/* ── فحص قبل ما ندفع ────────────────────────────────────────────────────
   رقم أو كلمة إنجليزي في المنطوق = الموديل بيقراها على مزاجه (فصحى أو
   إنجليزي). الأرقام بتتحوّل لوحدها، فلو لسه فيه رقم يبقى فيه حاجة غلط؛
   والإنجليزي محتاج `voice:` بالعربي في الدرس. */
const digits = lines.filter((l) => /[0-9٠-٩۰-۹]/.test(l))
if (digits.length) {
  console.error(`✗ سطور لسه فيها أرقام:\n${digits.map((l) => `  · ${l}`).join('\n')}`)
  process.exit(1)
}
const latin = lesson.latinVoice ? [] : lines.filter((l) => /[A-Za-z]/.test(l))
if (latin.length) {
  console.error(
    `✗ سطور فيها إنجليزي — اكتب نطقها بالمصري في \`voice:\`:\n${latin.map((l) => `  · ${l}`).join('\n')}`,
  )
  process.exit(1)
}
const script = lines.join(SEP)
const outDir = resolve(ROOT, 'public/voice', lesson.id)
const manifestPath = join(outDir, 'manifest.json')
mkdirSync(outDir, { recursive: true })

const stamp = createHash('sha1')
  .update(`${cfg.voiceId}:${cfg.modelId}:${JSON.stringify(cfg.voice)}:${cfg.seed}:${script}`)
  .digest('hex')
  .slice(0, 12)

console.log(`${lesson.title} · ${lines.length} سطر · ${script.length} حرف\n  ${cfg.voiceId} · ${cfg.modelId}`)

const old: VoiceManifest | null = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null
if (!force && old?.stamp === stamp && existsSync(join(outDir, old.whole))) {
  if (old.snapped !== SNAP_VERSION) {
    /* بيان أقدم من طريقة الضبط الحالية — بيتظبط من الملف اللي عندنا،
       ومن المحاذاة الخام لو محفوظة */
    const whole = join(outDir, old.whole)
    old.raw ??= old.lines
    old.lines = snapLines(old.raw, await silencesOf(whole), await durationOf(whole), await loudnessOf(whole))
    old.snapped = SNAP_VERSION
    writeFileSync(manifestPath, `${JSON.stringify(old, null, 2)}\n`)
    for (const [text, l] of Object.entries(old.lines)) {
      console.log(`  ▸ ${l.start.toFixed(2)}–${l.end.toFixed(2)}  ${text.slice(0, 40)}${text.length > 40 ? '…' : ''}`)
    }
    console.log('✓ الحدود اتظبطت على السكتات — من غير أي استهلاك.')
  } else console.log('✓ كله متولّد — مفيش أي استهلاك.')
  process.exit(0)
}

/* الأداء الخام (الصوت ومحاذاة كل سطر) بيتحفظ قبل أي ضبط، وبيفضل لو
   الضبط فشل — عشان نعيد التقسيم ببلاش بدل ما نولّد تاني وندفع */
const wholeName = `_whole-${stamp}.mp3`
const rawName = `_raw-${stamp}.json`

try {
  const whole = join(outDir, wholeName)
  let rawLines: VoiceManifest['lines']
  if (!force && existsSync(whole) && existsSync(join(outDir, rawName))) {
    console.log('  الأداء متولّد قبل كده — بيعيد التقسيم بس، من غير استهلاك')
    rawLines = JSON.parse(readFileSync(join(outDir, rawName), 'utf8'))
  } else {
    process.stdout.write('  بيولّد الأداء…  10٪\n')
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${cfg.voiceId}/with-timestamps?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'xi-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({ text: script, model_id: cfg.modelId, voice_settings: cfg.voice, seed: cfg.seed }),
      },
    )
    if (!res.ok) {
      const body = await res.text()
      throw new Error(`ElevenLabs رد بـ${res.status}: ${body.slice(0, 300)}`)
    }
    type Alignment = {
      characters: string[]
      character_start_times_seconds: number[]
      character_end_times_seconds: number[]
    }
    const data = (await res.json()) as { audio_base64: string; alignment?: Alignment; normalized_alignment?: Alignment }
    const align = data.alignment ?? data.normalized_alignment
    if (!align?.characters) throw new Error('مافيش محاذاة في الرد')
    const got = align.characters.join('')
    if (got !== script) throw new Error(`المحاذاة مش مطابقة للنص (${got.length} حرف مقابل ${script.length})`)
    writeFileSync(whole, Buffer.from(data.audio_base64, 'base64'))
    const wholeDur0 = await durationOf(whole)
    const S = align.character_start_times_seconds
    const E = align.character_end_times_seconds
    rawLines = {}
    let at = 0
    for (const [i, text] of lines.entries()) {
      const from = at
      const to = at + text.length - 1
      at = to + 1 + SEP.length
      const prevEnd = i === 0 ? 0 : E[from - 1 - SEP.length]
      const nextStart = i === lines.length - 1 ? wholeDur0 : S[to + 1 + SEP.length]
      rawLines[text] = {
        start: Number(Math.max(0, S[from] - Math.min(PAD, (S[from] - prevEnd) / 2)).toFixed(3)),
        end: Number(Math.min(wholeDur0, E[to] + Math.min(PAD, (nextStart - E[to]) / 2)).toFixed(3)),
      }
    }
    writeFileSync(join(outDir, rawName), `${JSON.stringify(rawLines, null, 2)}\n`)
  }
  process.stdout.write('  بيقسّم السطور…  80٪\n')
  const wholeDur = await durationOf(whole)
  const next: VoiceManifest = { voiceId: cfg.voiceId, modelId: cfg.modelId, stamp, whole: wholeName, lines: {}, raw: rawLines }
  next.lines = snapLines(rawLines, await silencesOf(whole), wholeDur, await loudnessOf(whole))
  next.snapped = SNAP_VERSION

  /* الموديل ساعات بيقطع الأداء قبل آخره ومع كده بيرجّع محاذاة لكل
     الحروف — فالسطر اللي مااتنطقش بياخد مدّة شبه صفر ويعدّي صامت.
     أسرع نطق عربي معقول ~٢٥ حرف/ث، فأي سطر أقصر من كده مااتقالش. */
  const short = Object.entries(next.lines).filter(([t, l]) => l.end - l.start < t.length / 25)
  if (short.length) {
    throw new Error(
      `الأداء ناقص — ${short.length} سطر مااتنطقش:\n` +
        short.map(([t, l]) => `  · «${t.slice(0, 40)}» ${(l.end - l.start).toFixed(2)}ث`).join('\n') +
        `\n  الأداء محفوظ (${wholeName}) — التشغيل الجاي بيعيد التقسيم بس`,
    )
  }

  for (const f of readdirSync(outDir)) {
    if (f !== wholeName && f !== rawName && f !== 'manifest.json') rmSync(join(outDir, f), { force: true })
  }
  writeFileSync(manifestPath, `${JSON.stringify(next, null, 2)}\n`)

  for (const [text, l] of Object.entries(next.lines)) {
    console.log(`  ▸ ${l.start.toFixed(2)}–${l.end.toFixed(2)}  ${text.slice(0, 40)}${text.length > 40 ? '…' : ''}`)
  }
  console.log(`✓ ${wholeDur.toFixed(1)}ث صوت → public/voice/${lesson.id}/  100٪`)
} catch (err) {
  console.error(`✗ ${(err as Error).message}`)
  process.exitCode = 1
}

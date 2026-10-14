import { EPISODES } from './course.ts'

/* ============================================================================
   بيانات يوتيوب لحلقات الكورس — العنوان والوصف والتاجز.

   المحتوى في `content/youtube.json`، والروابط بعد الرفع في
   `content/youtube-links.json` (`{ "playlist": "...", "2.1": "https://youtu.be/..." }`).
   نفس الدالة بتبني الوصف لصفحة الكورس (`/?view=course`) ولملفات الرفع
   (`node scripts/youtube.ts`)، فالاتنين دايمًا متطابقين.
   ========================================================================== */

export interface YtMeta {
  code: string
  title: string
  hook: string
  learn: string[]
  chapters: { t: string; label: string }[]
  tags: string[]
  blog: string[]
}

export interface YtPost {
  title: string
  description: string
  tags: string
}

/** حدود يوتيوب */
export const YT_LIMITS = { title: 100, description: 5000, tags: 500 }

/** عنوان المقالة من رابطها — الرابط نفسه فيه العنوان */
export const blogTitle = (url: string) => decodeURIComponent(url.split('/').pop() ?? '').replace(/-/g, ' ')

/** كل رابط لقُمرة عليه UTM — عشان زيارات يوتيوب تبان في الإحصائيات لكل حلقة */
export function utm(url: string, code: string) {
  const u = new URL(url)
  u.searchParams.set('utm_source', 'youtube')
  u.searchParams.set('utm_medium', 'video')
  u.searchParams.set('utm_campaign', 'qumra-course')
  u.searchParams.set('utm_content', `ep-${code.replace('.', '-')}`)
  return u.toString()
}

/** «1:05» → ثواني */
export const seconds = (t: string) => t.split(':').reduce((a, x) => a * 60 + Number(x), 0)

export function ytPost(m: YtMeta, links: Record<string, string>): YtPost {
  const i = EPISODES.findIndex((e) => e.code === m.code)
  const e = EPISODES[i]
  const prev = EPISODES[i - 1]
  const next = EPISODES[i + 1]
  const ep = (x: (typeof EPISODES)[number]) => `${x.code} ${x.title}${links[x.code] ? `: ${links[x.code]}` : ''}`

  const description = [
    m.hook,
    '',
    'في الحلقة دي:',
    ...m.learn.map((l) => `• ${l}`),
    ...(m.chapters.length ? ['', 'الفصول:', ...m.chapters.map((c) => `${c.t} ${c.label}`)] : []),
    '',
    `كورس قمرة — الوحدة ${e.unit.n}: ${e.unit.title}`,
    ...(prev ? [`◀ الحلقة اللي فاتت: ${ep(prev)}`] : []),
    ...(next ? [`▶ الحلقة الجاية: ${ep(next)}`] : []),
    ...(links.playlist ? [`الكورس كامل بالترتيب: ${links.playlist}`] : []),
    '',
    'روابط:',
    `• افتح متجرك على قمرة: ${utm('https://qumra.cloud/', e.code)}`,
    `• الخطط والأسعار: ${utm('https://qumra.cloud/pricing', e.code)}`,
    `• مركز المساعدة: ${utm('https://qumra.cloud/help-center', e.code)}`,
    ...m.blog.map((b) => `• اقرأ كمان: ${blogTitle(b)}\n  ${utm(b, e.code)}`),
    '',
    '#قمرة #متجر_إلكتروني #كورس_قمرة',
  ].join('\n')

  return { title: m.title, description, tags: m.tags.join(', ') }
}

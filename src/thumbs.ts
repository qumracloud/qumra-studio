import type { QumraIcon } from './icons/index.ts'
import {
  UiArchive,
  UiBell,
  UiBolt,
  UiBox,
  UiBuilding,
  UiCard,
  UiCart,
  UiChart,
  UiCrown,
  UiFile,
  UiFolder,
  UiGlobe,
  UiImage,
  UiListCheck,
  UiMenu,
  UiMobile,
  UiMoney,
  UiNote,
  UiPalette,
  UiPencil,
  UiPlug,
  UiPrint,
  UiPublish,
  UiReceipt,
  UiRocket,
  UiSearch,
  UiSheet,
  UiShieldCheck,
  UiStar,
  UiStore,
  UiTag,
  UiTemplate,
  UiTruck,
  UiUndo,
  UiUserPlus,
  UiUsers,
  UiWallet,
} from './icons/index.ts'

/* ============================================================================
   الصور المصغّرة لحلقات الكورس — `src/Thumb.tsx` بيرسمها و
   `node scripts/thumbs.ts` بيصدّرها.

   `text` جملة قصيرة تتقري من بعيد (٣ كلمات على الأكتر)، و`hi` الكلمة
   اللي بتتعلّم بالنعناعي — كلمة كاملة بحروفها («وخصّم» مش «خصّم»)، عشان
   التعليم مايقطعش الكلمة في النص. `shot` رقم اللقطة من
   `public/shots/<lesson>/` — من غيره بتتاخد لقطة من تلت الدرس الأخير.
   ========================================================================== */

export interface ThumbSpec {
  text: string
  hi: string
  icon: QumraIcon
  shot?: number
}

export const THUMBS: Record<string, ThumbSpec> = {
  '1.1': { text: 'جولة في قُمرة', hi: 'قُمرة', icon: UiStore },
  '1.2': { text: 'اعمل حسابك', hi: 'حسابك', icon: UiUserPlus },
  '1.3': { text: 'أمّن حسابك', hi: 'أمّن', icon: UiShieldCheck },
  '1.4': { text: 'أول متجر ليك', hi: 'متجر', icon: UiStore },

  '2.1': { text: 'أضف أول منتج', hi: 'منتج', icon: UiBox },
  '2.2': { text: 'صور منتجاتك', hi: 'صور', icon: UiImage },
  '2.3': { text: 'سعّر وخصّم', hi: 'وخصّم', icon: UiTag },
  '2.4': { text: 'ألوان ومقاسات', hi: 'ومقاسات', icon: UiPalette },
  '2.5': { text: 'منتجك على جوجل', hi: 'جوجل', icon: UiSearch },
  '2.6': { text: 'عدّل الكل مرة واحدة', hi: 'مرة واحدة', icon: UiListCheck },
  '2.7': { text: 'منتجاتك من إكسيل', hi: 'إكسيل', icon: UiSheet },

  '3.1': { text: 'رتّب منتجاتك', hi: 'رتّب', icon: UiFolder },
  '3.2': { text: 'مجموعات أوتوماتيك', hi: 'أوتوماتيك', icon: UiBolt },
  '3.3': { text: 'مخزونك بالظبط', hi: 'بالظبط', icon: UiArchive },
  '3.4': { text: 'أكتر من فرع', hi: 'فرع', icon: UiBuilding },
  '3.5': { text: 'قبل ما يخلص', hi: 'يخلص', icon: UiBell },

  '4.1': { text: 'اختار ثيمك', hi: 'ثيمك', icon: UiTemplate },
  '4.2': { text: 'صمّم متجرك', hi: 'صمّم', icon: UiPalette },
  '4.3': { text: 'عاين وانشر', hi: 'وانشر', icon: UiPublish },
  '4.4': { text: 'قوائم متجرك', hi: 'قوائم', icon: UiMenu },
  '4.5': { text: 'صفحات متجرك', hi: 'صفحات', icon: UiFile },
  '4.6': { text: 'مدونة متجرك', hi: 'مدونة', icon: UiPencil },
  '4.7': { text: 'سياسات متجرك', hi: 'سياسات', icon: UiNote },

  '5.1': { text: 'بيع لأكتر من بلد', hi: 'بلد', icon: UiGlobe },
  '5.2': { text: 'اظبط الشحن', hi: 'الشحن', icon: UiTruck },

  '6.1': { text: 'كل طلباتك', hi: 'طلباتك', icon: UiReceipt },
  '6.2': { text: 'حالة الطلب', hi: 'حالة', icon: UiListCheck },
  '6.3': { text: 'بوليصة الشحن', hi: 'بوليصة', icon: UiPrint },
  '6.4': { text: 'إلغاء واسترداد', hi: 'واسترداد', icon: UiUndo },
  '6.5': { text: 'طلب يدوي', hi: 'يدوي', icon: UiPencil },
  '6.6': { text: 'سجل الطلب', hi: 'سجل', icon: UiNote },

  '7.1': { text: 'اعرف عملاءك', hi: 'عملاءك', icon: UiUsers },
  '7.2': { text: 'ردّ على المراجعات', hi: 'المراجعات', icon: UiStar },
  '7.3': { text: 'رجّع السلة المتروكة', hi: 'المتروكة', icon: UiCart },
  '7.4': { text: 'اقرا أرقامك', hi: 'أرقامك', icon: UiChart },
  '7.5': { text: 'متجر التطبيقات', hi: 'التطبيقات', icon: UiPlug },

  '8.1': { text: 'خطتك واشتراكك', hi: 'خطتك', icon: UiCrown },
  '8.2': { text: 'محفظة قُمرة', hi: 'محفظة', icon: UiWallet },
  '8.3': { text: 'متجرك في جيبك', hi: 'جيبك', icon: UiMobile },
  '8.4': { text: 'كاشير محلك', hi: 'كاشير', icon: UiCard },
  '8.5': { text: 'الوردية والدفع', hi: 'الوردية', icon: UiMoney },
  '8.6': { text: 'جاهز للإطلاق', hi: 'الإطلاق', icon: UiRocket },
}

/** مقاس يوتيوب الموصى بيه */
export const THUMB_W = 1280
export const THUMB_H = 720

/** مسار الصورة بعد التصدير — `public/thumbs/` */
export const thumbSrc = (code: string) => `/thumbs/${code}.jpg`

/** لقطات الدرس بالترتيب — من بيان اللقط */
async function lessonShots(lesson: string): Promise<string[]> {
  const r = await fetch(`/shots/${lesson}/manifest.json`).catch(() => null)
  if (!r?.ok) return []
  const m = (await r.json()) as { leaves: Record<string, { shots?: { file: string }[] }> }
  return Object.keys(m.leaves)
    .sort((a, b) => Number(a) - Number(b))
    .flatMap((k) => m.leaves[k].shots?.map((s) => `/shots/${lesson}/${s.file}`) ?? [])
}

/**
 * اللقطات اللي هتتحط في الصورة: للحلقة لقطة واحدة (`shot` لو متحدّد، وإلا
 * من تلت الدرس الأخير — غالبًا بتبيّن النتيجة مش البداية)، ولقائمة
 * التشغيل لقطة من كل تالت حلقة.
 */
export async function thumbShots(ep: string, episodes: { code: string; lesson?: string }[]): Promise<string[]> {
  const pick = (all: string[], n?: number) =>
    n ? all.find((s) => s.endsWith(`/${String(n).padStart(3, '0')}.png`)) : all[Math.min(all.length - 1, Math.floor(all.length * 0.66))]
  if (ep === 'playlist') {
    const some = episodes.filter((_, i) => i % 3 === 0 && _.lesson)
    const shots = await Promise.all(some.map(async (e) => pick(await lessonShots(e.lesson!))))
    return shots.filter((s): s is string => !!s)
  }
  const e = episodes.find((x) => x.code === ep)
  if (!e?.lesson) return []
  const s = pick(await lessonShots(e.lesson), THUMBS[ep]?.shot)
  return s ? [s] : []
}

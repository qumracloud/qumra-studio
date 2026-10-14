import { after, click, snap, offstage, open, par, say, scene, spot, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/* سهم «توسيع» بتاع السيكشن الرئيسي — `[aria-label=توسيع]` لوحده بيمسك
   زرار تكبير المعاينة اللي فوق */
const EXPAND = 'xpath=//*[normalize-space(text())="السيكشن الرئيسي"]/ancestor::*[.//button[@aria-label="توسيع"]][1]//button[@aria-label="توسيع"]'
const DISCARD = ':is([role=dialog],[role=alertdialog]) button:text-is("تجاهل")'

/**
 * الكورس ٤٫٢ — محرر الثيم: الأقسام والكتل.
 *
 * المكوّنات (الأقسام) والعناصر (الكتل)، وإعدادات المكوّن، ومعاينة
 * الموبايل. التعديل بيتحفظ مسوّدة لوحده — فالدرس بيعمل «تجاهل» من ورا
 * الكاميرا في الآخر، والمتجر بيرجع زي ما كان.
 */
export const course42: Lesson = {
  id: 'course-4-2',
  title: 'محرر الثيم: الأقسام والكتل',
  kicker: 'الوحدة الرابعة · تصميم المتجر',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(`${STORE}/themes`),
    par(
      spot('tap=خصّصه'),
      say('عشان تعدّل شكل متجرك، اضغط «خصّصه»', { sub: 'على القالب المنشور' }),
      after(0.3, zoom('tap=خصّصه', 1.5)),
      after(1, click('tap=خصّصه', { until: 'text=السيكشن الرئيسي' })),
    ),
    /* المعاينة جوّه المحرّر بتحمّل بعد اللوحة بثواني */
    snap({ delay: 3 }),
    par(unspot(), wide(), say('ده محرّر القالب', { sub: 'على الشمال معاينة متجرك، وعلى اليمين مكوّنات الصفحة' })),
    scene(
      {
        kind: 'cards',
        title: 'الصفحة بتتبني من مكوّنات',
        cards: [
          { icon: 'layers', title: 'المكوّن', sub: 'جزء كامل من الصفحة: بانر، منتجات، فوتر' },
          { icon: 'grid', title: 'العنصر', sub: 'حاجة جوّه المكوّن: شريحة، صورة، زرار' },
          { icon: 'palette', title: 'الإعدادات', sub: 'ألوان وخطوط متجرك كله' },
        ],
      },
      say('صفحة متجرك بتتبني من مكوّنات'),
      say('المكوّن جزء كامل من الصفحة', { sub: 'زي البانر، أو المنتجات، أو الفوتر' }),
      say('وجوّه كل مكوّن عناصر', { sub: 'زي الشرايح والصور والزراير' }),
      say('والإعدادات للمتجر كله', { sub: 'الألوان والخطوط' }),
    ),
    par(
      spot('text=الهيدر الرئيسي'),
      say('المكوّنات متقسّمة تلات مجموعات', { sub: 'الهيدر فوق، والمحتوى في النص، والفوتر تحت' }),
      after(0.3, zoom('text=السيكشن الرئيسي', 1.3)),
    ),
    par(
      spot(EXPAND),
      say('افتح أي مكوّن تشوف عناصره'),
      after(0.3, zoom(EXPAND, 1.5)),
      after(0.8, click(EXPAND)),
    ),
    par(spot('text=أضف عنصراً'), say('زي الشرايح دي', { sub: 'وتقدر تزوّد عنصر جديد من هنا' })),
    par(
      spot('text=السيكشن الرئيسي'),
      say('ولما تضغط على المكوّن نفسه', { sub: 'بتظهر إعداداته' }),
      after(0.8, click('text=السيكشن الرئيسي')),
    ),
    par(spot('text=حجم العنوان'), say('التخطيط، والأحجام، والألوان')),
    par(
      spot('text=متوسط'),
      say('غيّر أي إعداد', { sub: 'والمعاينة بتتحدّث على طول' }),
      after(0.9, click('text=متوسط')),
    ),
    par(
      unspot(),
      spot('[aria-label="جوال"]'),
      say('وشوف شكل متجرك على الموبايل'),
      after(0.3, zoom('[aria-label="جوال"]', 1.6)),
      after(0.4, click('[aria-label="جوال"]')),
    ),
    par(
      unspot(),
      wide(),
      say('ومن «الإعدادات» تغيّر ألوان وخطوط المتجر كله'),
      after(1, click('tap=الإعدادات')),
    ),
    /* التعديل بيتحفظ مسوّدة — بيتلغي من ورا الكاميرا والمشهد مغطّي */
    par(
      offstage('tap=تجاهل'),
      offstage(DISCARD),
      scene(
        { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'المعاينة والحفظ والنشر والإصدارات' },
        say('وفي الفيديو الجاي', { sub: 'إزاي تنشر تعديلك من غير ما تبوّظ متجرك' }),
      ),
    ),
  ],
}

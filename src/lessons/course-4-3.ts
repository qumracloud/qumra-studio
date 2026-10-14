import { after, click, snap, open, par, say, scene, spot, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

const DISCARD = ':is([role=dialog],[role=alertdialog]) button:text-is("تجاهل")'

/**
 * الكورس ٤٫٣ — المعاينة والحفظ والنشر والإصدارات.
 *
 * المسوّدة، والمعاينة، والتراجع، والنشر، والتجاهل. «انشر التعديلات»
 * `press: false`؛ و«تجاهل» بيتضغط بجد في الآخر — فالمتجر بيرجع لآخر نسخة
 * منشورة.
 */
export const course43: Lesson = {
  id: 'course-4-3',
  title: 'المعاينة والحفظ والنشر والإصدارات',
  kicker: 'الوحدة الرابعة · تصميم المتجر',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(`${STORE}/themes`),
    scene(
      {
        kind: 'flow',
        title: 'من التعديل لحد العميل',
        steps: [
          { icon: 'palette', text: 'تعديل' },
          { icon: 'layers', text: 'مسوّدة' },
          { icon: 'play', text: 'معاينة' },
          { icon: 'store', text: 'نشر' },
        ],
      },
      say('أي تعديل في شكل متجرك بيمشي أربع خطوات'),
      say('تعدّل في المحرّر'),
      say('وتعديلك بيتحفظ مسوّدة لوحده'),
      say('تشوفه في المعاينة زي العميل بالظبط'),
      say('ولما تبقى راضي، تنشره'),
    ),
    par(
      spot('text=مسوّدات غير محفوظة'),
      say('ومن هنا تعرف لو فيه مسوّدات لسه مانشرتهاش'),
      after(0.3, zoom('text=مسوّدات غير محفوظة', 1.4)),
    ),
    par(
      wide(),
      spot('tap=خصّصه'),
      say('خلّينا نجرّب، اضغط «خصّصه»'),
      after(0.8, click('tap=خصّصه', { until: 'text=السيكشن الرئيسي' })),
    ),
    /* المعاينة جوّه المحرّر بتحمّل بعد اللوحة بثواني */
    snap({ delay: 3 }),
    par(unspot(), say('هنغيّر حجم العنوان'), after(0.4, click('text=السيكشن الرئيسي'))),
    par(spot('text=متوسط'), say('من كبير لمتوسط'), after(0.15, click('text=متوسط'))),
    par(
      spot('text=تغييرات غير محفوظة'),
      say('أول ما تعدّل، بيظهر «تغييرات غير محفوظة»', { sub: 'يعني فيه مسوّدة، والعملاء لسه شايفين القديم' }),
      after(0.3, zoom('text=تغييرات غير محفوظة', 1.5)),
    ),
    par(wide(), spot('[aria-label="تراجع"]'), say('ولو غلطت، ارجع خطوة من هنا')),
    par(
      spot('header a:has-text("المعاينة")'),
      say('ومن «المعاينة» تشوف المسوّدة على متجرك', { sub: 'في صفحة لوحدها، زي العميل' }),
      after(1.2, click('header a:has-text("المعاينة")', { press: false })),
    ),
    par(
      spot('tap=انشر التعديلات'),
      say('ولما تبقى راضي، «انشر التعديلات»', { sub: 'وساعتها بس العملاء يشوفوا الشكل الجديد' }),
      after(0.3, zoom('tap=انشر التعديلات', 1.5)),
      after(1.6, click('tap=انشر التعديلات', { press: false })),
    ),
    par(
      wide(),
      spot('tap=تجاهل'),
      say('ولو مش عاجبك، «تجاهل»', { sub: 'بيرجّع آخر نسخة منشورة' }),
      after(1.2, click('tap=تجاهل')),
    ),
    par(spot(DISCARD), say('وأكّد، وكإن مافيش حاجة حصلت'), after(0.8, click(DISCARD))),
    par(
      unspot(),
      scene(
        {
          kind: 'compare',
          title: 'نسخة ولا إصدار؟',
          right: { label: 'نسخة', icon: 'layers', items: ['قالب متثبّت عندك', 'تجرّب عليه من غير ما تنشر'] },
          left: { label: 'إصدار', icon: 'sparkles', items: ['تحديث من صاحب القالب', 'رقمه مكتوب على كل قالب'] },
        },
        say('والنسخة غير الإصدار', { sub: 'النسخة قالب متثبّت عندك تجرّب عليه' }),
        say('والإصدار تحديث من صاحب القالب', { sub: 'ورقمه مكتوب على كل قالب' }),
      ),
    ),
    scene(
      { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'القوائم' },
      say('وفي الفيديو الجاي', { sub: 'نرتّب قوائم متجرك' }),
    ),
  ],
}

import { after, click, open, par, say, scene, scroll, seq, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

const NAME = 'بوكيه ورد مشكّل'

/**
 * الكورس ٢٫٤ — الخيارات والمتغيرات.
 *
 * «حفظ» الخاصية بيكتب في المتجر على طول (مش مع «حفظ» المنتج) — فالحلقة
 * بتعمل منتج جديد خاص بيها، والتنضيف بيمسحه بخصايصه بعد اللقط.
 */
export const course24: Lesson = {
  id: 'course-2-4',
  title: 'الخيارات والمتغيرات (لون ومقاس)',
  kicker: 'الوحدة التانية · المنتجات',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  cleanup: {
    heading: NAME,
    actions: [
      scroll('text=حذف نهائيّ'),
      click('text=حذف نهائيّ'),
      click(':is([role=dialog],[role=alertdialog]) button:text-is("حذف")'),
    ],
  },
  actions: [
    open(`${STORE}/products/new`),
    say('لو المنتج بييجي بأكتر من لون أو مقاس', { sub: 'مش محتاج تعمل منتج لكل واحد' }),
    par(
      spot('hint=بوكيه ورد'),
      after(0.5, type('hint=بوكيه ورد', NAME)),
      seq(say('هنعمل منتج جديد'), say('اسمه بوكيه ورد مشكّل')),
    ),
    par(
      spot('tap=التالي'),
      say('ونضغط «التالي»'),
      after(0.2, click('tap=التالي')),
      after(0.6, scroll('tap=إضافة خاصية')),
    ),
    par(
      spot('tap=إضافة خاصية'),
      say('انزل لـ«الخصائص والمتغيّرات»، واضغط «إضافة خاصية»'),
      after(1.4, click('tap=إضافة خاصية'), after(0.3, unspot())),
    ),
    par(
      spot('hint=اللون'),
      after(0.5, type('hint=اللون', 'اللون')),
      seq(say('اكتب اسم الخاصية'), say('زي اللون، أو المقاس، أو الخامة')),
    ),
    par(
      spot('text=دائرة بلونها عند المشتري'),
      say('ولو هي ألوان، فيه نوع «لون»', { sub: 'العميل بيشوف دايرة باللون نفسه' }),
    ),
    par(
      spot('[role=dialog] input[placeholder="أحمر"]'),
      after(0.4, type('[role=dialog] input[placeholder="أحمر"]', 'أحمر')),
      seq(say('وبعدين القيم'), say('أول لون أحمر')),
    ),
    par(
      spot('tap=إضافة قيمة'),
      say('ومن «إضافة قيمة» تزوّد التاني'),
      after(0.6, click('tap=إضافة قيمة')),
    ),
    par(
      spot('[role=dialog] input[placeholder="أحمر"] >> nth=1'),
      seq(
        after(0.3, type('[role=dialog] input[placeholder="أحمر"] >> nth=1', 'أبيض')),
        click('[role=dialog] button:has-text("حفظ")'),
      ),
      seq(say('واللون التاني أبيض'), par(spot('[role=dialog] button:has-text("حفظ")'), say('واضغط «حفظ»'))),
    ),
    par(
      unspot(),
      spot('text=المتغيّر'),
      say('وكده اتعمل متغيّر لكل لون', { sub: 'كل واحد بسعره ومخزونه ورمزه' }),
      after(0.3, zoom('text=المتغيّر', 1.3)),
    ),
    par(
      unspot(),
      wide(),
      scene(
        {
          kind: 'cards',
          title: 'الخصائص بتتضرب في بعض',
          cards: [
            { icon: 'palette', title: 'اللون', sub: 'أحمر · أبيض' },
            { icon: 'layers', title: 'الحجم', sub: 'صغير · كبير' },
            { icon: 'grid', title: 'أربع متغيّرات', sub: 'لون في حجم' },
            { icon: 'card', title: 'كل واحد بسعره', sub: 'ومخزونه وصورته' },
          ],
        },
        say('ولو زوّدت خاصية تانية، زي الحجم'),
        say('لونين'),
        say('في حجمين'),
        say('يبقوا أربع متغيّرات'),
        say('وكل متغيّر ليه سعره ومخزونه وصورته'),
      ),
    ),
    par(
      spot('role=button[name="صورة المتغيّر"] >> nth=0'),
      say('ومن هنا تحط صورة لكل متغيّر', { sub: 'عشان العميل يشوف اللون اللي اختاره' }),
    ),
    par(
      unspot(),
      scene(
        { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'SEO المنتج وحالة النشر' },
        say('وفي الحلقة الجاية', { sub: 'نتحكم مين يشوف المنتج وفين' }),
      ),
    ),
  ],
}

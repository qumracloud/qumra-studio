import { after, click, open, par, say, scene, scroll, seq, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

const NAME = 'بوكيه الجوري الأحمر — ١٢ وردة'
const DESC = 'اتناشر وردة جوري حمرا طبيعية، ملفوفة بورق كرافت وشريطة ستان. هدية مناسبة لعيد الميلاد والمناسبات.'

/**
 * الكورس ٢٫١ — إضافة أول منتج.
 *
 * بيعمل منتج حقيقي («التالي» بتنشئه و«حفظ» بتحفظ الوصف)، والتنضيف بيمسحه
 * بعد اللقط — الحارس اسمه بالظبط.
 */
export const course21: Lesson = {
  id: 'course-2-1',
  title: 'إضافة أول منتج',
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
    open(STORE),
    say('في الحلقة دي هنضيف أول منتج في متجرك', { sub: 'من الاسم لحد ما يتحفظ' }),
    par(
      spot('tap=الكتالوج'),
      say('افتح «الكتالوج»'),
      after(0.2, click('tap=الكتالوج')),
    ),
    par(
      spot('tap=إضافة منتج'),
      say('واضغط «إضافة منتج»'),
      after(0.2, click('tap=إضافة منتج')),
    ),
    par(unspot(), scene(
      {
        kind: 'compare',
        title: 'منتج واحد ولا كتالوج كامل؟',
        right: { label: 'منتج واحد', icon: 'package', items: ['بتكتبه بنفسك', 'لو منتجاتك قليلة', 'وده اللي هنعمله دلوقتي'] },
        left: { label: 'كتالوج كامل', icon: 'layers', items: ['ملف Excel', 'لو منتجاتك كتير', 'ليه حلقة لوحده'] },
      },
      say('قُدّامك طريقتين: منتج واحد بتكتبه بنفسك'),
      say('أو كتالوج كامل من ملف Excel', { voice: 'أو كتالوج كامل من ملف إكسيل، ودي ليها حلقة لوحدها' }),
    )),
    par(
      spot('tap=منتج واحد'),
      say('هنختار «منتج واحد»'),
      after(0.4, click('tap=منتج واحد')),
    ),
    par(
      spot('hint=بوكيه ورد'),
      after(0.3, zoom('hint=بوكيه ورد', 1.4)),
      after(0.6, type('hint=بوكيه ورد', NAME)),
      seq(say('واكتب اسم المنتج'), say('بالاسم اللي العميل بيدوّر بيه', { sub: 'مش الاسم اللي انت بتسمّيه بيه في المخزن' })),
    ),
    par(
      unspot(),
      wide(),
      scene(
        {
          kind: 'points',
          title: 'الاسم اللي بيبيع',
          items: [
            { icon: 'sparkles', text: 'واضح: إيه هو بالظبط' },
            { icon: 'users', text: 'بكلام العميل مش كلامك' },
            { icon: 'check', text: 'فيه التفصيلة المهمة: العدد أو المقاس' },
          ],
        },
        say('الاسم اللي بيبيع'),
        say('واضح، إيه هو بالظبط'),
        say('بالكلام اللي العميل بيقوله'),
        say('وفيه التفصيلة المهمة، زي العدد أو المقاس'),
      ),
    ),
    par(
      spot('tap=التالي'),
      say('واضغط «التالي»'),
      after(0.2, click('tap=التالي')),
    ),
    par(
      unspot(),
      say('المنتج اتعمل، ودي صفحته', { sub: 'كل تفاصيله في صفحة واحدة' }),
      after(1.5, scroll('[contenteditable=true]')),
    ),
    /* الوصف طويل في الكتابة — المشهد بيبدأ والكتابة لسه بتخلص تحته */
    par(
      spot('[contenteditable=true]'),
      after(0.6, type('[contenteditable=true]', DESC)),
      seq(
        say('ابدأ بالوصف'),
        say('اكتب اللي يقنع العميل يشتري', { sub: 'إيه هو، معمول من إيه، ويناسب مين' }),
        par(
          unspot(),
          scene(
            {
              kind: 'points',
              title: 'الوصف الكويس بيجاوب على',
              items: [
                { icon: 'package', text: 'إيه هو بالظبط؟' },
                { icon: 'layers', text: 'معمول من إيه؟' },
                { icon: 'users', text: 'يناسب مين؟' },
                { icon: 'sparkles', text: 'وليه يشتريه منك؟' },
              ],
            },
            say('الوصف الكويس بيجاوب على أربع أسئلة'),
            say('إيه هو بالظبط'),
            say('معمول من إيه'),
            say('يناسب مين'),
            say('وليه يشتريه منك انت'),
          ),
        ),
      ),
    ),
    par(
      spot('tap=حفظ'),
      say('واضغط «حفظ»'),
      after(0.2, click('tap=حفظ')),
    ),
    par(unspot(), say('وكده أول منتج في متجرك اتعمل', { sub: 'وفي الحلقات الجاية نكمّل صوره وسعره وخياراته' })),
    scene(
      { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'صور ووسائط المنتج' },
      say('وفي الحلقة الجاية', { sub: 'نضيف صور المنتج' }),
    ),
  ],
}

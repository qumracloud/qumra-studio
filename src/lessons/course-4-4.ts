import { after, click, open, par, point, say, scene, scroll, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/**
 * الكورس ٤٫٤ — القوائم (Menus) من اللوحة على الويب.
 *
 * القائمتين، وبنود القائمة، والترتيب، وإضافة بند. البند الجديد بيتكتب
 * ومابيتحفظش — الصفحة بتتقفل من غير «حفظ» والقائمة بتفضل زي ما هي.
 * الأسهم بتتشرح بالإشارة مش بالضغط (الضغط بيحفظ الترتيب على طول).
 */
export const course44: Lesson = {
  id: 'course-4-4',
  title: 'القوائم',
  kicker: 'الوحدة الرابعة · تصميم المتجر',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(`${STORE}/menus`),
    say('القوائم هي الطريق اللي العميل بيمشي فيه جوّه متجرك'),
    scene(
      {
        kind: 'cards',
        title: 'في كل متجر قائمتين',
        cards: [
          { icon: 'layers', title: 'القائمة الرئيسية', sub: 'فوق في أول كل صفحة' },
          { icon: 'grid', title: 'القائمة السفلية', sub: 'في الفوتر، آخر الصفحة' },
        ],
      },
      say('وفي كل متجر قائمتين'),
      say('الرئيسية، فوق في أول كل صفحة'),
      say('والسفلية، في آخر الصفحة'),
    ),
    par(
      spot('text=من نحن'),
      say('وكل قائمة جوّاها بنود', { sub: 'كل بند اسم بيقراه العميل، ووجهة بيروح لها' }),
      after(0.3, zoom('text=من نحن', 1.5)),
    ),
    par(
      spot('[aria-label="تحريك لأسفل"]'),
      say('وترتّبها بالأسهم دي', { sub: 'ترتيبها هنا هو ترتيبها عند العميل' }),
      after(0.6, point('[aria-label="تحريك لأسفل"]')),
    ),
    par(
      wide(),
      spot('tap=تعديل'),
      say('وعشان تعدّل قائمة، اضغط «تعديل»'),
      after(1, click('tap=تعديل'), after(0.4, unspot())),
    ),
    par(spot('text=بنود القائمة'), say('هنا اسم القائمة وبنودها', { sub: 'كل بند فيه اسمه ونوع وجهته والوجهة نفسها' })),
    par(unspot(), scroll('tap=إضافة عنصر'), say('ولو عايز بند جديد')),
    par(spot('tap=إضافة عنصر'), say('اضغط «إضافة عنصر»'), after(0.6, click('tap=إضافة عنصر'))),
    par(
      wide(),
      scene(
        {
          kind: 'flow',
          title: 'وقائمة جوّه قائمة',
          steps: [
            { icon: 'layers', text: 'القائمة الرئيسية' },
            { icon: 'package', text: 'بند «الورد»' },
            { icon: 'grid', text: 'قائمة فرعية' },
            { icon: 'box', text: 'فازات · بوكيهات · علب' },
          ],
        },
        say('ولو أقسامك كتير، اعمل قائمة جوّه قائمة'),
        say('البند يفتح قائمة تانية', { sub: 'من نوع الوجهة «القوائم»' }),
      ),
    ),
    scene(
      { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'الصفحات (من نحن، اتصل بنا)' },
      say('وفي الفيديو الجاي', { sub: 'نعمل صفحات متجرك الثابتة' }),
    ),
  ],
}

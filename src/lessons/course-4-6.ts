import { after, click, open, par, say, scene, seq, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/**
 * الكورس ٤٫٦ — المقالات والمدونة.
 *
 * المقالة الجديدة بتتكتب ومابتتحفظش.
 */
export const course46: Lesson = {
  id: 'course-4-6',
  title: 'المقالات والمدونة',
  kicker: 'الوحدة الرابعة · تصميم المتجر',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(`${STORE}/articles`),
    say('المدوّنة بتجيبلك زيارات من البحث', { sub: 'من غير ما تدفع إعلانات' }),
    scene(
      {
        kind: 'flow',
        title: 'المقالة بتشتغل إزاي؟',
        steps: [
          { icon: 'sparkles', text: 'مقالة مفيدة' },
          { icon: 'chart', text: 'تظهر في البحث' },
          { icon: 'users', text: 'حد يلاقيها' },
          { icon: 'store', text: 'يدخل متجرك' },
        ],
      },
      say('المقالة بتشتغل كده'),
      say('تكتب مقالة مفيدة عن اللي بتبيعه'),
      say('تظهر في نتايج البحث', { voice: 'تظهر في نتايج البحث على جوجل' }),
      say('حد بيدوّر يلاقيها'),
      say('ومنها يدخل متجرك'),
    ),
    par(
      spot('tap=مقالة جديدة'),
      say('عشان تكتب مقالة، اضغط «مقالة جديدة»'),
      after(1.2, click('tap=مقالة جديدة'), after(0.4, unspot())),
    ),
    /* العنوان والوصف بيتكتبوا ورا بعض والكلام مكمّل جنبهم */
    par(
      spot('hint=كيف تختار'),
      seq(
        after(0.3, type('hint=كيف تختار', 'إزاي تختار ورد الهدية المناسب؟')),
        type('textarea', 'دليل سريع لاختيار ورد يناسب المناسبة والميزانية.'),
      ),
      seq(
        say('اكتب عنوان يجاوب سؤال العميل'),
        par(spot('textarea'), say('ووصف قصير', { sub: 'سطرين بيظهروا في نتايج البحث' })),
        par(spot('[contenteditable=true]'), say('والمحتوى نفسه', { sub: 'بعناوين وصور، زي أي مقالة' })),
        par(spot('text=النشر'), say('ومن «النشر» تختار', { sub: 'مسوّدة، أو منشور، أو مجدولة في وقت بتحدّده' })),
      ),
    ),
    par(
      wide(),
      spot('text=التصنيف والوسوم'),
      say('والتصنيف والوسوم بيرتّبوا مقالاتك', { sub: 'تصنيف واحد لكل مقالة، والوسوم براحتك' }),
    ),
    par(
      unspot(),
      scene(
        { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'مكتبة الوسائط والسياسات' },
        say('وفي الفيديو الجاي', { sub: 'صورك وسياسات متجرك' }),
      ),
    ),
  ],
}

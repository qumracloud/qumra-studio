import { after, click, open, par, say, scene, seq, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/**
 * الكورس ٤٫٥ — الصفحات (من نحن، اتصل بنا).
 *
 * الصفحة الجديدة بتتكتب ومابتتحفظش. صفحة الاختبار اللي في المتجر
 * («QA test page») مستخبّية من اللقطات.
 */
export const course45: Lesson = {
  id: 'course-4-5',
  title: 'الصفحات (من نحن، اتصل بنا)',
  kicker: 'الوحدة الرابعة · تصميم المتجر',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  /* صفحة اختبار في المتجر — الصف بتاعها بس */
  hide: ['div.qi-hover:has([aria-label^="تعديل QA"])'],
  actions: [
    open(`${STORE}/pages`),
    say('الصفحات الثابتة زي «من نحن» و«تواصل معنا»', { sub: 'كلام بيعرّف العميل بيك وبيطمّنه' }),
    par(
      spot('text=من نحن'),
      say('كل صفحة ليها رابط', { sub: 'ومكتوب جنبها هي في أنهي قائمة' }),
      after(0.3, zoom('text=من نحن', 1.4)),
    ),
    par(
      wide(),
      spot('tap=صفحة جديدة'),
      say('ولو عايز صفحة جديدة، اضغط «صفحة جديدة»'),
      after(1.2, click('tap=صفحة جديدة'), after(0.4, unspot())),
    ),
    /* الكتابة أطول من الجمل — الجملة اللي بعدها بتبدأ والكتابة شغّالة */
    par(
      spot('hint=عنوان الصفحة'),
      after(0.3, type('hint=عنوان الصفحة', 'طرق الدفع')),
      seq(say('اكتب العنوان'), par(spot('hint=about-us'), say('والرابط بيتعمل لوحده من العنوان'))),
    ),
    par(
      spot('[contenteditable=true]'),
      after(0.4, type('[contenteditable=true]', 'بنقبل الدفع عند الاستلام، والمحافظ الإلكترونية، والبطاقات البنكية.')),
      seq(
        say('واكتب المحتوى', { sub: 'وتقدر تحط عناوين وصور وجداول' }),
        par(
          spot('text=الظهور'),
          say('ومن «الظهور» تختار الصفحة ظاهرة ولا مخفيّة', { sub: 'المخفيّة بتفضل محفوظة، بس العملاء مش شايفينها' }),
        ),
      ),
    ),
    par(
      unspot(),
      wide(),
      scene(
        {
          kind: 'points',
          title: 'صفحات لازم تبقى في متجرك',
          items: [
            { icon: 'users', text: 'من نحن' },
            { icon: 'headset', text: 'تواصل معنا' },
            { icon: 'sparkles', text: 'الأسئلة الشائعة' },
            { icon: 'card', text: 'طرق الدفع والشحن' },
          ],
        },
        say('وفيه صفحات لازم تبقى في متجرك'),
        say('من نحن'),
        say('وتواصل معنا'),
        say('والأسئلة الشائعة'),
        say('وطرق الدفع والشحن', { sub: 'عشان العميل يشتري وهو مطمّن' }),
      ),
    ),
    scene(
      { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'المقالات والمدونة' },
      say('وفي الفيديو الجاي', { sub: 'المدوّنة وإزاي تجيبلك زيارات' }),
    ),
  ],
}

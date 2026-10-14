import { after, click, open, par, say, scene, seq, spot, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/**
 * الكورس ٤٫٧ — مكتبة الوسائط والسياسات. آخر حلقة في الوحدة الرابعة.
 *
 * «حفظ» السياسة `press: false` — مافيش نص بيتغيّر.
 */
export const course47: Lesson = {
  id: 'course-4-7',
  title: 'مكتبة الوسائط والسياسات',
  kicker: 'الوحدة الرابعة · تصميم المتجر',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(`${STORE}/media/files`),
    say('مكتبة الوسائط فيها كل صور متجرك', { sub: 'في مكان واحد' }),
    par(
      spot('text=اسحب الصور هنا'),
      say('ارفع كذا صورة مرة واحدة', { sub: 'اسحبهم هنا، أو اختارهم من جهازك' }),
      after(0.3, zoom('text=اسحب الصور هنا', 1.3)),
    ),
    par(wide(), spot('hint=اسم الملف'), say('ولو صورك كتير، ابحث باسم الملف')),
    par(
      unspot(),
      scene(
        {
          kind: 'points',
          title: 'صورة أحسن، بيع أكتر',
          items: [
            { icon: 'sparkles', text: 'خلفية فاتحة ونضيفة' },
            { icon: 'grid', text: 'نفس المقاس لكل المنتجات' },
            { icon: 'box', text: 'أقل من ٥ ميجا للصورة' },
          ],
        },
        say('ونصيحة للصور'),
        say('خلفية فاتحة ونضيفة'),
        say('ونفس المقاس لكل المنتجات'),
        say('وأقل من ٥ ميجا للصورة'),
      ),
    ),

    /* ── السياسات ──────────────────────────────────────────────────── */
    par(open(`${STORE}/policies`), say('والسياسات بتطمّن العميل قبل ما يدفع', { sub: 'وبتظهر له في صفحة الدفع' })),
    par(
      spot('text=سياسة الاسترجاع'),
      say('عندك أربع سياسات', { sub: 'الاسترجاع، والخصوصية، وشروط الاستخدام، والشحن' }),
      after(0.3, zoom('text=سياسة الاسترجاع', 1.3)),
    ),
    par(
      wide(),
      spot('tap=تعديل'),
      say('ولتعديل أي سياسة، اضغط «تعديل»'),
      after(1, click('tap=تعديل'), after(0.4, unspot())),
    ),
    par(
      spot('text*=استخدام نصّ المنصّة الجاهز'),
      say('وتقدر تبدأ من نص جاهز', { sub: 'من منصة قُمرة، وتعدّله بكلامك' }),
    ),
    par(
      spot('tap=حفظ'),
      after(0.1, click('tap=حفظ', { press: false })),
      seq(
        say('واحفظ'),
        par(
          unspot(),
          wide(),
          scene(
            { kind: 'title', eyebrow: 'خلّصنا الوحدة الرابعة', title: 'الوحدة الخامسة: الأسواق والشحن' },
            say('كده خلّصنا الوحدة الرابعة', { sub: 'وفي الوحدة الجاية: الأسواق والشحن' }),
          ),
        ),
      ),
    ),
  ],
}

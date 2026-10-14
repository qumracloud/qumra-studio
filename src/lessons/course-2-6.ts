import { after, click, open, par, say, scene, seq, snap, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

const LIST = `${STORE}/products`

/**
 * الكورس ٢٫٦ — البحث والفلترة والإجراءات الجماعية.
 *
 * التحديد بيتعمل بجد، بس ولا إجراء جماعي بيتضغط (والحذف بيتشرح من غير
 * ضغط). نسخ المنتج مش موجود في اللوحة على الويب — مش بيتقال.
 */
export const course26: Lesson = {
  id: 'course-2-6',
  title: 'البحث والفلترة والنسخ والإجراءات الجماعية',
  kicker: 'الوحدة التانية · المنتجات',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(LIST),
    say('دي قايمة منتجاتك', { sub: 'كل منتج بصورته وتصنيفه وسعره ومخزونه' }),
    par(
      spot('main button:has-text("منشور")'),
      say('ومن فوق بتفلتر بالحالة', { sub: 'الكل، أو المنشور، أو المسوّدة' }),
      after(0.3, zoom('main button:has-text("منشور")', 1.5)),
    ),
    par(
      wide(),
      spot('hint=اسم المنتج'),
      after(0.5, type('hint=اسم المنتج', 'فازة')),
      seq(say('ولو بتدوّر على منتج معيّن'), say('ابحث باسمه')),
    ),
    snap({ delay: 2 }),
    par(say('وهتلاقي كل اللي فيه الكلمة دي', { sub: 'أسرع من إنك تقلّب الصفحات' })),
    par(
      spot('main select'),
      say('وتقدر تفلتر بقناة البيع، أو التصنيف، أو السعر', { sub: 'وتجمع أكتر من فلتر مع بعض' }),
    ),
    par(
      spot('tap=مسح الكل'),
      say('ومن «مسح الكل» ترجع للقايمة كلها'),
      after(0.8, click('tap=مسح الكل'), after(0.3, unspot())),
    ),

    /* ── التحديد ───────────────────────────────────────────────────── */
    par(
      spot('tap=سلة الورد الأحمر والأبيض'),
      say('ولو عايز تعدّل كذا منتج مرة واحدة'),
      after(0.4, click('main input[type=checkbox] >> nth=1')),
    ),
    par(
      spot('tap=صندوق القش بالورد البينك'),
      say('حدّدهم من المربّع اللي جنب كل منتج'),
      after(0.3, click('main input[type=checkbox] >> nth=2')),
    ),
    par(
      spot('text*=حُدِّد'),
      say('وهيظهرلك شريط فيه الإجراءات الجماعية'),
    ),
    par(
      unspot(),
      scene(
        {
          kind: 'cards',
          title: 'بضغطة واحدة لكل المحدّد',
          cards: [
            { icon: 'flag', title: 'نشر أو إلغاء النشر', sub: 'تظهّرهم أو تخبّيهم' },
            { icon: 'layers', title: 'إضافة لتصنيف', sub: 'تجمعهم في قسم واحد' },
            { icon: 'x', title: 'حذف', sub: 'نهائي، فخلي بالك' },
          ],
        },
        say('بضغطة واحدة لكل المنتجات اللي حدّدتها'),
        say('تنشرها أو تخبّيها'),
        say('أو تضيفها لتصنيف'),
        say('أو تحذفها، بس الحذف نهائي'),
      ),
    ),
    par(
      spot('role=button[name="تحديد الكل"]'),
      say('ولو عايز كل المنتجات، اضغط «تحديد الكل»'),
    ),
    par(
      spot('main button:text-is("إلغاء")'),
      say('و«إلغاء» بيشيل التحديد'),
      after(0.6, click('main button:text-is("إلغاء")'), after(0.4, unspot())),
    ),
    par(
      spot('role=button[name="شبكة"]'),
      say('وكمان تقدر تشوف منتجاتك كشبكة صور', { sub: 'أسهل لو بتراجع الصور' }),
      after(1.2, click('role=button[name="شبكة"]'), after(0.4, unspot())),
    ),
    par(
      wide(),
      scene(
        { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'استيراد وتصدير المنتجات' },
        say('وفي الحلقة الجاية', { sub: 'نضيف منتجات كتير من ملف واحد' }),
      ),
    ),
  ],
}

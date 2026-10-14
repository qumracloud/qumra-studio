import { after, click, open, par, say, scene, scroll, seq, snap, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/**
 * الكورس ٣٫٢ — المجموعات التلقائية بالشروط.
 *
 * تصنيف «بشرط»: المنتج بيدخل ويخرج لوحده حسب سعره. الشرط المتاح في
 * اللوحة دلوقتي هو نطاق السعر. «إنشاء التصنيف» `press: false`.
 */
export const course32: Lesson = {
  id: 'course-3-2',
  title: 'المجموعات التلقائية بالشروط',
  kicker: 'الوحدة التالتة · المجموعات والمخزون',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(`${STORE}/products/collections`),
    say('في الفيديو اللي فات عملنا تصنيف بنختار منتجاته بإيدنا', { sub: 'النهارده تصنيف بيملا نفسه لوحده' }),

    scene(
      {
        kind: 'compare',
        title: 'يدويّاً ولا بشرط؟',
        right: { label: 'يدويّاً', icon: 'user', items: ['إنت بتختار المنتجات', 'بتضيف وتشيل بإيدك', 'مناسب للعروض المختارة'] },
        left: { label: 'بشرط', icon: 'sparkles', items: ['المنتجات بتدخل لوحدها', 'بيتحدّث مع كل تغيير', 'مناسب للفئات الثابتة'] },
      },
      say('اليدوي إنت اللي بتختار منتجاته', { sub: 'مناسب للعروض والمنتجات المختارة' }),
      say('واللي بشرط، المنتجات بتدخله لوحدها', { sub: 'وبيتحدّث مع كل تغيير في الكتالوج' }),
    ),

    par(
      spot('tap=إضافة تصنيف'),
      say('اضغط «إضافة تصنيف»'),
      after(0.3, click('tap=إضافة تصنيف')),
    ),
    par(
      spot('hint=عروض الصيف'),
      after(0.4, zoom('hint=عروض الصيف', 1.4)),
      after(0.6, type('hint=عروض الصيف', 'هدايا أقل من ٧٠٠ جنيه')),
      seq(say('واكتب اسمه'), say('هنعمل تصنيف للهدايا اللي سعرها أقل من ٧٠٠ جنيه')),
      after(3.0, unspot(), wide(), scroll('text=طريقة الملء')),
    ),
    par(
      spot('text=بشرط'),
      say('المرة دي اختار «بشرط»', { sub: 'كل منتج يطابق الشرط يدخله تلقائياً' }),
      after(0.8, click('text=بشرط')),
      after(2.6, unspot(), scroll('label=السعر إلى')),
    ),
    par(
      spot('label=السعر إلى'),
      after(0.3, zoom('label=السعر إلى', 1.5)),
      after(0.6, type('label=السعر إلى', '700')),
      seq(say('والشرط هنا هو السعر'), say('اكتب أقل سعر أو أعلى سعر، أو الاتنين', { sub: 'وسيب الخانة فاضية لو مالهاش حد' })),
    ),
    snap({ delay: 1.5 }),
    par(
      wide(),
      spot('text*=يطابقه الآن'),
      say('وعلى طول بتشوف كام منتج داخل', { sub: 'خمس منتجات من كتالوجك دلوقتي' }),
    ),

    scene(
      {
        kind: 'flow',
        title: 'وبعد كده بيشتغل لوحده',
        steps: [
          { icon: 'package', text: 'تضيف منتج جديد' },
          { icon: 'card', text: 'سعره ٦٠٠ جنيه' },
          { icon: 'check', text: 'يدخل التصنيف لوحده' },
        ],
      },
      say('ولو أضفت منتج جديد سعره ستمية جنيه'),
      say('هيدخل التصنيف لوحده من غير ما تعمل حاجة'),
      say('ولو غليت سعره، بيخرج لوحده برضه'),
    ),

    par(
      spot('tap=إنشاء التصنيف'),
      say('وفي الآخر اضغط «إنشاء التصنيف»'),
      after(0.3, zoom('tap=إنشاء التصنيف', 1.5)),
      after(1.1, click('tap=إنشاء التصنيف', { press: false })),
    ),

    par(
      unspot(),
      wide(),
      scene(
        { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'المخزون: عرض وتعديل الكميات' },
        say('وفي الفيديو الجاي', { sub: 'نشوف مخزونك ونظبط الكميات' }),
      ),
    ),
  ],
}

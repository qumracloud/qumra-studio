import { after, click, offstage, open, par, say, scene, scroll, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/**
 * الكورس ٦٫٣ — الشحنة وبوليصة الشحن.
 *
 * فورم «إنشاء شحنة» على الطلب التجريبي #١٠٠٠ بيتملا، و«إنشاء شحنة» الأخيرة
 * `press: false` — مافيش شحنة جديدة بتتعمل في كل لقط. الشكل بعد الشحن من
 * #١٠٠١، وعليه شحنة تجريبية متعملة قبل كده (QM-24871).
 */
const DLG = '[role=dialog]'

export const course63: Lesson = {
  id: 'course-6-3',
  title: 'الشحنة وبوليصة الشحن',
  kicker: 'الوحدة السادسة · إدارة الطلبات',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(`${STORE}/orders/6acd8a94de9241cf5e1132b6`),
    say('الطلب اتأكّد واتجهّز', { sub: 'يلا نشحنه' }),
    scene(
      {
        kind: 'flow',
        title: 'من المخزن لإيد العميل',
        steps: [
          { icon: 'box', text: 'تجهّز الطلب' },
          { icon: 'truck', text: 'تعمل شحنة' },
          { icon: 'sparkles', text: 'رقم تتبّع' },
          { icon: 'users', text: 'المندوب يستلم' },
          { icon: 'check', text: 'العميل يستلم' },
        ],
      },
      say('الشحنة هي اللي بتربط الطلب بشركة الشحن'),
      say('فيها رقم التتبّع، والبوليصة، والمبلغ اللي المندوب هيحصّله'),
    ),

    /* ── إنشاء شحنة ────────────────────────────────────────────────── */
    par(scroll('tap=إنشاء شحنة'), say('في صفحة الطلب، جزء «الشحنات»')),
    par(
      spot('tap=إنشاء شحنة'),
      say('اضغط «إنشاء شحنة»'),
      after(0.3, zoom('tap=إنشاء شحنة', 1.4)),
      after(0.3, click('tap=إنشاء شحنة')),
    ),
    par(unspot(), wide(), spot(`${DLG} >> text=يُشحن من`), say('هتلاقي المنتجات، وهتتشحن منين ولفين', { sub: 'من فرعك لعنوان العميل' })),
    par(
      spot('label=رقم التتبّع'),
      say('واكتب رقم التتبّع اللي شركة الشحن ادّتهولك'),
      after(0.3, zoom('label=رقم التتبّع', 1.5)),
      after(0.8, type('label=رقم التتبّع', 'QM-30512')),
    ),
    par(
      wide(),
      spot('label=رابط البوليصة'),
      say('ولو الشركة بعتتلك بوليصة، حط رابطها هنا', { sub: 'عشان تطبعها وتلزقها على الكرتونة' }),
    ),
    par(
      spot('label=مبلغ التحصيل'),
      say('و«مبلغ التحصيل» سيبه فاضي', { sub: 'المنصة بتحسبه لوحدها من الطلب' }),
    ),
    par(
      unspot(),
      scene(
        {
          kind: 'points',
          title: 'الدفع عند الاستلام',
          items: [
            { icon: 'users', text: 'المندوب بيحصّل من العميل' },
            { icon: 'truck', text: 'الفلوس بتفضل عند شركة الشحن' },
            { icon: 'card', text: 'وبتوصلك في التسوية' },
          ],
        },
        say('ولو الطلب دفع عند الاستلام'),
        say('المندوب بيحصّل الفلوس من العميل'),
        say('والفلوس بتفضل عند شركة الشحن'),
        say('لحد ما توصلك في التسوية'),
      ),
    ),
    par(
      spot(`${DLG} button:has-text("إنشاء شحنة")`),
      say('واضغط «إنشاء شحنة»'),
      after(0.3, click(`${DLG} button:has-text("إنشاء شحنة")`, { press: false })),
    ),

    /* ── بعد الشحن ─────────────────────────────────────────────────── */
    offstage(`${DLG} button:has-text("إلغاء")`),
    par(unspot(), open(`${STORE}/orders/6acd8aa9de9241cf5e1132d2`), say('وده شكل الطلب بعد ما الشحنة اتعملت')),
    par(scroll('text=QM-24871'), say('في «الشحنات» هتلاقي الشحنة برقم التتبّع')),
    par(
      spot('text=QM-24871'),
      say('وحالة الشحن بتتغيّر مع الطلب', { sub: 'لحد ما يبقى «تم التوصيل»' }),
      after(0.3, zoom('text=QM-24871', 1.5)),
    ),

    par(
      unspot(),
      wide(),
      scene(
        { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'الفاتورة والإلغاء والاسترداد' },
        say('وفي الفيديو الجاي', { sub: 'الفاتورة، ولو العميل لغى أو رجّع' }),
      ),
    ),
  ],
}

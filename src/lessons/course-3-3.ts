import { after, click, offstage, open, par, say, scene, seq, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

const ITEM = 'a[href="/store/lsikgylg/inventory/6ac6b5ba461bd9fba094c591"]'

/**
 * الكورس ٣٫٣ — المخزون: عرض وتعديل الكميات.
 *
 * شاشة «المخزن»، ومعنى كل عمود، وتعديل كمية منتج. التعديل بيظهر في
 * شريط «صفّ غير محفوظ» — «حفظ» `press: false`، وبعدها «تجاهل» من ورا
 * الكاميرا، فالكمية في «بيت الورد» مابتتغيّرش.
 */
export const course33: Lesson = {
  id: 'course-3-3',
  title: 'المخزون: عرض وتعديل الكميات',
  kicker: 'الوحدة التالتة · المجموعات والمخزون',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(`${STORE}/inventory`),
    say('دي شاشة «المخزن»', { sub: 'كل منتجاتك وكمياتها في مكان واحد' }),
    par(
      spot('text=المتاح للبيع'),
      say('«المتاح للبيع» ده اللي العميل يقدر يطلبه دلوقتي'),
      after(0.3, zoom('text=المتاح للبيع', 1.4)),
    ),
    par(spot('text=في الرفّ'), say('و«في الرفّ» اللي موجود عندك فعلاً')),
    par(
      wide(),
      spot('text=أوشك على النفاد'),
      say('والحالة بتنبّهك لو منتج قرّب يخلص'),
      after(0.4, zoom('text=أوشك على النفاد', 1.4)),
    ),

    par(
      unspot(),
      wide(),
      scene(
        {
          kind: 'cards',
          title: 'كل رقم معناه إيه؟',
          cards: [
            { icon: 'check', title: 'المتاح للبيع', sub: 'اللي العميل يقدر يطلبه' },
            { icon: 'box', title: 'في الرفّ', sub: 'موجود عندك فعلاً' },
            { icon: 'cart', title: 'محجوز', sub: 'في طلبات لسه ماتشحنتش' },
            { icon: 'truck', title: 'قادم', sub: 'بضاعة لسه في الطريق' },
          ],
        },
        say('خلّينا نفهم الأرقام'),
        say('المتاح للبيع، اللي العميل يقدر يطلبه'),
        say('وفي الرفّ، اللي موجود عندك فعلاً'),
        say('والمحجوز، في طلبات لسه ماتشحنتش'),
        say('والقادم، بضاعة لسه في الطريق'),
      ),
    ),

    /* ── تعديل كمية ────────────────────────────────────────────────── */
    par(
      spot(ITEM),
      say('عشان تعدّل كمية منتج، افتحه من القايمة'),
      after(1.2, click(ITEM), after(0.4, unspot())),
    ),
    par(
      spot('text=الفروع'),
      say('هتلاقي كميته بالتفصيل في كل فرع', { sub: 'وده بنشرحه أكتر في الفيديو الجاي' }),
    ),
    par(
      spot('main input >> nth=0'),
      after(0.3, zoom('main input >> nth=0', 1.5)),
      after(0.6, type('main input >> nth=0', '12')),
      seq(say('غيّر الرقم'), say('والتعديل بيفضل مش محفوظ لحد ما تأكّده')),
    ),
    par(
      wide(),
      spot('tap=حفظ'),
      say('واضغط «حفظ»', { sub: 'أو «تجاهل» لو غيّرت رأيك' }),
      after(0.4, zoom('tap=حفظ', 1.5)),
      after(1.2, click('tap=حفظ', { press: false })),
    ),

    /* ── الخصم التلقائي ────────────────────────────────────────────── */
    par(
      unspot(),
      wide(),
      offstage('tap=تجاهل'),
      scene(
        {
          kind: 'flow',
          title: 'ومع كل طلب، المخزون بيتظبط لوحده',
          steps: [
            { icon: 'cart', text: 'عميل بيطلب' },
            { icon: 'box', text: 'الكمية بتتحجز' },
            { icon: 'truck', text: 'الطلب بيتشحن' },
            { icon: 'check', text: 'بتتخصم من الرفّ' },
          ],
        },
        say('ومش محتاج تعدّل بإيدك مع كل طلب'),
        say('أول ما عميل يطلب، الكمية بتتحجز'),
        say('ولما الطلب يتشحن'),
        say('بتتخصم من الرفّ لوحدها'),
      ),
    ),
    scene(
      { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'أكتر من موقع وسجل الحركة' },
      say('وفي الفيديو الجاي', { sub: 'الفروع، وسجل كل حركة في مخزونك' }),
    ),
  ],
}

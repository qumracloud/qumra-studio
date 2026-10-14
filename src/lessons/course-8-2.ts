import { after, click, offstage, open, par, say, scene, seq, snap, spot, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/**
 * الكورس ٨٫٢ — المحفظة.
 *
 * الرصيد والمعاملات وشحن الرصيد. نافذة الشحن بتتفتح بجد، و«متابعة الدفع»
 * `press: false` — مافيش شحن بيحصل. ورصيد الهيدر بيفضل مخفي (•••••).
 */
export const course82: Lesson = {
  id: 'course-8-2',
  title: 'المحفظة',
  kicker: 'الوحدة التامنة · الخطة والموبايل ونقطة البيع',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(`${STORE}/account/wallet`),
    say('دي محفظتك على منصة قُمرة', { sub: 'رصيد واحد لكل متاجرك' }),
    par(
      spot('text=الرصيد الفعليّ'),
      say('الرصيد الفعلي، ده اللي تقدر تصرف منه'),
      after(0.3, zoom('text=الرصيد الفعليّ', 1.4)),
    ),
    par(spot('text=معلّق'), say('والمعلّق، مبالغ لسه مستنية تأكيد')),
    par(
      wide(),
      spot('text=تفاصيل المعاملات'),
      say('وتحت كل معاملة', { sub: 'شحن أو دفع، بالضريبة والحالة' }),
    ),

    par(
      unspot(),
      scene(
        {
          kind: 'flow',
          title: 'المحفظة بتشتغل إزاي؟',
          steps: [
            { icon: 'card', text: 'تشحن ببطاقتك' },
            { icon: 'shield', text: 'بوابة دفع آمنة' },
            { icon: 'layers', text: 'الرصيد في المحفظة' },
            { icon: 'palette', text: 'تدفع الباقة والثيمات' },
          ],
        },
        say('تشحن المحفظة ببطاقتك', { sub: 'على صفحة بوابة دفع آمنة' }),
        say('والرصيد بينزل محفظتك'),
        say('وتدفع منه باقتك والثيمات', { sub: 'من غير ما تكتب بيانات كارتك كل مرة' }),
      ),
    ),

    /* ── الشحن ─────────────────────────────────────────────────────── */
    par(
      spot('tap=شحن الرصيد'),
      say('وعشان تشحن، اضغط «شحن الرصيد»'),
      after(0.3, zoom('tap=شحن الرصيد', 1.5)),
      after(1, click('tap=شحن الرصيد')),
    ),
    par(
      wide(),
      spot('[role=dialog] button:has-text("٢٥٠")'),
      say('اختار المبلغ', { sub: 'والضريبة بتتحسب فوقه' }),
      after(0.8, click('[role=dialog] button:has-text("٢٥٠")')),
    ),
    par(
      spot('text*=لا تمرّ بيانات بطاقتك'),
      say('والدفع بيتم على صفحة البوابة', { sub: 'وبيانات كارتك مابتعديش على قُمرة ولا بتتخزّن' }),
    ),
    par(spot('text=الإجمالي المستحقّ'), say('وهتشوف الضريبة والإجمالي قبل ما تدفع')),
    /* الإلغاء واللقطة الجديدة جوّه نفس الخطوة — الجملة اللي بعدها مابتستنّاش الضغطة */
    par(
      spot('[role=dialog] button:has-text("ادفع")'),
      after(0.2, click('[role=dialog] button:has-text("ادفع")', { press: false })),
      seq(
        say('واضغط «ادفع»'),
        offstage('[role=dialog] button:has-text("إلغاء")'),
        snap(),
        par(
          spot('tap=الرصيد'),
          say('ورصيدك ظاهر فوق في كل صفحة', { sub: 'ومخفي، لحد ما تضغط على العين' }),
          after(0.3, zoom('tap=الرصيد', 1.6)),
        ),
      ),
    ),

    par(
      unspot(),
      wide(),
      scene(
        { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'تطبيق التاجر على الموبايل' },
        say('وفي الفيديو الجاي', { sub: 'نشوف متجرك من موبايلك' }),
      ),
    ),
  ],
}

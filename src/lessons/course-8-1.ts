import { after, click, offstage, open, par, say, scene, spot, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

const SUBSCRIBE = 'role=button[name="اشترك الآن"] >> nth=1'
const PAY = '[role=dialog] button:has-text("ادفع")'

/**
 * الكورس ٨٫١ — الخطة والاشتراك وحدودها.
 *
 * صفحة الباقات الحقيقية لـ«بيت الورد». «اشترك الآن» بتفتح مراجعة الدفع
 * بجد (مافيهاش دفع لسه)، و«ادفع» `press: false` — مافيش اشتراك بيتعمل.
 */
export const course81: Lesson = {
  id: 'course-8-1',
  title: 'الخطة والاشتراك وحدودها',
  kicker: 'الوحدة التامنة · الخطة والموبايل ونقطة البيع',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(`${STORE}/settings/plans`),
    say('في الحلقة دي هنتكلم عن باقتك', { sub: 'إيه اللي فيها، وإزاي تغيّرها وتجدّدها' }),
    par(
      spot('text*=على باقة'),
      say('فوق بتلاقي باقتك الحالية', { sub: 'وفاضل كام يوم عليها' }),
      after(0.4, zoom('text*=على باقة', 1.3)),
    ),
    par(say('والقدرات اللي مفتوحة لك فيها', { sub: 'واللي مقفول بيظهر بعلامة تاج، مش بيستخبّى' })),

    par(
      unspot(),
      wide(),
      scene(
        {
          kind: 'points',
          title: 'الباقة بتحدد إيه؟',
          items: [
            { icon: 'grid', text: 'الأدوات المفتوحة لك في اللوحة' },
            { icon: 'users', text: 'عدد المشرفين في متجرك' },
            { icon: 'card', text: 'نقاط البيع للفروع' },
            { icon: 'headset', text: 'ونوع الدعم اللي معاك' },
          ],
        },
        say('الباقة بتحدد كذا حاجة'),
        say('الأدوات المفتوحة لك في اللوحة'),
        say('وعدد المشرفين اللي يقدروا يدخلوا متجرك'),
        say('ونقاط البيع لو عندك فروع'),
        say('ونوع الدعم اللي معاك'),
      ),
    ),

    /* ── المدة والباقات ────────────────────────────────────────────── */
    par(
      spot('text*=سنويا'),
      say('وتقدر تدفع شهري أو ربع سنوي أو سنوي', { sub: 'وكل ما المدة أطول، بتوفّر أكتر' }),
      after(0.4, zoom('text*=سنويا', 1.5)),
      after(1.8, click('text*=سنويا')),
    ),
    par(wide(), spot('text*=Starter Plan'), say('«البداية» للي لسه بادي', { sub: 'منتجات وطلبات من غير حدود' })),
    par(spot('text*=Growth Plan'), say('و«النمو» الأكثر اختيارًا', { sub: 'فيها نقاط البيع ومساعدك الذكي' })),
    par(spot('text*=Business Plan'), say('و«الأعمال» للبراندات الكبيرة', { sub: 'أكتر من سوق، وفريق من غير حدود' })),

    /* ── الاشتراك ──────────────────────────────────────────────────── */
    par(
      spot(SUBSCRIBE),
      say('عشان تشترك أو تجدّد، اضغط «اشترك الآن»'),
      after(1.2, click(SUBSCRIBE), after(0.4, unspot())),
    ),
    par(spot('text=طريقة الدفع'), say('هتشوف ملخص الطلب وطريقة الدفع', { sub: 'من رصيد محفظتك، أو ببطاقتك البنكية' })),
    par(spot('text=لديك رمز خصم؟'), say('ولو معاك كود خصم، تكتبه هنا')),
    par(spot(PAY), say('وتأكد بـ«ادفع»'), after(0.2, click(PAY, { press: false }))),
    offstage('[role=dialog] button:has-text("إلغاء")'),

    par(
      unspot(),
      wide(),
      scene(
        {
          kind: 'points',
          title: 'قبل ما الباقة تخلص',
          items: [
            { icon: 'sparkles', text: 'بيوصلك تنبيه في اللوحة' },
            { icon: 'card', text: 'تجدّد من صفحة الباقات' },
            { icon: 'layers', text: 'وتقدر تغيّر باقتك في أي وقت' },
          ],
        },
        say('وقبل ما باقتك تخلص'),
        say('بيوصلك تنبيه في اللوحة'),
        say('وتجدّد من نفس صفحة الباقات'),
        say('وتقدر تغيّر باقتك في أي وقت', { sub: 'لو متجرك كبر واحتاج أكتر' }),
      ),
    ),
    scene(
      { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'المحفظة' },
      say('وفي الفيديو الجاي', { sub: 'نعرف المحفظة بتشتغل إزاي' }),
    ),
  ],
}

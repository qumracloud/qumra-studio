import { after, open, par, say, scene, scroll, spot, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/**
 * الكورس ٨٫٦ — ختام: قائمة إطلاق المتجر.
 *
 * آخر حلقة: مراجعة سريعة على الحاجات اللي لازم تبقى جاهزة قبل أول
 * عميل، على شاشات «بيت الورد» الحقيقية، وبتقفل الكورس كله.
 */
export const course86: Lesson = {
  id: 'course-8-6',
  title: 'ختام: قائمة إطلاق المتجر',
  kicker: 'الوحدة التامنة · الخطة والموبايل ونقطة البيع',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(STORE),
    say('وصلنا لآخر الكورس', { sub: 'وقبل أول عميل، تعالى نراجع كل حاجة' }),
    scene(
      {
        kind: 'points',
        title: 'قبل ما تفتح متجرك',
        items: [
          { icon: 'store', text: 'اسم المتجر وشعاره' },
          { icon: 'package', text: 'منتجات بصور وأسعار' },
          { icon: 'card', text: 'طرق الدفع' },
          { icon: 'truck', text: 'الشحن' },
          { icon: 'flag', text: 'النطاق والسياسات' },
        ],
      },
      say('خمس حاجات لازم تبقى جاهزة'),
      say('اسم المتجر وشعاره'),
      say('ومنتجات بصور وأسعار واضحة'),
      say('وطرق الدفع'),
      say('والشحن'),
      say('ونطاق متجرك وسياساته'),
    ),

    /* ── المراجعة ──────────────────────────────────────────────────── */
    par(open(`${STORE}/settings/store-info`), say('أولاً، هوية المتجر')),
    par(spot('text=اسم المتجر*'), say('اتأكد من الاسم والشعار', { sub: 'دول أول حاجة العميل بيشوفها، وعلى الفاتورة كمان' })),
    par(unspot(), open(`${STORE}/products`), say('وبعدين منتجاتك', { sub: 'كل منتج بصورة وسعر ومخزون' })),
    par(open(`${STORE}/payments`), say('وطرق الدفع')),
    par(
      spot('text=طرق الدفع عند إتمام الطلب'),
      say('اتأكد إن فيه طريقة دفع واحدة على الأقل شغّالة', { sub: 'زي الدفع عند الاستلام' }),
      after(0.3, zoom('text=طرق الدفع عند إتمام الطلب', 1.3)),
    ),
    par(unspot(), wide(), open(`${STORE}/settings/store-domain`), say('ونطاق متجرك')),
    par(
      spot('text=lsikgylg.qumra.store'),
      say('نطاق قُمرة شغّال من أول يوم', {
        sub: 'ولو عندك نطاقك الخاص، تربطه من هنا',
        voice: 'الدومين بتاع منصة قُمرة شغّال من أول يوم، ولو عندك دومين خاص، تربطه من هنا',
      }),
      after(0.3, zoom('text=lsikgylg.qumra.store', 1.5)),
    ),
    par(
      unspot(),
      wide(),
      open('https://lsikgylg.qumra.store'),
      say('وآخر حاجة، افتح متجرك واشتري منه بنفسك', { sub: 'جرّب رحلة العميل من أولها لآخرها' }),
    ),
    par(scroll(600), say('اطلب منتج، وتابع الطلب لحد ما يوصلك')),

    /* ── الختام ────────────────────────────────────────────────────── */
    scene(
      {
        kind: 'flow',
        title: 'وده كل اللي اتعلمناه',
        steps: [
          { icon: 'user', text: 'الحساب' },
          { icon: 'package', text: 'المنتجات' },
          { icon: 'box', text: 'المخزون' },
          { icon: 'palette', text: 'التصميم' },
          { icon: 'truck', text: 'الشحن' },
          { icon: 'cart', text: 'الطلبات' },
          { icon: 'chart', text: 'النمو' },
        ],
      },
      say('من أول حسابك، لمنتجاتك ومخزونك'),
      say('وتصميم متجرك، والشحن والطلبات', { sub: 'لحد ما متجرك يكبر' }),
    ),
    scene(
      { kind: 'title', eyebrow: 'خلّصنا الكورس', title: 'مبروك — متجرك جاهز لأول عميل' },
      say('مبروك، متجرك جاهز لأول عميل', { sub: 'ولو احتجت أي حاجة، فريق الدعم معاك' }),
    ),
  ],
}

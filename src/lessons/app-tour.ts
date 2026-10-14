import { after, click, open, par, say, spot, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'

/**
 * جولة في تطبيق قمرة للتاجر — أول درس من الموبايل.
 *
 * بيتلقط من التطبيق الحقيقي على محاكي أندرويد (`device: 'android'`)، مش
 * من المتصفح. الضغطات هنا تنقّل بين التابات بس — مافيش حاجة بتتكتب في
 * المتجر.
 */
export const appTour: Lesson = {
  id: 'app-tour',
  title: 'جولة في تطبيق قمرة',
  kicker: 'متجرك كله في جيبك',
  device: 'android',
  actions: [
    open('app'),
    say('ده تطبيق قُمرة للتاجر', { sub: 'متجرك كله في جيبك' }),

    /* ── الرئيسية ──────────────────────────────────────────────────── */
    spot('text=خطوات تجهيز متجرك'),
    par(
      say('في «الرئيسية» خطوات تجهيز متجرك', { sub: 'كل خطوة تخلّصها بتقرّبك من أول طلب' }),
      after(0.4, zoom('text=خطوات تجهيز متجرك', 1.3)),
    ),
    unspot(),
    wide(),

    /* ── التابات ───────────────────────────────────────────────────── */
    spot('label=البيع'),
    par(say('من «البيع» بتتابع طلباتك'), after(0.7, click('label=البيع'), after(0.4, unspot()))),
    spot('label=الكتالوج'),
    par(say('و«الكتالوج» فيه منتجاتك'), after(0.7, click('label=الكتالوج'), after(0.4, unspot()))),
    spot('label=المزيد'),
    par(say('و«المزيد» فيه كل أقسام متجرك'), after(0.7, click('label=المزيد'), after(0.4, unspot()))),
    say('الشحن والمخزن والتسويق والإعدادات', { sub: 'كل اللي في لوحة التحكم، من موبايلك' }),
  ],
}

import { say, scene } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'

/**
 * ريل سوشيال قصير: «السلة المتروكة» — مش جزء من الكورس.
 *
 * أربع مشاهد متصمّمة في `src/reels/cart.tsx`. الهوك رقم صادم (٧ من ١٠
 * بيسيبوا السلة — متوسط عالمي معروف) والسلات بتطير، وبعده وعد سريع.
 * مابنوعدش بمبيعات: بنقول تشوف السلات وتكلّم أصحابها، والباقي على التاجر.
 */
export const cartReel: Lesson = {
  id: 'cart-reel',
  title: 'السلة المتروكة',
  kicker: 'ريل سوشيال',
  device: 'phone',
  bookends: false,
  actions: [
    scene(
      { kind: 'custom', name: 'cart-hook', reveal: 2, sfx: ['stamp', 'pop'] },
      say('سبعة من كل عشرة بيسيبوا السلة ويمشوا!'),
      say('وفي ثواني هتعرف تعمل إيه'),
    ),
    scene(
      { kind: 'custom', name: 'cart-why', reveal: 3, sfx: ['whoosh', 'whoosh', 'whoosh'] },
      say('ليه؟ الشحن غالي'),
      say('خطوات كتير'),
      say('أو اتلهى ومشي'),
    ),
    scene(
      { kind: 'custom', name: 'cart-fix', reveal: 2, sfx: ['pop', 'ding'] },
      say('من لوحة قُمرة تشوف كل سلة متروكة'),
      say('وتبعت لصاحبها رسالة لطيفة تفكّره بطلبه'),
    ),
    scene(
      { kind: 'custom', name: 'cart-outro', reveal: 2, sfx: ['rise', 'chime'] },
      say('السلة المتروكة مش خسارة، دي فرصة'),
      say('تابعنا عشان نصايح أكتر'),
    ),
  ],
}

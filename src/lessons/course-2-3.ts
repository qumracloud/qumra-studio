import { after, click, open, par, say, scene, scroll, seq, spot, type, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/** «فازة التيوليب الأصفر» — الأرقام بتتكتب و«حفظ» `press: false`: السعر الحقيقي (٥٢٠) مايتغيّرش */
const PRODUCT = `${STORE}/products/6ac6b5ba461bd9fba094c5a2`
/** منتج عليه خصم فعلاً (٦٥٠ بدل ٧٥٠) — عشان نشوف شكل الخصم في المتجر */
const ON_SALE = 'https://lsikgylg.qumra.store/products/classic-white-rose-bouquet'

/** الكورس ٢٫٣ — التسعير وسعر المقارنة. */
export const course23: Lesson = {
  id: 'course-2-3',
  title: 'التسعير وسعر المقارنة',
  kicker: 'الوحدة التانية · المنتجات',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(ON_SALE),
    say('شايف السعر المشطوب ده؟', { sub: 'ده سعر المقارنة، وهنعرف نعمله إزاي' }),
    say('العميل بيشوف السعر الجديد، وجنبه القديم مشطوب', { sub: 'فبيحس إنه كسبان' }),
    par(
      open(PRODUCT),
      say('في صفحة المنتج، انزل لـ«السعر والربح»', { sub: 'تلات خانات، كل واحدة ليها دور' }),
      after(1.2, scroll('label=السعر')),
    ),
    par(
      spot('label=السعر'),
      after(0.3, zoom('label=السعر', 1.5)),
      after(0.6, type('label=السعر', '520')),
      seq(say('الأولى السعر'), say('ده اللي العميل هيدفعه فعلاً')),
    ),
    par(
      spot('label=السعر قبل الخصم'),
      after(0.6, type('label=السعر قبل الخصم', '650')),
      seq(say('ولو عليه خصم، اكتب السعر القديم هنا'), say('بيظهر مشطوب جنب السعر الجديد')),
    ),
    par(
      spot('label=التكلفة'),
      after(0.6, type('label=التكلفة', '300')),
      seq(say('والتكلفة، يعني المنتج ده بيكلّفك كام'), say('ودي محدش بيشوفها غيرك', { sub: 'بس بيها منصة قُمرة بتحسبلك ربحك' })),
    ),
    par(
      unspot(),
      wide(),
      scene(
        {
          kind: 'cards',
          title: 'الحسبة ببساطة',
          cards: [
            { icon: 'card', title: 'السعر ٥٢٠', sub: 'اللي العميل بيدفعه' },
            { icon: 'x', title: 'قبل الخصم ٦٥٠', sub: 'بيظهر مشطوب' },
            { icon: 'box', title: 'التكلفة ٣٠٠', sub: 'ليك انت بس' },
            { icon: 'chart', title: 'ربحك ٢٢٠', sub: 'السعر ناقص التكلفة' },
          ],
        },
        say('يعني الحسبة ببساطة'),
        say('العميل بيدفع خمسمية وعشرين'),
        say('وشايف السعر القديم ستمية وخمسين مشطوب'),
        say('وانت المنتج بيكلّفك تلتمية'),
        say('فربحك ميتين وعشرين جنيه'),
      ),
    ),
    say('ولو مافيش خصم، سيب خانة السعر القديم صفر'),
    par(
      spot('tap=حفظ'),
      say('وبعد أي تعديل، اضغط «حفظ»'),
      after(0.6, click('tap=حفظ', { press: false })),
    ),
    par(
      unspot(),
      scene(
        { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'الخيارات والمتغيرات (لون ومقاس)' },
        say('وفي الحلقة الجاية', { sub: 'نضيف ألوان ومقاسات للمنتج' }),
      ),
    ),
  ],
}

import { after, click, open, par, say, scene, spot, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/** «فازة التيوليب الأصفر» — منتج موجود. الصور بتتختار من المكتبة و«حفظ» `press: false`: مافيش ولا تغيير بيتكتب */
const PRODUCT = `${STORE}/products/6ac6b5ba461bd9fba094c5a2`

/** الكورس ٢٫٢ — صور ووسائط المنتج. */
export const course22: Lesson = {
  id: 'course-2-2',
  title: 'صور ووسائط المنتج',
  kicker: 'الوحدة التانية · المنتجات',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(PRODUCT),
    say('الصورة أول حاجة العميل بيشوفها', { sub: 'وغالباً هي اللي بتخليه يدوس على المنتج' }),
    par(
      spot('text=الصورة الرئيسية'),
      say('أول صورة هي الصورة الرئيسية', { sub: 'دي اللي بتظهر في المتجر ونتايج البحث' }),
      after(0.3, zoom('text=الصورة الرئيسية', 1.5)),
    ),
    par(
      wide(),
      spot('tap=تغيير الصور'),
      say('ومن «تغيير الصور»'),
      after(0.2, click('tap=تغيير الصور')),
    ),
    par(unspot(), say('بتفتح مكتبة الوسائط', { sub: 'ترفع صور جديدة، أو تختار من اللي رفعته قبل كده' })),
    par(
      spot('text=اسحب صورك هنا'),
      say('اسحب صورك هنا، أو اختارها من جهازك', { sub: 'لحد خمسة ميجا للصورة' }),
    ),
    par(
      spot('[role=dialog] button:has(img) >> nth=3'),
      say('ولو الصورة مرفوعة قبل كده، اختارها على طول'),
      after(0.8, click('[role=dialog] button:has(img) >> nth=3')),
    ),
    par(
      spot('[role=dialog] button:has-text("اختيار")'),
      say('واضغط «اختيار»'),
      after(0.2, click('[role=dialog] button:has-text("اختيار")')),
    ),
    par(
      spot('text=الصور'),
      say('وأهي اتضافت جنب الصورة الأولى', { sub: 'كل صورة زيادة بتوري تفصيلة جديدة' }),
    ),
    par(
      unspot(),
      scene(
        {
          kind: 'points',
          title: 'صوّر منتجك بالموبايل كده',
          items: [
            { icon: 'sparkles', text: 'نور طبيعي جنب الشباك' },
            { icon: 'box', text: 'خلفية سادة وبسيطة' },
            { icon: 'layers', text: 'أكتر من زاوية' },
            { icon: 'check', text: 'المنتج يملا الصورة' },
          ],
        },
        say('ومش محتاج كاميرا غالية، موبايلك كفاية'),
        say('صوّر في نور طبيعي جنب الشباك'),
        say('على خلفية سادة وبسيطة'),
        say('ومن أكتر من زاوية'),
        say('وخلّي المنتج يملا الصورة'),
      ),
    ),
    par(
      spot('tap=حفظ'),
      say('وبعد ما تخلّص، اضغط «حفظ»'),
      after(0.6, click('tap=حفظ', { press: false })),
    ),
    par(
      unspot(),
      scene(
        { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'التسعير وسعر المقارنة' },
        say('وفي الحلقة الجاية', { sub: 'نظبط السعر والخصم' }),
      ),
    ),
  ],
}

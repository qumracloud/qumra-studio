import { after, click, open, par, say, scene, scroll, spot, unspot, wide, zoom } from '../engine/actions.ts'
import type { Lesson } from '../engine/types.ts'
import { STORE } from './store.ts'

/** «فازة التيوليب الأصفر» — الحالة بتتقلب و«حفظ» `press: false`: المنتج بيفضل منشور */
const PRODUCT = `${STORE}/products/6ac6b5ba461bd9fba094c5a2`

/**
 * الكورس ٢٫٥ — SEO المنتج وحالة النشر.
 *
 * اللوحة على الويب مافيهاش خانات عنوان ووصف البحث (SEO) لسه — الحلقة بتشرح
 * اللي موجود: رابط المنتج، والنشر، وقنوات البيع.
 */
export const course25: Lesson = {
  id: 'course-2-5',
  title: 'SEO المنتج وحالة النشر',
  kicker: 'الوحدة التانية · المنتجات',
  device: 'laptop',
  blur: ['img[src*="/avatars/"]'],
  blurText: ['abdalstar371371', '1094144292'],
  actions: [
    open(PRODUCT),
    par(say('المنتج جاهز، بس مين يشوفه؟ وفين؟', { sub: 'ده اللي هنظبطه دلوقتي' }), after(1.5, scroll('text=النشر'))),
    par(
      spot('text=النشر'),
      say('من «النشر» بتحدد المنتج يظهر للعملاء ولا لأ'),
      after(0.3, zoom('text=النشر', 1.4)),
    ),
    par(
      spot('role=switch >> nth=0'),
      say('ولو قفلته، المنتج بيستخبى من المتجر', { sub: 'من غير ما تمسحه، وترجّعه وقت ما تحب' }),
      after(1.4, click('role=switch >> nth=0')),
    ),
    par(
      wide(),
      spot('text=قنوات البيع'),
      say('وتحتها «قنوات البيع»', { sub: 'بتختار المنتج يتباع فين بالظبط' }),
    ),
    par(
      unspot(),
      after(1, scroll('text=رابط المنتج')),
      scene(
        {
          kind: 'cards',
          title: 'منتجك ممكن يتباع في',
          cards: [
            { icon: 'monitor', title: 'المتجر الإلكتروني', sub: 'موقعك على الإنترنت' },
            { icon: 'card', title: 'نقاط البيع', sub: 'شاشة الكاشير في المحل' },
            { icon: 'phone', title: 'تطبيق قُمرة', sub: 'للعملاء من الموبايل' },
          ],
        },
        say('منتجك ممكن يتباع في تلات أماكن'),
        say('متجرك الإلكتروني'),
        say('ونقاط البيع في محلّك'),
        say('وتطبيق منصة قُمرة للعملاء'),
      ),
    ),
    par(
      spot('text=رابط المنتج'),
      say('وتحت خالص «رابط المنتج»', { sub: 'ده اللي بتبعته للعميل على واتساب' }),
    ),
    par(
      unspot(),
      scene(
        {
          kind: 'compare',
          title: 'رابط بيساعد في البحث',
          right: { label: 'رابط كويس', icon: 'check', items: ['yellow-tulip-vase', 'كلمات بتوصف المنتج', 'سهل يتقري ويتفتكر'] },
          left: { label: 'رابط مش كويس', icon: 'x', items: ['p-83920-x', 'أرقام وحروف عشوائية', 'محدش يفهمه'] },
        },
        say('والرابط ده بيفرق في البحث كمان', { voice: 'والرابط ده بيفرق في البحث وفي الإس إي أو كمان' }),
        say('خليه كلمات بتوصف المنتج، مش أرقام عشوائية', { sub: 'جوجل والعميل الاتنين بيفهموه' }),
      ),
    ),
    par(
      spot('tap=حفظ'),
      say('وفي الآخر اضغط «حفظ»'),
      after(0.6, click('tap=حفظ', { press: false })),
    ),
    par(
      unspot(),
      scene(
        { kind: 'title', eyebrow: 'الفيديو الجاي', title: 'البحث والفلترة والنسخ والإجراءات الجماعية' },
        say('وفي الحلقة الجاية', { sub: 'نتعامل مع منتجات كتير مرة واحدة' }),
      ),
    ),
  ],
}

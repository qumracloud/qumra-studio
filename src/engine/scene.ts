/* ============================================================================
   مشاهد الشرح.

   الفيديو مش لازم يفضل على الشاشة طول الوقت: لما فيه فكرة، بنقطع لمشهد
   متحرّك بهوية قمرة يشرحها، وبعدين نرجع للوحة. المشهد بيغطّي الكادر كله
   زي كرت المقدمة، والكلام (الصوت والكاريوكي) شغّال فوقه عادي.

   عناصر المشهد بتظهر **مع الكلام**: كل جملة جوّه المشهد بتطلّع العنصر
   بتاعها. لو عدد الجمل = عدد العناصر + ١، أول جملة للعنوان والباقي عنصر
   عنصر؛ لو = عدد العناصر، كل جملة عنصر؛ غير كده بتظهر بالتتابع على طول
   المشهد.
   ========================================================================== */

export type IconName =
  | 'store' | 'package' | 'truck' | 'users' | 'megaphone' | 'headset' | 'card' | 'chart' | 'phone'
  | 'monitor' | 'cart' | 'check' | 'x' | 'palette' | 'sparkles' | 'flag' | 'user' | 'shield' | 'grid'
  | 'layers' | 'box' | 'play'

/** مؤثرات صوتية مولّدة (مش ملفات من بره) — `scripts/sfx.ts` */
export type SfxKind = 'tick' | 'pop' | 'whoosh' | 'ding' | 'click' | 'stamp' | 'rise' | 'chime'

export type SceneSpec =
  /**
   * مشهد متصمّم مخصوص (ريلز وإعلانات) — `name` في `src/reels/registry.ts`.
   * `reveal` عدد اللحظات اللي بيتقسم عليها (زي العناصر)، و`sfx` مؤثر
   * عند كل لحظة، و`sfxAt` مؤثرات بتوقيت ثابت من أول المشهد.
   */
  | {
      kind: 'custom'
      name: string
      reveal: number
      sfx?: (SfxKind | null)[]
      sfxAt?: { at: number; kind: SfxKind }[]
    }
  /** كرت قسم: «الوحدة ١» وعنوان كبير */
  | { kind: 'title'; eyebrow?: string; title: string; note?: string }
  /** عنوان وتحته نقط بأيقونات — «هتتعلّم إيه» */
  | { kind: 'points'; title: string; items: { icon: IconName; text: string; sub?: string }[] }
  /** خطوات ورا بعض بأسهم — رحلة، أو ترتيب */
  | { kind: 'flow'; title?: string; steps: { icon: IconName; text: string }[] }
  /** كروت جنب بعض — أجزاء حاجة واحدة */
  | { kind: 'cards'; title?: string; cards: { icon: IconName; title: string; sub?: string }[] }
  /** عمودين قصاد بعض — علينا وعليك، قبل وبعد */
  | {
      kind: 'compare'
      title?: string
      left: { label: string; icon: IconName; items: string[] }
      right: { label: string; icon: IconName; items: string[] }
    }

/** عدد العناصر اللي بتظهر واحد واحد */
export function revealCount(spec: SceneSpec): number {
  switch (spec.kind) {
    case 'custom':
      return spec.reveal
    case 'title':
      return 0
    case 'points':
      return spec.items.length
    case 'flow':
      return spec.steps.length
    case 'cards':
      return spec.cards.length
    case 'compare':
      return 2
  }
}

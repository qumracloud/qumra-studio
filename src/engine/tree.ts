import type { SceneSpec } from './scene.ts'
import type { Action } from './types.ts'

/* ============================================================================
   ترقيم الأفعال.

   اللقط والتركيب لازم يتكلّموا عن **نفس الفعل**: اللقط بيقول «الفعل رقم
   ٧ هدفه هنا ولقطته دي»، والتركيب بيدوّر على رقم ٧. الرقم هو ترتيب الفعل
   في مشي عمقي على الشجرة — نفس المشي في الاتنين، فنفس الرقم.
   ========================================================================== */

export type Node =
  | { kind: 'leaf'; n: number; a: Exclude<Action, { kind: 'par' | 'after' | 'scene' | 'seq' }> }
  | { kind: 'seq'; children: Node[] }
  | { kind: 'par'; children: Node[] }
  | { kind: 'scene'; spec: SceneSpec; children: Node[] }
  | { kind: 'after'; delay: number; child: Node }

export function annotate(actions: Action[]): Node[] {
  let n = 0
  const walk = (a: Action): Node => {
    if (a.kind === 'par') return { kind: 'par', children: a.actions.map(walk) }
    if (a.kind === 'seq') return { kind: 'seq', children: a.actions.map(walk) }
    if (a.kind === 'scene') return { kind: 'scene', spec: a.spec, children: a.actions.map(walk) }
    if (a.kind === 'after') return { kind: 'after', delay: a.delay, child: walk(a.action) }
    return { kind: 'leaf', n: n++, a }
  }
  return actions.map(walk)
}

export function leavesOf(node: Node): Extract<Node, { kind: 'leaf' }>[] {
  if (node.kind === 'leaf') return [node]
  if (node.kind === 'after') return leavesOf(node.child)
  return node.children.flatMap(leavesOf)
}

/** الأفعال اللي بتلمس الصفحة أو بتقيس منها */
export const touchesPage = (a: Action) =>
  a.kind === 'open' ||
  a.kind === 'click' ||
  a.kind === 'type' ||
  a.kind === 'scroll' ||
  a.kind === 'snap' ||
  a.kind === 'point' ||
  (a.kind === 'zoom' && !!a.target) ||
  (a.kind === 'spot' && !!a.target)

/**
 * بصمة اللقط.
 *
 * بتتغيّر بس لو حاجة بتأثّر على اللقطات اتغيّرت — هدف أو نص أو مسار أو
 * الجهاز. تعديل كابشن أو توقيت `after` مابيطلبش لقط جديد.
 */
export function signature(actions: Action[], device: string) {
  const parts = annotate(actions)
    .flatMap(leavesOf)
    .filter((l) => touchesPage(l.a))
    .map((l) => JSON.stringify([l.n, l.a]))
  return `${device}|${parts.join('|')}`
}

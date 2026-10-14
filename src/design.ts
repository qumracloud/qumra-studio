import type { BookendStyle } from './layers/bookends.tsx'
import type { CaptionStyle } from './layers/captions.tsx'

/**
 * شكل الفيديوهات كلها — المقدمة والخاتمة، والكلام على الشاشة.
 *
 * كل المقترحات متعروضة جنب بعض في `/?view=designs`. اللي يتختار بيتكتب
 * هنا وبيتطبّق على كل الدروس.
 */
export const DESIGN: { bookend: BookendStyle; caption: CaptionStyle } = {
  bookend: 'preview',
  caption: 'karaoke',
}

import type { ComponentType } from 'react'
import { CART_REEL } from './cart.tsx'
import { PIXEL_REEL } from './pixel.tsx'

/** مشاهد الريلز المتصمّمة — `scene({ kind: 'custom', name })` بيدوّر هنا */
export interface ReelProps {
  /** ١٪ من أصغر ضلع */
  u: number
  w: number
  h: number
  /** ثواني من أول المشهد */
  local: number
  /** ظهور كل لحظة من ٠ لـ١ — مع الكلام */
  reveal: number[]
  /** ثواني من لحظة كل عنصر (سالب = لسه) */
  since: number[]
}

export const REELS: Record<string, ComponentType<ReelProps>> = { ...PIXEL_REEL, ...CART_REEL }

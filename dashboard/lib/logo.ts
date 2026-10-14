import 'server-only'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DASH_ROOT } from './config'

/** لوجو قُمرة كـSVG مضمّن — بياخد لون النص (currentColor) */
export const LOGO = readFileSync(resolve(DASH_ROOT, 'public/brand/logo.svg'), 'utf8')

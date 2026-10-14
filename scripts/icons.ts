#!/usr/bin/env node
/**
 * فهرس أيقونات قُمرة — `src/icons/index.ts` بيتولّد من `src/icons/set/`.
 *
 *   node scripts/icons.ts
 *
 * أيقونة جديدة = ملف في `set/` (شبكة ٣٢×٣٢، نفس قواعد الطقم — شوف
 * `src/icons/create.tsx`)، وبعدين الأمر ده. الاسم `ui-headset` بيتصدّر
 * `UiHeadset`.
 */
import { readdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../src/icons')
const names = readdirSync(`${DIR}/set`)
  .filter((f) => f.endsWith('.ts'))
  .map((f) => f.slice(0, -3))
  .sort()
const pascal = (n: string) => n.replace(/(^|-)([a-z0-9])/g, (_, __, ch: string) => ch.toUpperCase())

writeFileSync(
  `${DIR}/index.ts`,
  [
    '/* متولّد — `node scripts/icons.ts`. ماتعدّلش بالإيد. */',
    "export { icon, ACCENT, type IconNode, type IconProps, type QumraIcon } from './create.tsx'",
    '',
    ...names.map((n) => `export { default as ${pascal(n)} } from './set/${n}.ts'`),
    '',
    `export const ICON_NAMES = ${JSON.stringify(names, null, 2).replace(/"/g, "'")} as const`,
    '',
    'export type IconName = (typeof ICON_NAMES)[number]',
    '',
  ].join('\n'),
)
console.log(`✓ ${names.length} أيقونة`)

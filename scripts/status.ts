#!/usr/bin/env node
/**
 * حالة الدروس — لوحة التحكم بتقراها، وانت كمان من الطرفية.
 *
 *   node scripts/status.ts            ← جدول
 *   node scripts/status.ts --json     ← JSON
 */
import { allStatus } from './lib/status.ts'

const all = allStatus()
if (process.argv.includes('--json')) {
  process.stdout.write(JSON.stringify(all))
} else {
  const mark = { ok: '✓', stale: '↻', none: '·' } as const
  console.log('الدرس'.padEnd(22), 'لقط صوت فحص تصدير')
  for (const s of all)
    console.log(
      `${(s.episode ? `${s.episode} ` : '') + s.id}`.padEnd(22),
      ` ${mark[s.capture]}    ${mark[s.voice]}    ${mark[s.check]}${s.flagged ? `(${s.flagged})` : '   '}  ${mark[s.render]}`,
    )
}

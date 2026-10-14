#!/usr/bin/env node
/**
 * تسجيل الدخول — مرة واحدة.
 *
 * بيفتح متصفح ظاهر على app.qumra.cloud، وانت بتدخل بإيدك (رقم، كلمة
 * مرور، كود، Google — أي طريقة). أول ما توصل للوحة التحكم الجلسة
 * بتتحفظ في `.auth/state.json` واللقط بيستخدمها من غير ما يسألك تاني.
 *
 * الملف ده فيه كوكيز حسابك — متجاهَل في git، وماتبعتوش لحد.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { AUTH_FILE, BASE, launch } from './browser.ts'

const browser = await launch({ headless: false, args: [] })
const context = await browser.newContext({ viewport: null, locale: 'ar-EG' })
const page = await context.newPage()
await page.goto(BASE)

console.log('سجّل دخولك في نافذة المتصفح، واختار المتجر اللي عايز تصوّر منه…')

const host = new URL(BASE).host
const deadline = Date.now() + 10 * 60_000
while (Date.now() < deadline) {
  await page.waitForTimeout(1000).catch(() => {})
  if (page.isClosed()) break
  const url = new URL(page.url())
  /* وصلنا للوحة نفسها ومش في أي صفحة دخول */
  if (url.host === host && !/login|auth/.test(url.pathname)) {
    await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {})
    await page.waitForTimeout(1500)
    mkdirSync(dirname(AUTH_FILE), { recursive: true })
    writeFileSync(AUTH_FILE, JSON.stringify(await context.storageState(), null, 2))
    console.log(`✓ الجلسة اتحفظت (${url.pathname}). تقدر تقفل المتصفح.`)
    await browser.close()
    process.exit(0)
  }
}
console.error('✗ ماوصلناش للوحة التحكم.')
await browser.close()
process.exit(1)

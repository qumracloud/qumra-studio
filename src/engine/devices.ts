/**
 * الأجهزة.
 *
 * الجهاز بيحدّد **مقاس الصفحة** اللي app.qumra.cloud بيتفتح عليها وقت
 * اللقط، وهو نفسه مقاس الكادر — يعني الفيديو هو الشاشة: مفيش هوامش،
 * ومستحيل تختار موبايل ويطلع فيديو عريض.
 *
 * · `shot` — كثافة اللقطة. أعلى من كثافة التصدير عن قصد: الكاميرا
 *   بتقرّب لحد ٢٫٢×، واللقطة لازم تفضل حادّة وهي متقرّبة.
 * · `out`  — كثافة التصدير الافتراضية. محسوبة عشان الفيديو يطلع
 *   ١٠٨٠ بالظبط (١٩٢٠×١٠٨٠ أو ١٠٨٠×١٩٢٠).
 */
export interface Device {
  w: number
  h: number
  shot: number
  out: number
  label: string
}

export const DEVICES = {
  desktop: { w: 1920, h: 1080, shot: 1.5, out: 1, label: 'ديسكتوب' },
  laptop: { w: 1440, h: 810, shot: 2, out: 4 / 3, label: 'لابتوب' },
  tablet: { w: 810, h: 1080, shot: 2, out: 4 / 3, label: 'تابلت' },
  phone: { w: 405, h: 720, shot: 3, out: 8 / 3, label: 'موبايل' },
  /* تطبيق التاجر على محاكي أندرويد — ٣٦٠×٨٠٠ أشهر مقاس موبايل، والشاشة
     ١٠٨٠×٢٤٠٠ بكثافة ٣، فاللقطة هي الفيديو بالظبط من غير تكبير. اللقط
     هنا بـ`adb` مش بمتصفح (`scripts/capture-android.ts`) */
  android: { w: 360, h: 800, shot: 3, out: 3, label: 'تطبيق أندرويد' },
} satisfies Record<string, Device>

export type DeviceKey = keyof typeof DEVICES

import type { Metadata } from 'next'
import { Alexandria } from 'next/font/google'
import './globals.css'

const alexandria = Alexandria({ subsets: ['arabic', 'latin'], weight: ['400', '500', '700', '800', '900'], variable: '--font-alexandria' })

export const metadata: Metadata = {
  title: 'استوديو قُمرة',
  description: 'لوحة تحكم استوديو فيديوهات قُمرة',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={alexandria.variable}>
      <body>{children}</body>
    </html>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { UiChart, UiChat, UiFilm, UiGear, UiLogout } from './icons'

const LINKS = [
  { href: '/', label: 'الرئيسية', Icon: UiChart },
  { href: '/videos', label: 'الفيديوهات', Icon: UiFilm },
  { href: '/agent', label: 'الوكيل', Icon: UiChat },
  { href: '/settings', label: 'الإعدادات', Icon: UiGear },
]

export function Nav() {
  const path = usePathname()
  return (
    <nav style={{ display: 'contents' }} aria-label="التنقّل">
      {LINKS.map(({ href, label, Icon }) => {
        const on = href === '/' ? path === '/' : path.startsWith(href)
        return (
          <Link key={href} href={href} className="nav-link" aria-current={on ? 'page' : undefined}>
            <Icon size={22} label="" color={on ? 'var(--mint)' : 'currentColor'} />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

export function LogoutButton() {
  return (
    <button
      className="btn small"
      style={{ background: 'transparent', borderColor: 'rgb(255 255 255 / 0.15)', color: 'var(--hero-body)', marginInlineStart: 'auto' }}
      title="خروج"
      onClick={async () => {
        await fetch('/api/auth/logout', { method: 'POST' })
        location.href = '/login'
      }}
    >
      <UiLogout size={16} label="" />
    </button>
  )
}

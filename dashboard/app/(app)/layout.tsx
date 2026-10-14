import { redirect } from 'next/navigation'
import { LogoutButton, Nav } from '@/components/Nav'
import { currentUser } from '@/lib/auth'
import { LOGO } from '@/lib/logo'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser()
  if (!user) redirect('/login')
  return (
    <div className="shell">
      <aside className="side">
        <div className="side-logo" dangerouslySetInnerHTML={{ __html: LOGO }} />
        <div className="side-sub">استوديو الفيديوهات</div>
        <Nav />
        <div className="side-foot">
          <div>
            <div style={{ fontWeight: 800 }}>{user.name}</div>
            <div style={{ color: 'var(--mint)', fontSize: 12 }}>{user.role === 'admin' ? 'مدير' : 'محرّر'}</div>
          </div>
          <LogoutButton />
        </div>
      </aside>
      <main className="main">
        <div className="main-inner">{children}</div>
      </main>
    </div>
  )
}

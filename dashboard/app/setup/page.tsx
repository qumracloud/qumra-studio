import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/AuthForm'
import { hasUsers } from '@/lib/auth'
import { LOGO } from '@/lib/logo'

export default async function Setup() {
  if (hasUsers()) redirect('/login')
  return <AuthForm mode="setup" logo={LOGO} />
}

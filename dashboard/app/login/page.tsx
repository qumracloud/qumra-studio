import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/AuthForm'
import { currentUser, hasUsers } from '@/lib/auth'
import { LOGO } from '@/lib/logo'

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (!hasUsers()) redirect('/setup')
  if (await currentUser()) redirect('/')
  return <AuthForm mode="login" logo={LOGO} next={(await searchParams).next} />
}

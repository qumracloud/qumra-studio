import { SettingsPanel } from '@/components/SettingsPanel'
import { currentUser, listUsers, publicUser } from '@/lib/auth'
import { getSettings, keysStatus, MODELS } from '@/lib/config'

export default async function Settings() {
  const me = (await currentUser())!
  const { model, budgetUsd } = getSettings()
  return (
    <>
      <h1 className="page-title">الإعدادات</h1>
      <SettingsPanel
        me={publicUser(me)}
        keys={keysStatus()}
        settings={{ model, budgetUsd }}
        models={MODELS}
        users={me.role === 'admin' ? listUsers().map(publicUser) : []}
      />
    </>
  )
}

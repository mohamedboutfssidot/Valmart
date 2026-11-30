import { NavLink } from 'react-router-dom'
import Settings from './Settings'
import Wallet from './Wallet'
import Plan from './Plan'
import { SwitchAccountCard } from '../../components/SwitchAccount'
import { useDemo } from '../../store'
import { ReplayCard, useOpenReplays } from '../../features/Replays'

/** A host's own past lives: every live you stop is saved here for 48 hours. */
function MyLives() {
  const user = useDemo((s) => s.user)
  const list = useOpenReplays('me')
  if (!user?.isHost) return null
  return (
    <section className="flex flex-col gap-3" data-testid="my-lives">
      <h2 className="font-display text-xl font-bold">My past lives</h2>
      {list.length ? <div className="grid gap-5 sm:grid-cols-2">{list.map((r) => <ReplayCard key={r.id} r={r} to={`/app/replay/${r.id}`} me={user.name} />)}</div> : <p className="text-fg-muted">Stop a live and it is saved here and in Studio, Replays.</p>}
    </section>
  )
}

export type ProfileTab = 'profile' | 'wallet' | 'plan'

const TABS: { id: ProfileTab; to: string; label: string }[] = [
  { id: 'profile', to: '/app/settings', label: 'Profile' },
  { id: 'wallet', to: '/app/wallet', label: 'Wallet' },
  { id: 'plan', to: '/app/plan', label: 'Plan' },
]

/** Profile page with Wallet and Plan as tabs, so the viewer configures everything in one place. */
export default function Profile({ tab }: { tab: ProfileTab }) {
  return (
    <div className="flex flex-col gap-6">
      <nav className="flex gap-2" aria-label="Profile sections" data-testid="profile-tabs">
        {TABS.map((t) => (
          <NavLink key={t.id} to={t.to} className={() => `vm-tab ${tab === t.id ? 'vm-tab-on' : ''}`} aria-current={tab === t.id ? 'page' : undefined}>{t.label}</NavLink>
        ))}
      </nav>
      {tab === 'profile' && <><SwitchAccountCard /><MyLives /><Settings /></>}
      {tab === 'wallet' && <Wallet />}
      {tab === 'plan' && <Plan />}
    </div>
  )
}

// "Circle": groups, requests, my trips, guide, host toolkit. Events and Following are their own tabs.
import { useEffect, useState } from 'react'
import { useDemo } from '../store'
import { useGroup } from '../groupStore'
import { isUnread } from '../trips/requestHelpers'
import { Icon } from './icons'
import { CategoriesTab } from './Categories'
import { BackCtx } from './Screens'
import { EventsList, Page } from './Screens'
import { MobileTickets } from './Tickets'
import { ExtraPage, Sub } from './Settings'
import { HostProfileView } from '../features/Viewer'
import { useExtra } from '../extra'
import { CITIES, HOSTS, STREAMS, cityOf, hostOf } from '../data/mock'
import { Avatar } from '../components/ui'
import { Seg } from './kit'
import { ReplayOverlay, ReplayRow } from './Replays'

type Name = Parameters<typeof Icon>[0]['name']
function Tile({ k, label, detail, icon, badge, onOpen }: { k: string; label: string; detail: string; icon: Name; badge?: number; onOpen: (k: string) => void }) {
  return (
    <button type="button" onClick={() => onOpen(k)} data-testid={`hub-${k}`} className="flex min-w-0 items-center gap-3 rounded-2xl bg-ink-700 p-3.5 text-left transition-transform active:scale-[.97]">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink-900 text-sky"><Icon name={icon} size={20} /></span>
      <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{label}</span><span className="block truncate text-xs text-fg-muted">{detail}</span></span>
      {!!badge && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sun px-1 text-[11px] font-bold text-ink-950" role="img" aria-label={`${badge} new`}>{badge}</span>}
    </button>
  )
}

export function Events() {
  return <Page title="Events" sub="Walks with seats"><MobileTickets /><EventsList /></Page>
}

export function Hub({ onWatch, onPick, onStudio, onCategory }: { onWatch: (id: string) => void; onPick?: () => void; onStudio?: () => void; onCategory?: () => void }) {
  const user = useDemo((s) => s.user)
  const requests = useDemo((s) => s.requests)
  const group = useGroup((s) => s.group)
  const [open, setOpen] = useState<string | null>(null)
  useEffect(() => { const h = (e: Event) => setOpen((e as CustomEvent<string>).detail); window.addEventListener('vm-hub-open', h); return () => window.removeEventListener('vm-hub-open', h) }, [])
  const mine = requests.filter((r) => user && r.byId === user.id && r.status !== 'done' && r.status !== 'cancelled')
  const unread = mine.filter((r) => isUnread(user, r)).length
  const blocks: { title: string; items: [string, string, string, Name, number?][] }[] = [
    { title: 'Discover', items: [['categories', 'Categories', 'Every kind of experience, live now', 'target']] },
    { title: 'Together', items: [
      ['group', 'Group', group ? `Code ${group.code} · ${group.members.length} people${group.liveId ? ' · live chosen' : ''}` : 'Create a group or join with a code', 'users'],
      ['following', 'Following', 'Hosts, cities, coming up', 'heart'],
    ] },
    { title: 'Plan', items: [
      ['requests', 'Requests', mine.length ? `${mine.length} active${unread ? `, ${unread} with new messages` : ''}` : 'Ask for a task, set an amount', 'route', unread],
      ['events', 'Events and tickets', 'Seats for special walks', 'calendar'],
    ] },
    { title: 'Learn', items: [['guide', 'How it works', 'Every function, explained', 'help']] },
  ]
  return (
    <>
      <Page title="More" sub="Categories, group, requests, events">
        {user?.isHost && (
          <button type="button" onClick={onStudio} data-testid="hub-studio" className="flex items-center gap-3 rounded-2xl border border-sun/60 bg-gradient-to-r from-sun/15 to-transparent p-4 text-left active:scale-[.98]">
            <span className="min-w-0 flex-1"><span className="block font-display font-bold">Your host tools are in Studio</span><span className="block text-xs text-fg-muted">Go live, requests, schedule, team, insights and more.</span></span>
            <span className="shrink-0 rounded-full bg-sun px-3.5 py-1.5 text-xs font-bold text-ink-950">Open Studio</span>
          </button>
        )}
        {blocks.map((g) => (
          <section key={g.title} className="flex flex-col gap-2.5"><h2 className="text-xs font-semibold uppercase tracking-wider text-fg-muted">{g.title}</h2>
            <div className="grid gap-2.5">{g.items.map(([k, l, d, i, n]) => <Tile key={k} k={k} label={l} detail={d} icon={i} badge={n} onOpen={setOpen} />)}</div></section>
        ))}
      </Page>
      {open === 'events' && <Sub title="Events" onBack={() => setOpen(null)}><div className="flex flex-col gap-5 px-5 pb-8"><MobileTickets /><EventsList /></div></Sub>}
      {open === 'categories' && <div className="slide-in absolute inset-0 z-20 bg-ink-900"><BackCtx.Provider value={() => setOpen(null)}><CategoriesTab onPick={() => onCategory?.()} /></BackCtx.Provider></div>}
      {open && open !== 'events' && open !== 'categories' && <ExtraPage k={open} onBack={() => setOpen(null)} onWatch={onWatch} onPick={onPick} />}
    </>
  )
}

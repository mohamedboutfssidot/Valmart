// Phone: Following. A summary on top, "live now" rail, then three tabs so nothing scrolls forever.
import { useState } from 'react'
import { useDemo } from '../store'
import { useExtra } from '../extra'
import { CITIES, HOSTS, STREAMS, cityOf, hostOf } from '../data/mock'
import { Avatar } from '../components/ui'
import { Seg } from './kit'
import { ReplayOverlay, ReplayRow } from './Replays'

const TABS = ['Hosts', 'Cities', 'Coming up'] as const
type Tab = (typeof TABS)[number]

export function PhoneFollowing({ onHost, onWatch }: { onHost: (id: string) => void; onWatch?: (id: string) => void }) {
  const user = useDemo((s) => s.user)
  const { followHosts, followCities, toggleHost, toggleCity, schedule, toggleRemind } = useExtra()
  const [tab, setTab] = useState<Tab>('Hosts')
  const [rp, setRp] = useState<string | null>(null)
  const me = user?.name ?? 'You'
  const followed = HOSTS.filter((h) => followHosts.includes(h.id))
  const others = HOSTS.filter((h) => !followHosts.includes(h.id))
  const liveNow = followed.filter((h) => STREAMS.some((s) => s.hostId === h.id))
  const upcoming = schedule.filter((x) => followHosts.some((id) => hostOf(id)?.name === x.hostName) || followCities.includes(x.cityId) || x.remind.includes(me))
  const day = (d: string) => new Date(d + 'T00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

  const hostRow = (h: (typeof HOSTS)[number]) => {
    const on = followHosts.includes(h.id)
    const live = STREAMS.find((s) => s.hostId === h.id)
    return (
      <li key={h.id} className="flex items-center gap-3 rounded-2xl border border-line bg-ink-900 p-3">
        <button type="button" onClick={() => onHost(h.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-70">
          <span className="relative shrink-0"><Avatar name={h.name} size={46} />{live && <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-red-600 px-1.5 text-[9px] font-bold text-white">LIVE</span>}</span>
          <span className="min-w-0"><span className="block truncate font-semibold">{h.name}</span><span className="block truncate text-xs text-fg-muted">{cityOf(h.cityId).name} · {h.rating.toFixed(1)} ★ · {h.languages.slice(0, 2).join(', ')}</span></span>
        </button>
        <button type="button" aria-pressed={on} onClick={() => toggleHost(h.id)} data-testid={`m-follow-${h.id}`} className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold active:scale-95 ${on ? 'border border-line text-fg-muted' : 'bg-sky text-ink-950'}`}>{on ? 'Following' : 'Follow'}</button>
      </li>
    )
  }

  return (
    <div className="flex flex-col gap-5 px-5 pb-10" data-testid="m-following">
      <div className="grid grid-cols-3 gap-2 text-center">
        {([[followed.length, 'Hosts'], [followCities.length, 'Cities'], [liveNow.length, 'Live now']] as const).map(([n, l]) => (
          <div key={l} className="rounded-2xl border border-line bg-ink-900 py-3"><div className="font-display text-2xl font-bold tabular-nums">{n}</div><div className="text-[11px] text-fg-muted">{l}</div></div>
        ))}
      </div>

      {liveNow.length > 0 && (
        <section className="flex flex-col gap-2.5" data-testid="m-follow-live">
          <h2 className="font-display text-base font-bold">Live now</h2>
          <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
            {liveNow.map((h) => {
              const s = STREAMS.find((x) => x.hostId === h.id)!
              return (
                <button key={h.id} type="button" onClick={() => (onWatch ? onWatch(s.id) : onHost(h.id))} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5 active:scale-95">
                  <span className="rounded-full bg-gradient-to-tr from-sun to-sky p-[3px]"><span className="block rounded-full bg-ink-900 p-[2px]"><Avatar name={h.name} size={54} /></span></span>
                  <span className="w-full truncate text-center text-[11px] font-medium">{h.name.split(' ')[0]}</span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      <Seg options={TABS} value={tab} onChange={setTab} label="Following sections" />

      {tab === 'Hosts' && (
        <div className="flex flex-col gap-5">
          {followed.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line p-5 text-center" data-testid="m-follow-empty"><p className="font-display font-bold">Nobody yet</p><p className="mt-1 text-sm text-fg-muted">Follow a host to see when they go live and to find their replays here.</p></div>
          ) : <ul className="flex flex-col gap-2">{followed.map(hostRow)}</ul>}
          {others.length > 0 && <section className="flex flex-col gap-2.5"><h2 className="font-display text-base font-bold">Suggested</h2><ul className="flex flex-col gap-2">{others.map(hostRow)}</ul></section>}
          <section className="flex flex-col gap-2.5"><h2 className="font-display text-base font-bold">Replays <span className="text-sm font-medium text-fg-muted">{followed.length ? 'from your hosts' : 'last 48 hours'}</span></h2><ReplayRow onOpen={setRp} hostIds={followed.length ? followed.map((h) => h.id) : undefined} /></section>
        </div>
      )}

      {tab === 'Cities' && (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">Follow a city to see its scheduled lives in Coming up.</p>
          <div className="grid grid-cols-2 gap-2">
            {CITIES.map((c) => { const on = followCities.includes(c.id); return <button key={c.id} type="button" aria-pressed={on} onClick={() => toggleCity(c.id)} className={`rounded-2xl border px-3.5 py-3 text-left text-sm font-semibold active:scale-95 ${on ? 'border-sky bg-sky/15 text-sky' : 'border-line bg-ink-900'}`}><span className="block truncate">{c.name}</span><span className="block text-[11px] font-normal text-fg-muted">{on ? 'Following' : 'Tap to follow'}</span></button> })}
          </div>
        </section>
      )}

      {tab === 'Coming up' && (
        upcoming.length ? (
          <ul className="flex flex-col gap-2">
            {upcoming.map((x) => {
              const on = x.remind.includes(me)
              return (
                <li key={x.id} className="flex items-center gap-3 rounded-2xl border border-line bg-ink-900 p-3.5">
                  <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-ink-700 text-center leading-tight"><span className="text-[10px] font-semibold text-fg-muted">{day(x.date).split(',')[0]}</span><span className="font-display text-base font-bold">{new Date(x.date + 'T00:00').getDate()}</span></span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{x.title}</span><span className="block truncate text-xs text-fg-muted">{x.hostName} · {cityOf(x.cityId).name} · {x.time}</span></span>
                  <button type="button" aria-pressed={on} onClick={() => toggleRemind(x.id, me)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold active:scale-95 ${on ? 'bg-sky text-ink-950' : 'border border-line text-fg-muted'}`}>{on ? 'Reminder on' : 'Remind me'}</button>
                </li>
              )
            })}
          </ul>
        ) : <p className="rounded-2xl border border-dashed border-line p-5 text-center text-sm text-fg-muted">Nothing scheduled. Follow hosts or cities to see their next lives.</p>
      )}
      {rp && <ReplayOverlay id={rp} onClose={() => setRp(null)} />}
    </div>
  )
}

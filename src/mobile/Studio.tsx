import { useEffect, useMemo, useRef, useState } from 'react'
import { Broadcast, MagicWand, CalendarBlank, CalendarCheck, ChartLineUp, ClockCounterClockwise, House, IdentificationCard, PlayCircle, Rocket, ShieldCheck, Suitcase, Tray, UsersThree, Wallet, Wrench, type Icon } from '@phosphor-icons/react'
import { CITIES, cityOf, formatCount } from '../data/mock'
import { giftUsd } from '../data/demo'
import { useDemo } from '../store'
import { Icon as PIcon } from './icons'
import { Sheet } from './Sheet'
import { HostLive, Page } from './Screens'
import { Seg, useAnimatedNumber } from './kit'
import { ToolManager } from '../live/manage'
import { ReplayManager } from '../features/Replays'
import { ReplayOverlay } from './Replays'
import { useReplays, isOpen } from '../replays'
import { Sub } from './Settings'
import { MobileEditing } from './Editing'
import { RequestsView } from '../trips/Requests'
import { useTripLive } from '../trips/tripLive'
import { countdown, startsAt } from '../trips/schedule'
import { hostCanSee, isUnread } from '../trips/requestHelpers'
import { InsightsView, PrepView, ProfileEditor, SafetyView, ScheduleView, TeamView } from '../features/Host'
import { HostProfileView } from '../features/Viewer'

const DAY = 86_400_000
const money = (v: number) => `${v < 0 ? '−' : ''}$${Math.abs(v).toFixed(2)}`
const when = (t: number) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

const BOOSTS = [
  { name: 'Session Boost', length: '2 hours', price: 4, effect: 'Highlighted spot in Discover while you are live.' },
  { name: 'Daily Boost', length: '24 hours', price: 12, effect: 'Top visibility for a full day. Good for planned walks.' },
  { name: 'Event Boost', length: 'Event window', price: 25, effect: 'Maximum promotion for a paid event.' },
]

function Bars({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(1, ...values)
  return (
    <div className="flex h-[92px] items-end gap-2" role="img" aria-label="Earnings, last 7 days">
      {values.map((v, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <div className="flex h-[68px] w-full items-end"><div className="grow-y w-full rounded-t-md" style={{ height: Math.max(4, (v / max) * 68), background: i === values.length - 1 ? 'var(--sun)' : 'var(--sky)', animationDelay: `${i * 60}ms`, opacity: v ? 1 : 0.25 }} /></div>
          <span className="text-[10px] text-fg-muted">{labels[i]}</span>
        </div>
      ))}
    </div>
  )
}


/** Earnings as a soft area chart: one line, the last day marked. */
function Area({ values, labels }: { values: number[]; labels: string[] }) {
  const W = 300, H = 96, pad = 6
  const max = Math.max(1, ...values)
  const pts = values.map((v, i) => [pad + (i * (W - pad * 2)) / Math.max(1, values.length - 1), H - pad - (v / max) * (H - pad * 2 - 6)] as const)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${pts[pts.length - 1]![0]},${H} L${pts[0]![0]},${H} Z`
  const last = pts[pts.length - 1]!
  return (
    <div role="img" aria-label="Earnings over the selected range">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[96px] w-full overflow-visible" preserveAspectRatio="none">
        <defs><linearGradient id="vm-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--sun)" stopOpacity=".38" /><stop offset="1" stopColor="var(--sun)" stopOpacity="0" /></linearGradient></defs>
        <path d={area} fill="url(#vm-area)" /><path d={line} fill="none" stroke="var(--sun)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <circle cx={last[0]} cy={last[1]} r="4" fill="var(--sun)" stroke="var(--ink-900, #111)" strokeWidth="2" />
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-fg-muted"><span>{labels[0]}</span><span>{labels[labels.length - 1]}</span></div>
    </div>
  )
}

export type Sec = 'overview' | 'golive' | 'requests' | 'sessions' | 'tools' | 'events' | 'replays' | 'schedule' | 'editing' | 'prep' | 'boosts' | 'earnings' | 'team' | 'insights' | 'profile' | 'safety'
// The Studio pager: every host tool of the web Studio, one icon each. Swipe the page or tap an icon.
const SECS: [Sec, string, Icon][] = [
  ['overview', 'Overview', House], ['golive', 'Go live', Broadcast], ['requests', 'Requests', Tray], ['sessions', 'Sessions', ClockCounterClockwise],
  ['tools', 'Tools', Wrench], ['events', 'Events', CalendarBlank], ['replays', 'Replays', PlayCircle], ['schedule', 'Schedule', CalendarCheck],
  ['editing', 'Editing', MagicWand], ['prep', 'Prep', Suitcase], ['boosts', 'Boosts', Rocket], ['earnings', 'Earnings', Wallet], ['team', 'Team', UsersThree],
  ['insights', 'Insights', ChartLineUp], ['profile', 'Profile', IdentificationCard], ['safety', 'Safety', ShieldCheck],
]
/** Other screens can ask the Studio to open on a section (for example a trip reminder opens Requests). */
export const studioNav = { next: '' as '' | Sec }
export const openStudioSection = (s: Sec) => { studioNav.next = s; window.dispatchEvent(new CustomEvent('vm-studio-open', { detail: s })) }

function SessionList({ all }: { all: boolean }) {
  const sessions = useDemo((s) => s.sessions)
  const [open, setOpen] = useState<string | null>(null)
  if (!sessions.length) return <p className="rounded-2xl border border-dashed border-line p-6 text-center text-fg-muted">Your first session will show up here.</p>
  return (
    <div className="stagger flex flex-col gap-2.5">
      {(all ? sessions : sessions.slice(0, 5)).map((s) => {
        const isOpen = open === s.id
        return (
          <button key={s.id} type="button" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen} className="rounded-2xl border border-line bg-ink-900 p-3.5 text-left transition-colors active:bg-ink-800">
            <span className="flex items-center justify-between gap-3">
              <span className="min-w-0"><span className="block truncate text-[15px] font-semibold">{s.title}{s.live && <span className="ml-2 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">Live now</span>}</span><span className="text-xs text-fg-muted">{when(s.at)} · {cityOf(s.cityId).name}</span></span>
              <span className="font-display font-bold tabular-nums text-[color:var(--ok)]">{money(giftUsd(s.coins))}</span>
            </span>
            <span className="grid overflow-hidden transition-all duration-300" style={{ gridTemplateRows: isOpen ? '1fr' : '0fr', marginTop: isOpen ? 12 : 0 }}>
              <span className="min-h-0 overflow-hidden"><span className="grid grid-cols-3 gap-2 text-center">
                {[['Length', clock(s.seconds)], ['Peak', formatCount(s.peak)], ['Gifts', String(s.gifts)]].map(([k, v]) => <span key={k} className="rounded-xl bg-ink-800 py-2"><span className="block text-[11px] text-fg-muted">{k}</span><span className="font-display font-bold tabular-nums">{v}</span></span>)}
              </span></span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function StudioTab() {
  const { user, ledger, sessions, hostEvents, requests } = useDemo()
  const openTrip = useTripLive((s) => s.open)
  const [sec, setSec] = useState<Sec>(() => { const n = studioNav.next || 'overview'; studioNav.next = ''; return n })
  const [live, setLive] = useState(false)
  const [viewRp, setViewRp] = useState<string | null>(null)
  const [sheet, setSheet] = useState<null | 'event'>(null)
  const [host, setHost] = useState<string | null>(null)
  const myReplays = useReplays((s) => s.list.filter((r) => r.hostId === 'me' && isOpen(r)).length)
  const [range, setRange] = useState<'7 days' | '30 days'>('7 days')
  const balance = ledger.reduce((n, l) => n + l.usd, 0)
  const shown = useAnimatedNumber(balance, 1000)
  const bar = useRef<HTMLDivElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const toRequests = requests.filter((r) => user && (r.acceptedBy === user.name) && (r.status === 'accepted' || r.status === 'live'))
  const unread = requests.filter((r) => isUnread(user, r) && (r.acceptedBy === user?.name || hostCanSee(user, r))).length

  useEffect(() => { const h = (e: Event) => setSec((e as CustomEvent<Sec>).detail); window.addEventListener('vm-studio-open', h); return () => window.removeEventListener('vm-studio-open', h) }, [])
  useEffect(() => { bar.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) }, [sec])

  const { values, labels, total } = useMemo(() => {
    const now = Date.now(); const n = range === '7 days' ? 7 : 30
    const vals = Array.from({ length: n }, () => 0)
    ledger.forEach((l) => { if (l.usd <= 0) return; const idx = n - 1 - Math.floor((now - l.at) / DAY); if (idx >= 0 && idx < n) vals[idx] += l.usd })
    const grouped = n === 7 ? vals : Array.from({ length: 6 }, (_, g) => vals.slice(g * 5, g * 5 + 5).reduce((a, b) => a + b, 0))
    const lbl = grouped.map((_, i) => { const d = new Date(now - (grouped.length - 1 - i) * (n === 7 ? 1 : 5) * DAY); return n === 7 ? d.toLocaleDateString('en-US', { weekday: 'narrow' }) : when(d.getTime()) })
    return { values: grouped, labels: lbl, total: vals.reduce((a, b) => a + b, 0) }
  }, [ledger, range])

  const pending = requests.filter((r) => r.status === 'open' && hostCanSee(user, r)).length
  const peak = sessions.reduce((n, s) => Math.max(n, s.peak), 0)
  const avg = sessions.length ? Math.round(sessions.reduce((n, s) => n + s.gifts, 0) / sessions.length) : 0
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const idx = SECS.findIndex(([k]) => k === sec)
  const go = (d: number) => { const n = SECS[idx + d]; if (n) setSec(n[0]) }
  const card = 'rounded-2xl border border-line bg-ink-900 p-4'
  const cta = (label: string, detail: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className="flex items-center justify-between rounded-2xl border border-line bg-ink-900 p-4 text-left transition-transform active:scale-[.98]">
      <span><span className="block font-display font-bold">{label}</span><span className="text-xs text-fg-muted">{detail}</span></span><span className="rotate-180 text-fg-muted"><PIcon name="back" size={18} /></span>
    </button>
  )

  const tabs = (
    <div ref={bar} role="tablist" aria-label="Studio sections" data-testid="studio-bar" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line px-3 pb-1.5">
      {SECS.map(([k, label, Ico]) => {
        const on = sec === k
        return (
          <button key={k} type="button" role="tab" aria-selected={on} aria-label={label} data-testid={`studio-${k}`} onClick={() => setSec(k)} className={`relative flex w-[62px] shrink-0 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10.5px] font-semibold transition-colors ${on ? 'bg-sun text-ink-950' : 'text-fg-muted active:bg-ink-800'}`}>
            <Ico size={22} weight={on ? 'fill' : 'regular'} />{label}
            {k === 'requests' && unread > 0 && <span className="absolute right-2 top-0.5 h-2.5 w-2.5 rounded-full bg-sun ring-2 ring-ink-900" role="img" aria-label="New messages" />}
          </button>
        )
      })}
    </div>
  )

  return (
    <>
      <Page title={sec === 'overview' ? `${hello}, ${user?.name.split(' ')[0] ?? ''}` : SECS[idx]![1]} sub={`Studio · ${cityOf(user?.hostCity ?? 'paris').name}`} bar={tabs}>
        <div className="flex flex-col gap-5" data-testid={`studio-sec-${sec}`}
          onTouchStart={(e) => { const t = e.touches[0]; touch.current = t ? { x: t.clientX, y: t.clientY } : null }}
          onTouchEnd={(e) => { const t = e.changedTouches[0]; const s0 = touch.current; touch.current = null; if (!t || !s0) return; const dx = t.clientX - s0.x; if (Math.abs(dx) > 70 && Math.abs(t.clientY - s0.y) < 45) go(dx < 0 ? 1 : -1) }}>
          {sec === 'overview' && (
            <>
              <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-ink-800 via-ink-900 to-ink-900 p-5" data-testid="ov-hero">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><p className="text-sm text-fg-muted">Your balance</p><p className="font-display text-[42px] font-bold leading-none tabular-nums">{money(shown)}</p></div>
                  <span className="shrink-0 rounded-full bg-[color:var(--ok)]/15 px-3 py-1 text-xs font-bold text-[color:var(--ok)]">+{money(total)}</span>
                </div>
                <div className="mt-4" key={range}><Area values={values} labels={labels} /></div>
                <div className="mt-3"><Seg options={['7 days', '30 days'] as const} value={range} onChange={setRange} label="Range" /></div>
              </section>

              <nav aria-label="Quick actions" className="grid grid-cols-4 gap-2" data-testid="ov-actions">
                {([
                  ['Go live', Broadcast, () => setLive(true), 0, true],
                  ['Requests', Tray, () => setSec('requests'), pending, false],
                  ['Schedule', CalendarCheck, () => setSec('schedule'), 0, false],
                  ['Insights', ChartLineUp, () => setSec('insights'), 0, false],
                ] as const).map(([l, Ico, fn, n, hot]) => (
                  <button key={l} type="button" onClick={fn} className="relative flex flex-col items-center gap-1.5 rounded-2xl py-1 active:scale-95">
                    <span className={`grid h-14 w-14 place-items-center rounded-2xl ${hot ? 'bg-sun text-ink-950' : 'border border-line bg-ink-800'}`}><Ico size={26} weight={hot ? 'fill' : 'regular'} /></span>
                    <span className="text-[11px] font-semibold">{l}</span>
                    {n > 0 && <span className="absolute right-1.5 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{n}</span>}
                  </button>
                ))}
              </nav>

              {toRequests[0] && (
                <button type="button" onClick={() => setSec('requests')} data-testid="ov-upnext" className="flex items-center gap-3 rounded-3xl border border-sun/60 bg-gradient-to-r from-sun/20 to-transparent p-4 text-left active:scale-[.98]">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sun text-ink-950"><Suitcase size={24} weight="fill" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-xs text-fg-muted">Up next · {countdown(startsAt(toRequests[0]) - Date.now())}</span><span className="block truncate font-display font-bold">{toRequests[0].title}</span><span className="block truncate text-xs text-fg-muted">for {toRequests[0].byName}</span></span>
                </button>
              )}

              <section className="flex flex-col gap-2.5">
                <h2 className="font-display text-base font-bold">At a glance</h2>
                <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-5" data-testid="ov-kpis">
                  {([
                    [Broadcast, 'Sessions', String(sessions.length), 'all time'],
                    [UsersThree, 'Best audience', peak ? formatCount(peak) : '–', 'people at once'],
                    [Wallet, 'Gifts per session', String(avg), 'on average'],
                    [Tray, 'Open requests', String(pending), pending ? 'waiting for you' : 'all answered'],
                    [PlayCircle, 'Replays', String(myReplays), 'available'],
                  ] as const).map(([Ico, k, v, d]) => (
                    <div key={k} className="w-[132px] shrink-0 snap-start rounded-2xl border border-line bg-ink-900 p-3.5"><Ico size={20} className="text-sky" /><p className="mt-2 font-display text-2xl font-bold leading-none tabular-nums">{v}</p><p className="mt-1.5 truncate text-xs font-semibold">{k}</p><p className="truncate text-[11px] text-fg-muted">{d}</p></div>
                  ))}
                </div>
              </section>

              <section className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between"><h2 className="font-display text-base font-bold">Recent sessions</h2><button type="button" onClick={() => setSec('sessions')} className="text-sm font-semibold text-sky">See all</button></div>
                <SessionList all={false} />
              </section>
            </>
          )}
          {sec === 'golive' && (
            <>
              <button type="button" onClick={() => setLive(true)} data-testid="studio-start-live" className="group flex items-center justify-between rounded-3xl bg-sun p-5 text-left text-ink-950 transition-transform active:scale-[.98]">
                <span><span className="block font-display text-2xl font-bold">Start a live</span><span className="text-sm opacity-80">Pick an experience and a title. Your camera starts.</span></span>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-950 text-sun"><span className="live-dot h-3 w-3 rounded-full bg-sun" /></span>
              </button>
              <section className={card}>
                <h2 className="font-display text-lg font-bold">A live for a request</h2>
                <p className="mt-1 text-sm text-fg-muted">It is private: only the traveler, or the traveler's group, can see it. It does not appear in Live now.</p>
                {toRequests.length === 0 ? <p className="mt-3 text-sm text-fg-muted">No accepted trip yet. Answer a request first.</p> : (
                  <ul className="mt-3 flex flex-col gap-2">{toRequests.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 rounded-xl bg-ink-800 p-3"><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.title}</span><span className="block truncate text-xs text-fg-muted">for {r.byName} · {countdown(startsAt(r) - Date.now())}</span></span>
                      <button type="button" onClick={() => openTrip(r.id)} className="shrink-0 rounded-full bg-sun px-3.5 py-2 text-xs font-bold text-ink-950">{r.status === 'live' ? 'Back to live' : 'Open now'}</button></li>
                  ))}</ul>
                )}
                <button type="button" onClick={() => setSec('requests')} className="mt-3 text-sm font-semibold text-sky">See all requests</button>
              </section>
              <h2 className="font-display text-lg font-bold">Recent sessions</h2>
              <SessionList all={false} />
            </>
          )}
          {sec === 'requests' && <RequestsView side="host" phone />}
          {sec === 'sessions' && <SessionList all />}
          {sec === 'tools' && <div className={card}><ToolManager category={user?.interests?.[0] ?? 'Discovery'} /></div>}
          {sec === 'events' && (
            <>
              <button type="button" onClick={() => setSheet('event')} className="rounded-full bg-sun py-3.5 font-display font-bold text-ink-950 active:scale-[.98]">New event</button>
              {hostEvents.length === 0 && <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-fg-muted">No events yet. Create one to sell seats.</p>}
              {hostEvents.map((e) => (
                <div key={e.id} className="pop-in rounded-2xl border border-line bg-ink-900 p-3.5">
                  <p className="text-[15px] font-semibold">{e.title}</p><p className="text-xs text-fg-muted">{cityOf(e.cityId).name} · {e.date} · ${e.price}</p>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ink-700"><div className="h-full rounded-full bg-sky transition-[width] duration-700" style={{ width: `${Math.min(100, (e.sold / e.seats) * 100)}%` }} /></div>
                  <p className="mt-1 text-xs text-fg-muted">{e.sold} of {e.seats} seats sold</p>
                </div>
              ))}
            </>
          )}
          {sec === 'replays' && <><p className="text-sm text-fg-muted">{myReplays} open for 48 hours. Edit, add, delete or pin.</p><ReplayManager onView={setViewRp} /></>}
          {sec === 'schedule' && <ScheduleView />}
          {sec === 'editing' && <MobileEditing />}
          {sec === 'prep' && <PrepView />}
          {sec === 'boosts' && <BoostList />}
          {sec === 'earnings' && (
            <>
              <section className="rounded-3xl border border-line bg-gradient-to-b from-ink-800 to-ink-900 p-5"><p className="text-sm text-fg-muted">Balance</p><p className="font-display text-[40px] font-bold leading-none tabular-nums">{money(shown)}</p><div className="mt-4"><Seg options={['7 days', '30 days'] as const} value={range} onChange={setRange} label="Range" /></div><div className="mt-4" key={range}><Bars values={values} labels={labels} /></div></section>
              <ul className="flex flex-col gap-2">{ledger.slice(0, 40).map((l) => <li key={l.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-ink-900 px-4 py-3"><span className="min-w-0"><span className="block truncate text-sm font-semibold">{l.label}</span><span className="text-xs text-fg-muted">{when(l.at)}</span></span><span className={`font-display font-bold tabular-nums ${l.usd < 0 ? 'text-fg-muted' : 'text-[color:var(--ok)]'}`}>{money(l.usd)}</span></li>)}</ul>
            </>
          )}
          {sec === 'team' && <TeamView />}
          {sec === 'insights' && <InsightsView />}
          {sec === 'profile' && <><ProfileEditor /><HostProfileView hostId="me" /></>}
          {sec === 'safety' && <SafetyView />}
          <div className="flex items-center justify-between pt-1 text-xs text-fg-muted" aria-hidden="true">
            <span>{SECS[idx - 1]?.[1] ? `‹ ${SECS[idx - 1]![1]}` : ''}</span><span>{SECS[idx + 1]?.[1] ? `${SECS[idx + 1]![1]} ›` : ''}</span>
          </div>
        </div>
      </Page>
      {sheet === 'event' && <EventForm onClose={() => setSheet(null)} />}
      {live && user && <HostLive onClose={() => setLive(false)} defaultCity={user.hostCity ?? 'paris'} />}
      {viewRp && <ReplayOverlay id={viewRp} onClose={() => setViewRp(null)} />}
      {host && <Sub title="Host" onBack={() => setHost(null)}><HostProfileView hostId={host} /></Sub>}
    </>
  )
}

const field = 'w-full rounded-2xl border border-line bg-ink-900 px-4 py-3 text-[16px] placeholder:text-fg-muted focus:border-sky focus:outline-none'

function EventForm({ onClose }: { onClose: () => void }) {
  const { user, addHostEvent } = useDemo()
  const [title, setTitle] = useState(''); const [cityId, setCityId] = useState(user?.hostCity ?? 'paris'); const [date, setDate] = useState('')
  const [price, setPrice] = useState(12); const [seats, setSeats] = useState(50); const [done, setDone] = useState(false)
  const ok = title.trim() && date
  return (
    <Sheet title="New event" onClose={onClose}>
      {done ? (
        <div className="flex flex-col items-center gap-3 px-6 pb-8 pt-4 text-center">
          <span className="pop-in flex h-16 w-16 items-center justify-center rounded-full text-ink-950" style={{ background: 'var(--ok)' }}><PIcon name="check" size={34} /></span>
          <h3 className="font-display text-2xl font-bold">Event created</h3><p className="text-fg-muted">It now shows in your Studio. Sample data.</p>
          <button type="button" onClick={onClose} className="mt-2 w-full rounded-full bg-sky py-3.5 font-display font-bold text-ink-950">Done</button>
        </div>
      ) : (
        <form className="flex flex-col gap-3 px-5 pb-6 pt-1" onSubmit={(e) => { e.preventDefault(); if (!ok) return; addHostEvent({ title: title.trim(), cityId, date, price, seats }); setDone(true) }}>
          <input className={field} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="Title, like Festival night in the old town" aria-label="Title" />
          <select className={field} value={cityId} onChange={(e) => setCityId(e.target.value)} aria-label="City">{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs text-fg-muted">Price ($)<input type="number" min={1} max={200} className={field} value={price} onChange={(e) => setPrice(Math.max(1, Number(e.target.value)))} /></label>
            <label className="flex flex-col gap-1 text-xs text-fg-muted">Seats<input type="number" min={5} max={500} className={field} value={seats} onChange={(e) => setSeats(Math.max(5, Number(e.target.value)))} /></label>
          </div>
          <p className="text-xs text-fg-muted">You keep your ticket income. Sample numbers, no payments.</p>
          <button type="submit" disabled={!ok} className="rounded-full bg-sun py-3.5 font-display font-bold text-ink-950 transition-opacity disabled:opacity-40">Create event</button>
        </form>
      )}
    </Sheet>
  )
}

function BoostList() {
  const buyBoost = useDemo((s) => s.buyBoost)
  const [bought, setBought] = useState<string | null>(null)
  return (
    <div className="stagger flex flex-col gap-3">
      {BOOSTS.map((b) => (
        <div key={b.name} className="rounded-2xl border border-line bg-ink-800 p-4">
          <div className="flex items-baseline justify-between"><p className="font-display font-bold">{b.name}</p><p className="font-display font-bold tabular-nums">${b.price}</p></div>
          <p className="text-sm text-sun-soft">{b.length}</p><p className="mt-0.5 text-sm text-fg-muted">{b.effect}</p>
          <button type="button" onClick={() => { buyBoost(b.name, b.price); setBought(b.name) }} className="mt-3 w-full rounded-full border border-sky py-2.5 text-sm font-semibold text-sky-soft transition-transform active:scale-[.97]">{bought === b.name ? 'Added' : `Buy for $${b.price}`}</button>
        </div>
      ))}
      <p className="text-center text-xs text-fg-muted">Pay only when you want it. No subscription. Sample prices.</p>
    </div>
  )
}

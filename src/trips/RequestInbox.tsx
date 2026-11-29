// An inbox for trip requests that stays readable with hundreds of them:
// tabs with counts, search, city and sort, rows grouped by day, one open at a time, "show more".
import { useMemo, useState, type ReactNode } from 'react'
import { CaretDown, MagnifyingGlass, UsersThree } from '@phosphor-icons/react'
import { cityOf } from '../data/mock'
import { useDemo, type TripRequest } from '../store'
import { isUnread } from './requestHelpers'
import { countdown, startsAt, useNow } from './schedule'
import { $usd as usd } from './format'

export interface InboxTab { id: string; label: string; items: TripRequest[]; hint?: string; empty: string; sort?: Sort }
type Sort = 'soon' | 'new' | 'price'
const PAGE = 15

const dayKey = (r: TripRequest) => r.date || ''
const dayLabel = (d: string, now: number) => {
  const t = new Date(`${d}T12:00:00`)
  if (Number.isNaN(+t)) return d
  const a = new Date(now); a.setHours(12, 0, 0, 0)
  const diff = Math.round((+t - +a) / 86400e3)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return t.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}
const TONE: Record<TripRequest['status'], string> = { open: 'bg-sky/20 text-sky', countered: 'bg-sun text-ink-950', accepted: 'bg-sun text-ink-950', live: 'bg-red-600 text-white', done: 'bg-ink-700 text-fg-muted', cancelled: 'bg-ink-700 text-fg-muted' }
const LABEL: Record<TripRequest['status'], string> = { open: 'Open', countered: 'New offer', accepted: 'Accepted', live: 'Live now', done: 'Done', cancelled: 'Cancelled' }

function Row({ r, open, onToggle, me, now }: { r: TripRequest; open: boolean; onToggle: () => void; me: ReturnType<typeof useDemo.getState>['user']; now: number }) {
  const c = cityOf(r.cityId)
  const unread = isUnread(me, r)
  const soon = (r.status === 'accepted' || r.status === 'live') && startsAt(r) > 0
  return (
    <button type="button" aria-expanded={open} onClick={onToggle} data-testid="request-row" className={`flex w-full min-w-0 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${open ? 'border-sky bg-ink-800' : 'border-line bg-ink-800 hover:border-sky/60'}`}>
      <span className="w-14 shrink-0 text-center leading-tight"><span className="block font-display text-base font-bold tabular-nums">{r.time || '—'}</span><span className="block text-[11px] text-fg-muted">{r.date ? new Date(`${r.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}</span></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2"><span className="truncate font-semibold">{r.title}</span>{unread && <span className="h-2 w-2 shrink-0 rounded-full bg-sun" role="img" aria-label="New message" data-testid="row-unread" />}</span>
        <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-fg-muted"><span className="truncate">{c.name} · from {r.byName}</span>{r.party && <span className="inline-flex items-center gap-0.5"><UsersThree size={12} />{r.party.size}</span>}{soon && <span className="font-semibold text-sun-soft">{countdown(startsAt(r) - now)}</span>}</span>
      </span>
      <span className="hidden shrink-0 font-display font-bold tabular-nums sm:block">{r.unlimited && !r.budgetUsd ? 'No limit' : usd(r.budgetUsd)}</span>
      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[r.status]}`}>{LABEL[r.status]}</span>
      <CaretDown size={16} className={`shrink-0 text-fg-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  )
}

export function RequestInbox({ tabs, card, empty }: { tabs: InboxTab[]; card: (r: TripRequest) => ReactNode; empty?: ReactNode }) {
  const me = useDemo((s) => s.user)
  const now = useNow(30000)
  const first = tabs.find((t) => t.items.some((r) => isUnread(me, r)))?.id ?? tabs.find((t) => t.items.length)?.id ?? tabs[0]!.id
  const [tab, setTab] = useState(first)
  const [q, setQ] = useState('')
  const [city, setCity] = useState('all')
  const [sort, setSort] = useState<Sort | ''>('')
  const [group, setGroup] = useState(false)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [shown, setShown] = useState(PAGE)
  const cur = tabs.find((t) => t.id === tab) ?? tabs[0]!
  const mode: Sort = sort || cur.sort || 'soon'
  const cities = useMemo(() => Array.from(new Set(cur.items.map((r) => r.cityId))).sort(), [cur])
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    const f = cur.items.filter((r) => (city === 'all' || r.cityId === city) && (!group || !!r.party) && (!unreadOnly || isUnread(me, r)) && (!s || `${r.title} ${r.byName} ${r.details} ${cityOf(r.cityId).name}`.toLowerCase().includes(s)))
    return f.sort((a, b) => mode === 'soon' ? startsAt(a) - startsAt(b) : mode === 'price' ? b.budgetUsd - a.budgetUsd : b.at - a.at)
  }, [cur, q, city, group, unreadOnly, mode, me])
  const unreadIn = (t: InboxTab) => t.items.filter((r) => isUnread(me, r)).length
  // the trip to think about next: the earliest accepted or live trip that has not long passed
  const next = useMemo(() => tabs.flatMap((t) => t.items).filter((r) => (r.status === 'accepted' || r.status === 'live') && startsAt(r) > now - 3600e3).sort((a, b) => startsAt(a) - startsAt(b))[0], [tabs, now])
  const page = list.slice(0, shown)
  const rows: ReactNode[] = []
  let lastDay = ''
  page.forEach((r) => {
    if (mode === 'soon' && dayKey(r) !== lastDay) { lastDay = dayKey(r); rows.push(<li key={`d-${lastDay}-${r.id}`} className="mt-3 text-xs font-semibold text-fg-muted first:mt-0">{dayLabel(lastDay, now)}</li>) }
    const open = openId === r.id
    rows.push(<li key={r.id} className="flex flex-col gap-2"><Row r={r} open={open} me={me} now={now} onToggle={() => setOpenId(open ? null : r.id)} />{open && <ul className="flex flex-col">{card(r)}</ul>}</li>)
  })
  const reset = () => { setShown(PAGE); setOpenId(null) }
  const sel = 'rounded-full border border-line bg-ink-900 px-3 py-2 text-sm focus:border-sky focus:outline-none'
  const chip = (on: boolean) => `rounded-full border px-3 py-2 text-sm font-semibold ${on ? 'border-sky bg-sky/15 text-sky' : 'border-line hover:border-sky'}`
  return (
    <div className="flex flex-col gap-4" data-testid="request-inbox">
      {next && (
        <button type="button" onClick={() => { const t = tabs.find((x) => x.items.some((r) => r.id === next.id)); if (t) { setTab(t.id); setQ(''); setCity('all'); setGroup(false); setUnreadOnly(false); setShown(PAGE); setOpenId(next.id) } }} className="flex items-center gap-3 rounded-2xl border border-sun/60 bg-gradient-to-r from-sun/15 to-transparent px-4 py-3 text-left" data-testid="up-next">
          <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-sun-soft">Up next · {countdown(startsAt(next) - now)}</span><span className="block truncate font-semibold">{next.title}</span></span>
          <span className="shrink-0 rounded-full bg-sun px-3.5 py-1.5 text-xs font-bold text-ink-950">Open</span>
        </button>
      )}
      <div role="tablist" aria-label="Trip requests" className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const on = t.id === cur.id; const n = unreadIn(t)
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} data-testid={`tab-${t.id}`} onClick={() => { setTab(t.id); setQ(''); setCity('all'); setGroup(false); setUnreadOnly(false); setSort(''); reset() }} className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${on ? 'border-sun bg-sun text-ink-950' : 'border-line hover:border-sky'}`}>
              {t.label}<span className={`rounded-full px-1.5 text-xs tabular-nums ${on ? 'bg-ink-950/15' : 'bg-ink-700 text-fg-muted'}`}>{t.items.length}</span>
              {n > 0 && <span className="h-2 w-2 rounded-full bg-sun ring-2 ring-ink-900" role="img" aria-label={`${n} with new messages`} />}
            </button>
          )
        })}
      </div>
      {cur.hint && <p className="text-sm text-fg-muted">{cur.hint}</p>}
      {cur.items.length > 4 && (
        <div className="flex flex-wrap items-center gap-2" role="search">
          <label className="relative min-w-[12rem] flex-1"><MagnifyingGlass size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-muted" aria-hidden="true" /><input type="search" aria-label="Search requests" data-testid="inbox-search" value={q} onChange={(e) => { setQ(e.target.value); reset() }} placeholder="Search title, traveler or city" className="w-full rounded-full border border-line bg-ink-900 py-2 pl-9 pr-4 text-sm placeholder:text-fg-muted focus:border-sky focus:outline-none" /></label>
          {cities.length > 1 && <select aria-label="City" value={city} onChange={(e) => { setCity(e.target.value); reset() }} className={sel}><option value="all">All cities</option>{cities.map((c) => <option key={c} value={c}>{cityOf(c).name}</option>)}</select>}
          <select aria-label="Sort" value={mode} onChange={(e) => { setSort(e.target.value as Sort); reset() }} className={sel}><option value="soon">Soonest first</option><option value="new">Newest first</option><option value="price">Highest price</option></select>
          <button type="button" aria-pressed={group} onClick={() => { setGroup((v) => !v); reset() }} className={chip(group)}>Groups</button>
          <button type="button" aria-pressed={unreadOnly} onClick={() => { setUnreadOnly((v) => !v); reset() }} className={chip(unreadOnly)}>New messages</button>
        </div>
      )}
      {list.length ? (
        <>
          <ul className="flex flex-col gap-2" data-testid="request-rows">{rows}</ul>
          <p className="text-center text-xs text-fg-muted" role="status">Showing {page.length} of {list.length}{list.length !== cur.items.length ? ` (filtered from ${cur.items.length})` : ''}</p>
          {list.length > shown && <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mx-auto rounded-full border border-line px-5 py-2 text-sm font-semibold hover:border-sky" data-testid="inbox-more">Show {Math.min(PAGE, list.length - shown)} more</button>}
        </>
      ) : <p className="rounded-card border border-dashed border-line p-4 text-sm text-fg-muted">{cur.items.length ? 'No request matches. Clear the search or the filters.' : cur.empty}</p>}
      {empty}
    </div>
  )
}

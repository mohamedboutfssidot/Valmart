// Requests: a viewer asks for a task (what, how much) on the marketplace or to followed hosts, and a host does it live.
// Money is demo money: the budget is held from the viewer's demo coins and paid out (minus the platform share) when the host marks the task done.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CITIES, HOSTS } from '../data/mock'
import { COINS_PER_USD, HOST_SHARE, type User } from '../data/demo'
import { useDemo, type TripRequest } from '../store'
import { useExtra } from '../extra'
import { useGroup } from '../groupStore'
import { planOf } from '../data/plans'
import { TASK_IDEAS, hostCanSee, placeOf } from './requestHelpers'
import { countdown, phaseOf, startsAt, useNow } from './schedule'
import { STREAMS, hostOf } from '../data/mock'
import { RequestResponses, RequestThread } from './RequestThread'
import { RequestInbox } from './RequestInbox'
import { useTripLive } from './tripLive'
import { $day as day, $usd as usd } from './format'

const field = 'w-full rounded-xl border border-line bg-ink-900 px-4 py-2.5 text-[15px] placeholder:text-fg-muted focus:border-sky focus:outline-none'
const primary = 'inline-flex items-center justify-center rounded-full bg-sun px-6 py-3 font-display text-base font-bold text-ink-950 hover:bg-sun-soft disabled:opacity-60'
const ghost = 'inline-flex items-center justify-center rounded-full border border-line px-4 py-2 text-sm font-semibold hover:border-sky'

/** A host can respond to an open request sent to them, or an "anyone" request of their own city. */
export const canAccept = (u: User | null, r: TripRequest) => hostCanSee(u, r)

const STATUS: Record<TripRequest['status'], string> = { open: 'Waiting for a host', countered: 'New offer from the host', accepted: 'Accepted', live: 'Live now', done: 'Done', cancelled: 'Cancelled' }
const STEPS: TripRequest['status'][] = ['open', 'accepted', 'live', 'done']
function Timeline({ r }: { r: TripRequest }) {
  if (r.status === 'cancelled') return null
  const at = r.status === 'countered' ? 0 : STEPS.indexOf(r.status)
  return (
    <ol className="flex items-center gap-1.5 text-xs" aria-label="Progress">
      {['Posted', r.status === 'countered' ? 'Offer' : 'Accepted', 'Live', 'Done'].map((l, i) => (
        <li key={l} className="flex items-center gap-1.5"><span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${i <= at ? 'bg-sky text-ink-950' : 'border border-line text-fg-muted'}`}>{i + 1}</span><span className={i <= at ? 'font-semibold' : 'text-fg-muted'}>{l}</span>{i < 3 && <span className="h-px w-3 bg-line" />}</li>
      ))}
    </ol>
  )
}

/** How close the trip is. Turns amber within the hour so nobody misses the start. */
function StartChip({ r }: { r: TripRequest }) {
  const now = useNow(20000)
  const ph = phaseOf(r, now)
  const txt = r.status === 'live' ? 'Live now' : ph === 'now' ? 'Starting now' : countdown(startsAt(r) - now)
  const hot = r.status === 'live' || ph === 'hour' || ph === 'now'
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${hot ? 'bg-sun text-ink-950' : 'bg-ink-700 text-fg'}`} data-testid="start-chip" data-phase={r.status === 'live' ? 'live' : ph}>{txt}</span>
}

export function RequestForm({ onPosted, preset }: { onPosted?: () => void; preset?: { cityId?: string; hostName?: string } }) {
  const { post, coins, topUp } = useDemoPost()
  const user = useDemo((s) => s.user)
  const plan = useDemo((s) => s.plan)
  const openCount = useDemo((s) => s.requests.filter((r) => r.byId === s.user?.id && r.status === 'open').length)
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [place, setPlace] = useState(() => CITIES.find((c) => c.id === preset?.cityId)?.name ?? '')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [budget, setBudget] = useState(5)
  const [forGroup, setForGroup] = useState(false)
  const [unlimited, setUnlimited] = useState(false)
  const [market, setMarket] = useState(!preset?.hostName)
  const [targets, setTargets] = useState<string[]>(preset?.hostName ? [preset.hostName] : [])
  const [err, setErr] = useState('')
  const group = useGroup((s) => s.group)
  const followHosts = useExtra((s) => s.followHosts)
  const hosts = HOSTS.filter((h) => followHosts.includes(h.id) || h.name === preset?.hostName)
  const cost = Math.round(budget * COINS_PER_USD)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return setErr('Name your task.')
    if (!details.trim()) return setErr('Describe what you want the host to do.')
    if (!market && !targets.length) return setErr('Pick a host, or post to the marketplace.')
    if (!unlimited && !(budget >= 5)) return setErr('The amount starts at $5.')
    if (openCount >= planOf(plan).requests) return setErr(`${planOf(plan).name} plan: ${planOf(plan).requests} open request${planOf(plan).requests > 1 ? 's' : ''} at a time. Cancel one or upgrade.`)
    if (!post({
      cityId: '', place: place.trim().slice(0, 60), title: title.trim().slice(0, 80), details: details.trim().slice(0, 400), date, time: date ? time : '',
      party: forGroup && group ? { code: group.code, size: group.members.length } : undefined,
      hostName: !market && targets.length === 1 ? targets[0]! : '',
      targets: market ? [] : targets, anyone: market,
      budgetUsd: unlimited ? 0 : budget, unlimited,
    })) return setErr('NOT_ENOUGH')
    setErr(''); setTitle(''); setDetails(''); setPlace(''); setTargets([]); setMarket(true); onPosted?.()
  }
  const chip = (on: boolean) => `rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${on ? 'border-sun bg-sun text-ink-950' : 'border-line hover:border-sky'}`
  const way = (on: boolean) => `flex flex-col rounded-xl border px-4 py-3 text-left transition-colors ${on ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`

  return (
    <form onSubmit={submit} className="vm-rf flex flex-col gap-4 rounded-card border border-line bg-ink-800 p-5 sm:p-6" aria-label="Request a task" data-testid="request-form">
      <div><h2 className="font-display text-xl font-bold">Ask for a task</h2><p className="mt-1 text-sm text-fg-muted">A job, a city, a night out, a way of life, a challenge. A host does it live for you.</p></div>
      <TaskIdeas />
      <label className="flex flex-col gap-1.5 text-sm font-medium">Task
        <input aria-label="Task title" className={field} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="Spend a morning as a fishmonger" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Description
        <textarea aria-label="Description" rows={3} className={field} value={details} maxLength={400} onChange={(e) => setDetails(e.target.value)} placeholder="What should the host do, and what do you want to see?" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium">Amount (USD)
          <input aria-label="Amount" type="number" min={5} step={5} disabled={unlimited} className={field} value={unlimited ? '' : budget} placeholder={unlimited ? 'Hosts propose' : ''} onChange={(e) => setBudget(Number(e.target.value))} />
          <span className="flex items-center gap-2 text-xs font-normal text-fg-muted">
            <input type="checkbox" aria-label="Let hosts propose a price" data-testid="no-limit" checked={unlimited} onChange={(e) => setUnlimited(e.target.checked)} />
            Let hosts propose a price
          </span>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">Where (optional)
          <input aria-label="Where" className={field} value={place} maxLength={60} onChange={(e) => setPlace(e.target.value)} placeholder="Shanghai, China" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">Date (optional)
          <input aria-label="Date" type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">Time (optional)
          <input aria-label="Time" type="time" className={field} value={time} disabled={!date} onChange={(e) => setTime(e.target.value)} />
        </label>
      </div>
      <fieldset className="flex flex-col gap-2" data-testid="send-to">
        <legend className="mb-1.5 text-sm font-medium">Who gets it?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" aria-pressed={market} data-testid="send-market" onClick={() => setMarket(true)} className={way(market)}><b className="text-sm">Marketplace</b><span className="text-xs text-fg-muted">Every host can see it and answer.</span></button>
          <button type="button" aria-pressed={!market} data-testid="send-followed" onClick={() => setMarket(false)} className={way(!market)}><b className="text-sm">A host I follow</b><span className="text-xs text-fg-muted">Only the hosts you pick see it.</span></button>
        </div>
        {!market && (hosts.length
          ? <div className="flex flex-wrap gap-2">{hosts.map((h) => <button key={h.id} type="button" aria-pressed={targets.includes(h.name)} data-testid="send-host" onClick={() => setTargets(targets.includes(h.name) ? targets.filter((x) => x !== h.name) : [...targets, h.name])} className={chip(targets.includes(h.name))}>{h.name}</button>)}</div>
          : <p className="text-xs text-fg-muted">You do not follow a host yet. Press Follow on a live, then come back.</p>)}
      </fieldset>
      {group && (
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" aria-label="For my group" checked={forGroup} onChange={(e) => setForGroup(e.target.checked)} />
          This task is for my group ({group.members.length} people)
        </label>
      )}
      <p className="text-sm text-fg-muted">{unlimited ? 'Nothing is held now. You choose the offer you like.' : `${usd(budget)} = ${cost.toLocaleString()} demo coins, held until the task is done. You have ${coins.toLocaleString()}. The host keeps ${Math.round(HOST_SHARE * 100)}%.`}</p>
      {err === 'NOT_ENOUGH'
        ? <p role="alert" className="rounded-xl border border-sun px-3.5 py-2.5 text-sm">Not enough demo coins. <button type="button" className="font-semibold text-sky underline" onClick={() => { topUp(1000); setErr('') }}>Add 1,000 demo coins</button></p>
        : err && <p role="alert" className="rounded-xl border border-sun px-3.5 py-2.5 text-sm">{err}</p>}
      {user ? <button type="submit" className={primary}>Post the task</button> : <Link to="/signin?mode=signup" className={primary}>Create an account to request</Link>}
    </form>
  )
}

/** A line of examples that moves by itself and pauses under the pointer. The second copy makes the loop seamless. */
function TaskIdeas() {
  return (
    <div className="tk-line" data-testid="task-ideas" aria-label="Examples of tasks" role="group">
      <div className="tk-run">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1}>
            {TASK_IDEAS.map(([label, example]) => <li key={label} className="tk-idea"><b>{label}</b><span>{example}</span></li>)}
          </ul>
        ))}
      </div>
    </div>
  )
}

function useDemoPost() {
  const post = useDemo((s) => s.postRequest)
  const coins = useDemo((s) => s.coins)
  const topUp = useDemo((s) => s.topUp)
  return { post, coins, topUp }
}

export function RequestCard({ r, goLive, phone = false }: { r: TripRequest; goLive?: string; phone?: boolean }) {
  const openPhoneLive = useTripLive((x) => x.open)
  const user = useDemo((s) => s.user)
  const { cancelRequest, acceptRequest, completeRequest, counterRequest, answerCounter, startRequest, rateRequest } = useDemo()
  const report = useExtra((s) => s.report)
  const addReview = useExtra((s) => s.addReview)
  const [offer, setOffer] = useState(false)
  const [usdIn, setUsdIn] = useState(r.budgetUsd || 25)
  const [dateIn, setDateIn] = useState(r.date)
  const [stars, setStars] = useState(5)
  const [text, setText] = useState('')
  const [reported, setReported] = useState(false)
  const mine = !!user && r.byId === user.id
  const accept = canAccept(user, r)
  const rsp = user ? (r.responses ?? []).find((x) => x.host === user.name) : undefined
  const doing = !!user && (r.status === 'accepted' || r.status === 'live') && r.acceptedBy === user.name
  const hostRec = HOSTS.find((h) => h.name === r.acceptedBy)
  const ping = useDemo((st) => st.pingRequest)
  const shift = useDemo((st) => st.shiftRequest)
  const sampleStream = r.acceptedBy ? STREAMS.find((x) => hostOf(x.hostId).name === r.acceptedBy)?.id : undefined
  const liveHref = r.room ? `/app/room/${r.room}?auto=1` : sampleStream ? `/app/live/${sampleStream}` : undefined
  const planned = (mine || doing) && r.status === 'accepted'
  const rate = () => { rateRequest(r.id, stars, text); if (hostRec) addReview({ hostId: hostRec.id, by: user?.name ?? 'Viewer', stars, text: text || 'Task completed.' }) }
  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-card border border-line bg-ink-800 p-5" data-testid="request-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 font-display text-lg font-bold leading-snug">{r.title}</h3>
        <span className="font-display text-xl font-bold tabular-nums">{r.unlimited && !r.budgetUsd ? 'No limit' : usd(r.budgetUsd)}</span>
      </div>
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-fg-muted">{!!r.date && (r.status === 'accepted' || r.status === 'live') && (mine || doing) && <StartChip r={r} />}<span>{placeOf(r)} · {r.date ? day(r.date) : 'Flexible date'}{r.time ? ` · ${r.time}` : ''} · from {r.byName}{r.party ? ` (group of ${r.party.size})` : ''}{r.acceptedBy ? ` · with ${r.acceptedBy}` : r.targets && r.targets.length ? ` · sent to ${r.targets.join(', ')}${r.anyone ? ' and the marketplace' : ''}` : r.hostName ? ` · for ${r.hostName}` : ' · in the marketplace'}</span></p>
      {r.details && <p className="text-[15px]">{r.details}</p>}
      <RequestThread r={r} />
      {mine && r.status === 'open' && (r.responses ?? []).length > 0 && <RequestResponses r={r} />}
      {rsp && r.status === 'open' && <p className="rounded-xl border border-line p-3 text-sm" data-testid="my-response">You responded: {usd(rsp.usd)}{rsp.date ? ` on ${day(rsp.date)}` : ''}. The viewer will choose one host.</p>}
      {(mine || doing) && r.status !== 'open' && <Timeline r={r} />}
      {planned && <button type="button" onClick={() => shift(r.id, 15)} className="w-fit text-xs text-fg-muted underline hover:text-fg" data-testid="demo-shift" title="Demo: move this task to 15 minutes from now to see the reminders">Demo: jump to 15 minutes before the task</button>}
      {r.status === 'countered' && r.counter && (
        <div className="rounded-xl border border-sun p-3 text-sm" data-testid="counter-box">
          <b>{r.counter.by}</b> proposes {usd(r.counter.usd)}{r.counter.date ? ` on ${day(r.counter.date)}` : ''}.
          {mine && <span className="ml-2 inline-flex gap-2"><button type="button" onClick={() => answerCounter(r.id, true)} className="rounded-full bg-sun px-3 py-1 font-bold text-ink-950" data-testid="counter-yes">Accept offer</button><button type="button" onClick={() => answerCounter(r.id, false)} className={ghost}>Decline</button></span>}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${r.status === 'open' ? 'bg-sky/20 text-sky' : r.status === 'accepted' || r.status === 'live' || r.status === 'countered' ? 'bg-sun text-ink-950' : 'bg-ink-700 text-fg-muted'}`}>{STATUS[r.status]}{r.acceptedBy && r.status !== 'countered' ? ` by ${r.acceptedBy}` : ''}</span>
        <span className="ml-auto flex flex-wrap gap-2">
          {accept && !rsp && !(r.unlimited && !r.budgetUsd) && <button type="button" onClick={() => acceptRequest(r.id)} className="rounded-full bg-sun px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-soft" data-testid="accept">Accept at this price</button>}
          {accept && <button type="button" onClick={() => setOffer((v) => !v)} className={ghost} data-testid="counter-open">{rsp ? 'Change my offer' : 'Propose my price'}</button>}
          {doing && r.status === 'accepted' && goLive && <Link to={`${goLive}?request=${r.id}`} className="rounded-full bg-sun px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-soft" data-testid="open-live-now">Open the live now</Link>}
          {doing && r.status === 'accepted' && <button type="button" onClick={() => startRequest(r.id)} className={ghost} data-testid="start">Start the task</button>}
          {doing && r.status === 'accepted' && phone && <button type="button" onClick={() => openPhoneLive(r.id)} className="rounded-full bg-sun px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-soft" data-testid="open-live-now">Open the live now</button>}
          {doing && r.status === 'live' && phone && <button type="button" onClick={() => openPhoneLive(r.id)} className={ghost}>Back to my live</button>}
          {doing && r.status === 'live' && goLive && <Link to={`${goLive}?request=${r.id}`} className={ghost}>Back to my live</Link>}
          {mine && r.status === 'live' && liveHref && <Link to={liveHref} className="rounded-full bg-sun px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-soft" data-testid="open-live">Open the live</Link>}
          {mine && r.status === 'accepted' && <button type="button" onClick={() => ping(r.id, `${r.byName} is ready.`)} className={ghost} data-testid="ping-ready">I'm ready</button>}
          {doing && r.status === 'accepted' && <button type="button" onClick={() => ping(r.id, `${r.acceptedBy} will open the live in 5 minutes.`)} className={ghost} data-testid="ping-soon">Starting in 5 min</button>}
          {doing && <button type="button" onClick={() => completeRequest(r.id)} className="rounded-full bg-sky px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sky-soft" data-testid="complete">Mark as done</button>}
          {mine && r.status === 'open' && <button type="button" onClick={() => cancelRequest(r.id)} className={ghost}>Cancel and refund</button>}
          {!mine && user && <button type="button" disabled={reported} onClick={() => { report({ kind: 'request', target: r.title, reason: 'Reported from a request', by: user.name }); setReported(true) }} className="px-2 text-xs text-fg-muted underline disabled:no-underline">{reported ? 'Reported' : 'Report'}</button>}
        </span>
      </div>
      {offer && (
        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-line p-3">
          <label className="flex flex-col gap-1 text-xs font-medium">Price (USD)<input aria-label="Offer price" type="number" min={5} step={5} className={`${field} !w-28 !py-1.5`} value={usdIn} onChange={(e) => setUsdIn(Number(e.target.value))} /></label>
          <label className="flex flex-col gap-1 text-xs font-medium">Date (optional)<input aria-label="Offer date" type="date" className={`${field} !py-1.5`} value={dateIn} onChange={(e) => setDateIn(e.target.value)} /></label>
          <button type="button" className={ghost} data-testid="counter-send" onClick={() => { counterRequest(r.id, usdIn, dateIn); setOffer(false) }}>Send offer</button>
        </div>
      )}
      {r.status === 'done' && mine && !r.rating && (
        <div className="flex flex-col gap-2 rounded-xl border border-line p-3" data-testid="rate-box">
          <p className="text-sm font-semibold">How was the task with {r.acceptedBy}?</p>
          <div className="flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} stars`} onClick={() => setStars(n)} className={`text-2xl leading-none ${n <= stars ? 'text-sun' : 'text-line'}`}>★</button>)}</div>
          <input aria-label="Review" className={field} maxLength={200} value={text} onChange={(e) => setText(e.target.value)} placeholder="One sentence for other viewers (optional)" />
          <button type="button" className={ghost} onClick={rate} data-testid="rate-send">Send my rating</button>
        </div>
      )}
      {r.rating ? <p className="text-sm text-fg-muted">Your rating: <span className="text-sun">{'★'.repeat(r.rating)}</span>{r.review ? ` · “${r.review}”` : ''}</p> : null}
    </li>
  )
}

/** viewer: ask and follow. host: accept and deliver. */
export function RequestsView({ side, goLive, preset, phone = false }: { side: 'ask' | 'host'; goLive?: string; phone?: boolean; preset?: { cityId?: string; hostName?: string } }) {
  const user = useDemo((s) => s.user)
  const all = useDemo((s) => s.requests)
  // a new post brings the list back to "Your requests"
  const [posted, setPosted] = useState(0)
  const card = (r: TripRequest) => <RequestCard key={r.id} r={r} goLive={goLive} phone={phone} />
  if (side === 'host') {
    if (!user?.isHost) return <p className="rounded-card border border-line bg-ink-800 p-5 text-fg-muted">Requests are for hosts. Set up your host profile in Go live to accept them.</p>
    const answered = (r: TripRequest) => (r.responses ?? []).some((x) => x.host === user.name)
    const mineTrip = (r: TripRequest) => r.acceptedBy === user.name
    return (
      <RequestInbox card={card} tabs={[
        { id: 'new', label: 'To answer', items: all.filter((r) => canAccept(user, r) && !answered(r)), hint: 'Sent to you, or posted on the marketplace. Send your price: the viewer picks one host.', empty: 'No open requests for you right now.' },
        { id: 'sent', label: 'Responded', items: all.filter((r) => canAccept(user, r) && answered(r)), hint: 'Waiting for the viewer to choose.', empty: 'You have not responded to a request yet.' },
        { id: 'plan', label: 'Upcoming', items: all.filter((r) => (r.status === 'accepted' || r.status === 'countered') && mineTrip(r)), hint: 'Accepted tasks. Open the live when it is time.', empty: 'No accepted task yet.' },
        { id: 'live', label: 'Live', items: all.filter((r) => r.status === 'live' && mineTrip(r)), empty: 'None of your tasks is live.' },
        { id: 'done', label: 'Done', items: all.filter((r) => r.status === 'done' && mineTrip(r)), sort: 'new', empty: 'Finished tasks will appear here.' },
      ]} />
    )
  }
  const mine = all.filter((r) => user && r.byId === user.id)
  const board = all.filter((r) => r.status === 'open' && !(user && r.byId === user.id) && (r.targets ? r.anyone : !r.hostName))
  return (
    <div className="flex flex-col gap-8">
      <RequestForm onPosted={() => setPosted((n) => n + 1)} preset={preset} key={`${preset?.cityId}${preset?.hostName}`} />
      <RequestInbox key={posted} card={card} tabs={[
        { id: 'active', label: 'Your requests', items: mine.filter((r) => r.status === 'open' || r.status === 'countered' || r.status === 'accepted' || r.status === 'live'), empty: 'You have not asked for a task yet. Use the form above.' },
        { id: 'board', label: 'Marketplace', items: board, hint: 'Tasks posted by other people. Hosts answer them with a price.', sort: 'new', empty: 'No other open task.' },
        { id: 'done', label: 'Done', items: mine.filter((r) => r.status === 'done'), sort: 'new', empty: 'Finished tasks will appear here.' },
        { id: 'cancelled', label: 'Cancelled', items: mine.filter((r) => r.status === 'cancelled'), sort: 'new', empty: 'No cancelled request.' },
      ]} />
    </div>
  )
}

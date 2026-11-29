// Trip alerts on top of every screen. Two jobs:
// 1. As a trip gets close (a day, an hour, 15 minutes, the start time) it adds a reminder to the request for both people.
// 2. It shows a toast for every notifying event on your trips (response, accepted, reminder, "the host is live") with the next step.
import { useEffect, useRef, useState } from 'react'
import { Bell, X } from '@phosphor-icons/react'
import { HOSTS, STREAMS, hostOf } from '../data/mock'
import { useDemo, type TripRequest } from '../store'
import { REMINDERS, countdown, startsAt } from './schedule'

export type AlertGo = { kind: 'live'; room?: string; streamId?: string } | { kind: 'golive'; id: string } | { kind: 'requests' }
interface Toast { key: string; title: string; text: string; label: string; go: AlertGo }

/** The catalogue live of a host, for sample hosts that have no real room. */
const sampleLive = (host?: string) => { const h = HOSTS.find((x) => x.name === host); return h ? STREAMS.find((s) => hostOf(s.hostId).name === h.name)?.id : undefined }

export function TripAlerts({ go, mobile = false }: { go: (a: AlertGo) => void; mobile?: boolean }) {
  const user = useDemo((s) => s.user)
  const requests = useDemo((s) => s.requests)
  const [toasts, setToasts] = useState<Toast[]>([])
  const seen = useRef<Set<string>>(new Set())
  const since = useRef(Date.now())
  const involved = (r: TripRequest) => !!user && (r.byId === user.id || r.acceptedBy === user.name)

  // reminders as the start time comes closer
  useEffect(() => {
    if (!user) return
    const tick = () => {
      const now = Date.now()
      for (const r of useDemo.getState().requests) {
        if (r.status !== 'accepted' || !involved(r)) continue
        const d = startsAt(r) - now
        if (d < -2 * 3600e3) continue
        const due = REMINDERS.find((x) => d <= x.before)
        if (!due || (r.reminded ?? []).includes(due.key)) continue
        // closer reminders replace the farther ones, so a late opener is not flooded
        useDemo.setState((s) => ({ requests: s.requests.map((x) => (x.id === r.id ? { ...x, reminded: [...(x.reminded ?? []), ...REMINDERS.filter((y) => y.before > due.before).map((y) => y.key)] } : x)) }))
        useDemo.getState().remindRequest(r.id, due.key, due.before > 0 && d > 0 ? `Your trip starts in ${countdown(d).replace('Starts in ', '')}.${due.key === 't15' ? ' Get ready.' : ''}` : due.text(r.acceptedBy ?? 'The host'))
      }
    }
    tick()
    const t = window.setInterval(tick, 15000)
    return () => window.clearInterval(t)
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // a toast for each new notifying message
  useEffect(() => {
    if (!user) return
    const add: Toast[] = []
    for (const r of requests) {
      if (!involved(r)) continue
      for (const m of r.msgs ?? []) {
        if (!m.notify || m.by === user.id || m.at <= since.current || seen.current.has(m.id)) continue
        seen.current.add(m.id)
        const mine = r.byId === user.id
        let go: AlertGo = { kind: 'requests' }; let label = 'Open the chat'
        if (mine && r.status === 'live') { go = { kind: 'live', room: r.room, streamId: r.room ? undefined : sampleLive(r.acceptedBy) }; label = 'Open the live' }
        else if (!mine && r.status === 'accepted' && /time|starts in/.test(m.text)) { go = { kind: 'golive', id: r.id }; label = 'Open the live' }
        add.push({ key: m.id, title: r.title, text: m.text, label, go })
      }
    }
    if (add.length) setToasts((t) => [...t, ...add].slice(-3))
  }, [requests, user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!toasts.length) return
    const t = window.setTimeout(() => setToasts((x) => x.slice(1)), 14000)
    return () => window.clearTimeout(t)
  }, [toasts])

  if (!user || !toasts.length) return null
  return (
    <div className={`${mobile ? 'absolute inset-x-3 top-2' : 'fixed right-4 top-[72px] w-[340px]'} z-[95] flex flex-col gap-2`} aria-live="polite" data-testid="trip-alerts">
      {toasts.map((t) => (
        <div key={t.key} role="status" data-testid="trip-toast" className="pop-in flex flex-col gap-2 rounded-2xl border border-sun bg-ink-900 p-3 shadow-[0_12px_32px_rgba(0,0,0,.5)]">
          <div className="flex items-start gap-2">
            <Bell size={18} className="mt-0.5 shrink-0 text-sun" aria-hidden="true" />
            <div className="min-w-0 flex-1"><p className="truncate text-xs text-fg-muted">{t.title}</p><p className="text-sm font-semibold leading-snug">{t.text}</p></div>
            <button type="button" aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.key !== t.key))} className="grid h-7 w-7 shrink-0 place-items-center rounded-full hover:bg-ink-700"><X size={14} /></button>
          </div>
          <button type="button" onClick={() => { go(t.go); setToasts((x) => x.filter((y) => y.key !== t.key)) }} className="h-9 rounded-full bg-sky text-sm font-bold text-ink-950" data-testid="trip-toast-go">{t.label}</button>
        </div>
      ))}
    </div>
  )
}

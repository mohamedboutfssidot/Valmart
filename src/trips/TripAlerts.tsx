// Trip alerts on top of every screen. Two jobs:
// 1. As a trip gets close (a day, an hour, 15 minutes, the start time) it adds a reminder to the request for both people.
// 2. It sends every event on your trips (response, accepted, reminder, "the host is live", a message) to Notifications. Nothing pops up.
import { useEffect, useRef } from 'react'
import { useNotes, type NoteGo } from '../notify'
import { HOSTS, STREAMS, hostOf } from '../data/mock'
import { useDemo, type TripRequest } from '../store'
import { REMINDERS, countdown, startsAt } from './schedule'

export type AlertGo = NoteGo

/** The catalogue live of a host, for sample hosts that have no real room. */
const sampleLive = (host?: string) => { const h = HOSTS.find((x) => x.name === host); return h ? STREAMS.find((s) => hostOf(s.hostId).name === h.name)?.id : undefined }

export function TripAlerts() {
  const user = useDemo((s) => s.user)
  const requests = useDemo((s) => s.requests)
  const push = useNotes((x) => x.push)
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

  // every new message of the other person, and every platform reminder, goes to Notifications
  useEffect(() => {
    if (!user) return
    for (const r of requests) {
      if (!involved(r)) continue
      for (const m of r.msgs ?? []) {
        if ((!m.notify && m.sys) || m.by === user.id || m.at <= since.current || seen.current.has(m.id)) continue
        if (!m.notify && (m.by === user.name || m.name === user.name)) continue
        seen.current.add(m.id)
        const mine = r.byId === user.id
        let go: NoteGo = { kind: 'requests' }; let label = 'Open the chat'
        if (mine && r.status === 'live') { go = { kind: 'live', room: r.room, streamId: r.room ? undefined : sampleLive(r.acceptedBy) }; label = 'Open the live' }
        else if (!mine && r.status === 'accepted' && /time|starts in/.test(m.text)) { go = { kind: 'golive', id: r.id }; label = 'Open the live' }
        const reminder = m.by === 'platform'
        push({ key: m.id, kind: reminder ? 'reminder' : r.status === 'live' && m.notify ? 'live' : m.notify ? 'trip' : 'chat', title: r.title, text: m.notify ? m.text : `${m.name ?? 'Message'}: ${m.text}`, label, go })
      }
    }
  }, [requests, user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}

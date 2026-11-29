// When a trip starts and how close it is. Used by the request cards, the reminders and the alerts.
import { useEffect, useState } from 'react'
import type { TripRequest } from '../store'

export const startsAt = (r: Pick<TripRequest, 'date' | 'time'>): number => {
  const t = new Date(`${r.date}T${r.time || '10:00'}:00`).getTime()
  return Number.isNaN(t) ? 0 : t
}

export type Phase = 'later' | 'soon' | 'hour' | 'now' | 'overdue'
/** How close a trip is: more than a day, today, within the hour, starting now (15 min before to 10 min after), late. */
export const phaseOf = (r: Pick<TripRequest, 'date' | 'time'>, now: number): Phase => {
  const d = startsAt(r) - now
  if (d > 24 * 3600e3) return 'later'
  if (d > 3600e3) return 'soon'
  if (d > 15 * 60e3) return 'hour'
  if (d > -10 * 60e3) return 'now'
  return 'overdue'
}

export const countdown = (ms: number): string => {
  const a = Math.abs(ms)
  const d = Math.floor(a / 86400e3), h = Math.floor((a % 86400e3) / 3600e3), m = Math.floor((a % 3600e3) / 60e3)
  const txt = d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : m ? `${m} min` : 'under a minute'
  return ms >= 0 ? `Starts in ${txt}` : `Started ${txt} ago`
}

/** Re-renders every `every` ms with the current time. */
export function useNow(every = 30000): number {
  const [n, setN] = useState(() => Date.now())
  useEffect(() => { const t = window.setInterval(() => setN(Date.now()), every); return () => window.clearInterval(t) }, [every])
  return n
}

export const REMINDERS: { key: string; before: number; text: (who: string) => string }[] = [
  { key: 't0', before: 0, text: (w) => `It is time. ${w} can open the live now.` },
  { key: 't15', before: 15 * 60e3, text: () => 'Your trip starts in 15 minutes. Get ready.' },
  { key: 't60', before: 3600e3, text: () => 'Your trip starts in 1 hour.' },
  { key: 't24', before: 24 * 3600e3, text: () => 'Your trip starts tomorrow.' },
]

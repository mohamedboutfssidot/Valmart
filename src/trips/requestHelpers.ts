import type { TripRequest } from '../store'
import type { User } from '../data/demo'
import { CITIES } from '../data/mock'

/** Examples that pass by above the request form, to show what a task can be. Nothing is picked from them. */
export const TASK_IDEAS: [string, string][] = [
  ['Try a job', 'a morning as a fishmonger'],
  ['Explore a city', 'the old town the way locals see it'],
  ['Night out', 'places that are not in the guides'],
  ['Daily life', 'single life in China'],
  ['Challenge', 'eat with $5 for a whole day'],
  ['Learn a craft', 'throw your first pot'],
  ['Food', 'cook a family recipe'],
  ['Nature', 'walk a trail at sunrise'],
  ['Behind the scenes', 'a day backstage at a theatre'],
  ['Market', 'haggle like a local'],
  ['Sport', 'first lesson of surfing'],
  ['Festival', 'live a local celebration'],
  ['Farm life', 'milk goats before breakfast'],
  ['Shopping', 'check an item in a real shop'],
  ['Study life', 'a day on a campus in Korea'],
  ['Transport', 'take the night train'],
  ['Kindness', 'buy a meal for a stranger'],
  ['Home', 'how a family cooks on Sunday'],
]
export const placeOf = (r: Pick<TripRequest, 'cityId' | 'place'>): string => r.place || CITIES.find((c) => c.id === r.cityId)?.name || 'Any place'

/** The other person has written (or a notifying system line was added) since this user last opened the thread. */
export const isUnread = (u: User | null | undefined, r: TripRequest): boolean =>
  !!u && (r.msgs ?? []).some((m) => m.by !== u.id && m.at > (r.readBy?.[u.id] ?? 0) && (!m.sys || !!m.notify))

/** A host sees an open task posted to the marketplace, or sent to them. */
export const hostCanSee = (u: User | null | undefined, r: TripRequest): boolean =>
  !!u?.isHost && r.status === 'open' && r.byId !== u.id &&
  (r.targets ? r.targets.includes(u.name) || !!r.anyone : !r.hostName || r.hostName === u.name)

export const clockTime = (t: number): string => {
  try { return new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) } catch { return '' }
}

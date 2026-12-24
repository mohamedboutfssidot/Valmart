// The order of lives in the Lives page: people you follow, then the same category, then the rest.
import { STREAMS, type Stream } from '../data/mock'

/** Lives that need a deliberate tap: covered in the Lives page. */
export const SENSITIVE = ['Emergency & Rescue']
export const isSensitive = (s: Stream) => SENSITIVE.includes(s.category)

/** Order of lives for a viewer: followed hosts first, then the same category and city, then the biggest. */
export function liveOrder(followHosts: string[], current?: Stream, withSensitive = false): Stream[] {
  const score = (s: Stream) => (followHosts.includes(s.hostId) ? 1000 : 0) + (current && s.category === current.category ? 300 : 0) + (current && s.cityId === current.cityId ? 50 : 0) + s.viewers / 100
  return STREAMS.filter((s) => s.id !== current?.id && (withSensitive || !isSensitive(s))).sort((a, b) => score(b) - score(a))
}

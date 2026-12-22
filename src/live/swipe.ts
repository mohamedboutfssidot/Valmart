// Moving from one live to the next: a queue (people you follow, then the same category, then the rest) and a swipe on the video.
import { useCallback, useRef, type TouchEvent } from 'react'
import { create } from 'zustand'
import { STREAMS, type Stream } from '../data/mock'
import { useExtra } from '../extra'

/** Lives that need a deliberate tap: never offered by a swipe, and covered in the Lives page. */
export const SENSITIVE = ['Emergency & Rescue']
export const isSensitive = (s: Stream) => SENSITIVE.includes(s.category)

interface SwipePref { inLive: boolean; set: (v: boolean) => void }
const KEY = 'valmart-swipe'
const read = () => { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } }
export const useSwipePref = create<SwipePref>((set) => ({ inLive: read(), set: (v) => { try { localStorage.setItem(KEY, v ? 'on' : 'off') } catch { /* private window */ } set({ inLive: v }) } }))

/** Order of lives for a viewer: followed hosts first, then the same category and city, then the biggest. */
export function liveOrder(followHosts: string[], current?: Stream, withSensitive = false): Stream[] {
  const score = (s: Stream) => (followHosts.includes(s.hostId) ? 1000 : 0) + (current && s.category === current.category ? 300 : 0) + (current && s.cityId === current.cityId ? 50 : 0) + s.viewers / 100
  return STREAMS.filter((s) => s.id !== current?.id && (withSensitive || !isSensitive(s))).sort((a, b) => score(b) - score(a))
}

const trail: string[] = []
/** Direction of the last swipe, read once by the page that opens next to play its entrance. */
export const swipeDir: { v: '' | 'up' | 'down' } = { v: '' }
export const takeSwipeDir = () => { const d = swipeDir.v; swipeDir.v = ''; return d }

export function useSwipeNav(current: Stream, go: (id: string) => void, enabled = true) {
  const follow = useExtra((s) => s.followHosts)
  const on = useSwipePref((s) => s.inLive)
  const start = useRef<{ x: number; y: number } | null>(null)
  const next = useCallback(() => {
    const id = liveOrder(follow, current)[0]?.id
    if (!id) return
    trail.push(current.id); swipeDir.v = 'up'; go(id)
  }, [follow, current, go])
  const prev = useCallback(() => {
    const order = liveOrder(follow, current)
    const id = trail.pop() ?? order[order.length - 1]?.id
    if (!id) return
    swipeDir.v = 'down'; go(id)
  }, [follow, current, go])
  const active = enabled && on
  const bind = {
    onTouchStart: (e: TouchEvent) => { if (!active) return; const p = e.touches[0]; start.current = { x: p.clientX, y: p.clientY } },
    onTouchEnd: (e: TouchEvent) => {
      const s = start.current; start.current = null
      if (!s || !active) return
      const p = e.changedTouches[0]; const dy = p.clientY - s.y; const dx = p.clientX - s.x
      if (Math.abs(dy) > 70 && Math.abs(dx) < Math.abs(dy) * 0.6) { if (dy < 0) next(); else prev() }
    },
  }
  return { next, prev, bind, active, nextStream: liveOrder(follow, current)[0] }
}

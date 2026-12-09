// Delayed live: a form between a real live and a video.
// The host picks how many seconds the picture reaches viewers after them. In that time the host can add templates,
// blur and captions. Viewers stay interactive: what they do reaches the host at once, and what the host does comes back
// on the same clock as the picture. See `applyLag` for the one rule that keeps both true.
import { create } from 'zustand'
import type { Category } from '../data/mock'
import { familyOf } from '../data/taxonomy'
import type { ToolDef } from './tools'
import type { ToolState } from './engine/reducer'

export type DelayMode = 'live' | 'safe' | 'studio'
export const STOPS = [0, 10, 20, 30, 60, 120, 300] as const
export const modeOf = (seconds: number): DelayMode => (seconds <= 0 ? 'live' : seconds <= 60 ? 'safe' : 'studio')

export const MODE_INFO: Record<DelayMode, { label: string; range: string; allows: string }> = {
  live: { label: 'Live', range: 'about 2 s', allows: 'Full interaction. No time to edit.' },
  safe: { label: 'Safe live', range: '10 to 60 s', allows: 'Templates, captions, translation, blur and a panic button.' },
  studio: { label: 'Studio delay', range: '2 to 5 min', allows: 'Precise blur, cuts and titles. Almost a video, still shared.' },
}

export const fmtDelay = (s: number) => (s <= 0 ? 'Live' : s < 60 ? `${s} s` : `${s / 60} min`)

/** Default delay per family, and a minimum some categories cannot go under. */
const FAMILY_DEFAULT: Record<string, number> = { places: 0, nature: 0, challenge: 10, jobs: 20, lives: 20, events: 0, learn: 0 }
const FLOOR: Partial<Record<Category, number>> = { 'Emergency & Rescue': 30, 'Living Alone': 10 }
const REASON: Partial<Record<Category, string>> = {
  'Emergency & Rescue': 'Rescue lives always run on a delay, so no one sees an operation in progress or its exact place.',
  'Living Alone': 'A home is private. A short delay leaves time to blur what should not be seen.',
}
export const delayFloor = (c: Category) => FLOOR[c] ?? 0
export const delayReason = (c: Category) => REASON[c]
export const recommendedDelay = (c: Category) => Math.max(FAMILY_DEFAULT[familyOf(c)?.id ?? ''] ?? 0, FLOOR[c] ?? 0)

/** How a tool lives with a delay. Everything below runs on the picture's clock; pins carry their age to the host. */
export function toolFit(def: ToolDef): { fit: 'full' | 'age'; note: string } {
  if (def.kind === 'pin') return { fit: 'age', note: 'Pins reach the host at once, marked with how old the image was.' }
  return { fit: 'full', note: 'Answers reach the host at once. The result shows on the picture’s clock.' }
}

interface DelayStore {
  /** seconds chosen by the host. In the prototype the same value drives the simulated viewers. */
  seconds: number
  /** panic blur: the whole picture blurs at once for everyone */
  panic: boolean
  set: (s: number) => void
  setPanic: (p: boolean) => void
}
const KEY = 'valmart-delay'
const read = () => { try { const n = Number(localStorage.getItem(KEY)); return Number.isFinite(n) && n >= 0 ? n : 0 } catch { return 0 } }
export const useDelay = create<DelayStore>((set) => ({
  seconds: read(), panic: false,
  set: (seconds) => { try { localStorage.setItem(KEY, String(seconds)) } catch { /* storage unavailable */ } set({ seconds }) },
  setPanic: (panic) => set({ panic }),
}))

/**
 * The one rule. `past` is what the host did `lag` seconds ago, `now` is what is true at the host this second.
 * The viewer sees `past` (it matches the picture), with three things taken from `now` so they stay interactive:
 *  - their own answer and pin appear at once;
 *  - their vote is counted in what they see;
 *  - the countdown shows the time they really have left (the host window is `lag` seconds longer).
 */
export function applyLag(past: ToolState, now: ToolState, lag: number): ToolState {
  const pa = past.active
  const na = now.active
  const open = (x: NonNullable<ToolState['active']>, s: ToolState) => (x.closed ? s.done - 1 : s.done)
  let active = pa
  if (pa) {
    active = { ...pa, left: pa.closed ? 0 : Math.max(0, pa.left - lag), total: Math.max(1, pa.total - lag) }
    if (na && na.def.id === pa.def.id && open(na, now) === open(pa, past) && na.mine !== null && pa.mine === null) {
      const d = pa.def
      active = { ...active, mine: na.mine }
      if (d.kind === 'choice' || d.kind === 'question') active = { ...active, counts: active.counts.map((c, k) => (k === na.mine ? c + 1 : c)) }
      else if (d.kind === 'slider') active = { ...active, avg: (active.avg * 12 + na.mine) / 13, n: active.n + 1 }
      else active = { ...active, n: active.n + 1 }
    }
  }
  const mine = now.pins.filter((p) => p.mine && !past.pins.some((q) => q.id === p.id))
  return { ...past, active, pins: [...past.pins, ...mine], mineStay: now.mineStay, notice: now.notice, rewind: now.rewind }
}

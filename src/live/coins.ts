// Coins: gift levels, coin packs, the spending limit and the history. Demo only: no real payment happens here.
import { create } from 'zustand'
import { COINS_PER_USD, HOST_SHARE } from '../data/demo'
import { GIFTS, type Gift } from '../data/live'
import { useDemo } from '../store'

export interface Pack { id: string; coins: number; usd: number; best?: boolean }
// Bigger packs cost less per coin. Proposed prices, to test in the pilot.
export const PACKS: Pack[] = [
  { id: 'p100', coins: 100, usd: 1.49 },
  { id: 'p500', coins: 500, usd: 4.99 },
  { id: 'p1200', coins: 1200, usd: 9.99 },
  { id: 'p6500', coins: 6500, usd: 49.99, best: true },
]
/** A new account can buy this much per day. */
export const DAILY_CAP_USD = 50
export const centsPerCoin = (p: Pack) => ((p.usd / p.coins) * 100).toFixed(2)
export const hostGets = (coins: number) => Math.round((coins / COINS_PER_USD) * HOST_SHARE * 100) / 100
export const HOST_PCT = Math.round(HOST_SHARE * 100)

export interface Entry { id: number; at: number; kind: 'bought' | 'gift'; label: string; coins: number }
interface CoinsState {
  last: string
  day: string
  spentUsd: number
  history: Entry[]
  setLast: (id: string) => void
  logGift: (g: Gift) => void
  buy: (p: Pack) => string | null
}
const today = () => new Date().toISOString().slice(0, 10)
let n = 0
export const useCoins = create<CoinsState>((set, get) => ({
  last: 'rose', day: today(), spentUsd: 0, history: [],
  setLast: (id) => set({ last: id }),
  logGift: (g) => set((s) => ({ last: g.id, history: [{ id: ++n, at: Date.now(), kind: 'gift' as const, label: `${g.name} sent`, coins: -g.cost }, ...s.history].slice(0, 20) })),
  buy: (p) => {
    const s = get()
    const used = s.day === today() ? s.spentUsd : 0
    if (used + p.usd > DAILY_CAP_USD) return `Daily limit reached: $${used.toFixed(2)} of $${DAILY_CAP_USD} used today.`
    useDemo.getState().topUp(p.coins)
    set({ day: today(), spentUsd: used + p.usd, history: [{ id: ++n, at: Date.now(), kind: 'bought' as const, label: `${p.coins.toLocaleString('en-US')} coins (demo)`, coins: p.coins }, ...s.history].slice(0, 20) })
    return null
  },
}))
export const giftById = (id: string) => GIFTS.find((g) => g.id === id) ?? GIFTS.find((g) => g.id === 'rose')!

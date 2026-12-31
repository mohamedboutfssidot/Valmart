import { create } from 'zustand'

/** Where the playing video of each live is, in seconds. Only the players with sound report it. */
export const useClock = create<{ at: Record<string, number> }>(() => ({ at: {} }))
export const setClock = (id: string, t: number) => useClock.setState((s) => ({ at: { ...s.at, [id]: t } }))
export const clearClock = (id: string) => useClock.setState((s) => { const at = { ...s.at }; delete at[id]; return { at } })

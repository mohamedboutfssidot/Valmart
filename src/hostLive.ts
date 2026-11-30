// The live you are hosting right now. It lives above every page, so you can browse the platform and come back.
import { create } from 'zustand'
import type { Category } from './data/mock'
import type { HostMode } from './live/director'

export interface ActiveLive {
  sid: string; room: string; key: string; team: boolean; keepCover: boolean
  title: string; place: string; cityId: string; category: Category; hostMode: HostMode
  surface: 'web' | 'mobile'; trip: boolean
}
interface S { active: ActiveLive | null; minimized: boolean; start: (a: ActiveLive) => void; minimize: () => void; restore: () => void; end: () => void }
export const useHostLive = create<S>((set) => ({
  active: null, minimized: false,
  start: (active) => set({ active, minimized: false }),
  minimize: () => set({ minimized: true }),
  restore: () => set({ minimized: false }),
  end: () => set({ active: null, minimized: false }),
}))

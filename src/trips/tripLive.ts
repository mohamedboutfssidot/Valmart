// The phone has no routes: a request card asks for "open the live for this trip" through this small store.
import { create } from 'zustand'

export const useTripLive = create<{ id: string | null; open: (id: string) => void; close: () => void }>((set) => ({ id: null, open: (id) => set({ id }), close: () => set({ id: null }) }))

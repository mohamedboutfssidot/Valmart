// A live you keep watching in a small window while you browse (web). The phone keeps the same Watch screen, scaled down.
import { create } from 'zustand'
export const useMini = create<{ id: string | null; set: (id: string) => void; clear: () => void }>((set) => ({ id: null, set: (id) => set({ id }), clear: () => set({ id: null }) }))

// A live you keep watching in a small window while you browse (web). The window shows only the video.
import { create } from 'zustand'
import type { Stream } from './data/mock'
export const useMini = create<{ stream: Stream | null; room: string | null; set: (stream: Stream, room?: string) => void; clear: () => void }>((set) => ({
  stream: null, room: null, set: (stream, room) => set({ stream, room: room ?? null }), clear: () => set({ stream: null, room: null }),
}))

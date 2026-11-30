// Every notification of the platform lives here, and only here: nothing pops up over the screen.
// The bell (web header, phone header) shows how many are new; the Notifications page lists them, each with its next step.
import { create } from 'zustand'
import { useDemo } from './store'

export type NoteGo = { kind: 'live'; room?: string; streamId?: string } | { kind: 'golive'; id: string } | { kind: 'requests' } | { kind: 'group' }
export type NoteKind = 'trip' | 'live' | 'chat' | 'group' | 'reminder'
export interface Note { id: string; key: string; kind: NoteKind; title: string; text: string; at: number; read: boolean; label?: string; go?: NoteGo }

const keyOf = () => `valmart-notes:${useDemo.getState().user?.id ?? 'guest'}`
const load = (): Note[] => { try { const r = JSON.parse(localStorage.getItem(keyOf()) || '[]'); return Array.isArray(r) ? r : [] } catch { return [] } }
const save = (n: Note[]) => { try { localStorage.setItem(keyOf(), JSON.stringify(n.slice(0, 100))) } catch { /* storage unavailable */ } }

interface State {
  notes: Note[]
  /** Adds a notification. A second one with the same key updates the first (and makes it new again). */
  push: (n: Omit<Note, 'id' | 'at' | 'read'>) => void
  read: (id: string) => void
  readAll: () => void
  remove: (id: string) => void
  clear: () => void
}

export const useNotes = create<State>((set) => ({
  notes: load(),
  push: (n) => set((s) => {
    const old = s.notes.find((x) => x.key === n.key)
    const next = old
      ? [{ ...old, ...n, at: Date.now(), read: false }, ...s.notes.filter((x) => x.id !== old.id)]
      : [{ ...n, id: `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, at: Date.now(), read: false }, ...s.notes]
    return { notes: next.slice(0, 100) }
  }),
  read: (id) => set((s) => ({ notes: s.notes.map((x) => (x.id === id ? { ...x, read: true } : x)) })),
  readAll: () => set((s) => ({ notes: s.notes.map((x) => ({ ...x, read: true })) })),
  remove: (id) => set((s) => ({ notes: s.notes.filter((x) => x.id !== id) })),
  clear: () => set({ notes: [] }),
}))

export const useUnread = () => useNotes((s) => s.notes.filter((x) => !x.read).length)

if (typeof window !== 'undefined') {
  useNotes.subscribe((s, p) => { if (s.notes !== p.notes) save(s.notes) })
  let last = useDemo.getState().user?.id
  useDemo.subscribe((s) => { const id = s.user?.id; if (id !== last) { last = id; useNotes.setState({ notes: load() }) } })
  window.addEventListener('storage', (e) => { if (e.key === keyOf()) useNotes.setState({ notes: load() }) })
}

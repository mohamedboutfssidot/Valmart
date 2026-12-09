// Editing templates that run while you are live. A template is plain data: the same description is drawn
// on top of the video in the page (OverlayView) and onto the picture that is published (compose.ts).
import { create } from 'zustand'

export interface Zone { id: number; x: number; y: number; w: number; h: number }
export type Lower = 'none' | 'bar' | 'tag'
export interface Template { id: string; name: string; blurb: string; lower: Lower; ticker: boolean; badge: boolean; frame: boolean; accent: string }

export const TEMPLATES: Template[] = [
  { id: 'clean', name: 'Clean', blurb: 'Your title in a quiet bar.', lower: 'bar', ticker: false, badge: false, frame: false, accent: '#24b1f4' },
  { id: 'explorer', name: 'Explorer', blurb: 'Place tag and a line of news.', lower: 'tag', ticker: true, badge: true, frame: false, accent: '#fa8f1c' },
  { id: 'report', name: 'Report', blurb: 'Bar, ticker and live badge.', lower: 'bar', ticker: true, badge: true, frame: true, accent: '#e5484d' },
  { id: 'safe', name: 'Safe', blurb: 'No graphics. Keeps your blur zones.', lower: 'none', ticker: false, badge: false, frame: false, accent: '#24b1f4' },
]

export interface OverlayState {
  on: boolean; templateId: string; title: string; subtitle: string; ticker: string; caption: string; zones: Zone[]
}
interface Store extends OverlayState {
  patch: (p: Partial<OverlayState>) => void
  addZone: (z: Omit<Zone, 'id'>) => void
  removeZone: (id: number) => void
  clearZones: () => void
}
const KEY = 'valmart-overlay'
const DEFAULT: OverlayState = { on: false, templateId: 'clean', title: '', subtitle: '', ticker: '', caption: '', zones: [] }
const load = (): OverlayState => { try { const r = localStorage.getItem(KEY); return r ? { ...DEFAULT, ...JSON.parse(r), caption: '' } : DEFAULT } catch { return DEFAULT } }
const save = (s: OverlayState) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* storage unavailable */ } }

export const useOverlay = create<Store>((set, get) => {
  const put = (p: Partial<OverlayState>) => { set(p); const { patch: _a, addZone: _b, removeZone: _c, clearZones: _d, ...st } = get(); save(st) }
  return {
    ...load(),
    patch: put,
    addZone: (z) => put({ zones: [...get().zones, { ...z, id: Date.now() }].slice(-6) }),
    removeZone: (id) => put({ zones: get().zones.filter((z) => z.id !== id) }),
    clearZones: () => put({ zones: [] }),
  }
})
export const templateOf = (id: string) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]

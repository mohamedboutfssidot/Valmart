import { useEffect } from 'react'
// Editing templates that run while you are live. A template is plain data: the same description is drawn
// on top of the video in the page (OverlayView) and onto the picture that is published (compose.ts).
import { create } from 'zustand'
import { sanitizeEdit, useEdit, type Edit } from '../edit/adjust'

export type ZoneKind = 'blur' | 'cover' | 'oval'
export interface Zone { id: number; x: number; y: number; w: number; h: number; kind: ZoneKind }
export type Lower = 'none' | 'bar' | 'tag'
export type Pos = 'left' | 'center' | 'right'
export type Look = 'solid' | 'glass' | 'outline'
export interface Template { id: string; name: string; blurb: string; lower: Lower; ticker: boolean; badge: boolean; frame: boolean; accent: string; pos?: Pos; look?: Look }

export const TEMPLATES: Template[] = [
  { id: 'clean', name: 'Clean', blurb: 'Your title in a quiet bar.', lower: 'bar', ticker: false, badge: false, frame: false, accent: '#24b1f4' },
  { id: 'explorer', name: 'Explorer', blurb: 'Place tag and a line of news.', lower: 'tag', ticker: true, badge: true, frame: false, accent: '#fa8f1c' },
  { id: 'report', name: 'Report', blurb: 'Bar, ticker and live badge.', lower: 'bar', ticker: true, badge: true, frame: true, accent: '#e5484d' },
  { id: 'glass', name: 'Glass', blurb: 'Frosted bar, centred. Modern.', lower: 'bar', ticker: false, badge: true, frame: false, accent: '#8e4ec6', pos: 'center', look: 'glass' },
  { id: 'edge', name: 'Edge', blurb: 'Outline bar on the right.', lower: 'bar', ticker: false, badge: false, frame: false, accent: '#30a46c', pos: 'right', look: 'outline' },
  { id: 'safe', name: 'Safe', blurb: 'No graphics. Just your picture.', lower: 'none', ticker: false, badge: false, frame: false, accent: '#24b1f4' },
]

/** Full-picture cards the host can drop on viewers at once. */
export type Slate = 'soon' | 'brb' | 'net' | 'tech' | 'privacy' | 'quiet' | 'end'
export type SlateStyle = 'glass' | 'dark' | 'strip'
export const SLATE_STYLES: Record<SlateStyle, { name: string; note: string }> = {
  glass: { name: 'Glass blur', note: 'Your live blurred behind a frosted card. The most polished look.' },
  dark: { name: 'Dark', note: 'A calm dark screen. Nothing of the picture shows.' },
  strip: { name: 'Strip', note: 'A bar at the bottom. The picture stays visible.' },
}
export const SLATES: Record<Slate, { title: string; line: string; tone: string }> = {
  soon: { title: 'Starting soon', line: 'Your host is getting ready. Stay close, we begin in a moment.', tone: '#24b1f4' },
  brb: { title: 'Be right back', line: 'A short pause. The live goes on in a moment.', tone: '#fa8f1c' },
  net: { title: 'Waiting for the connection', line: 'The host lost the signal. The picture comes back by itself.', tone: '#fa8f1c' },
  tech: { title: 'Short technical break', line: 'We are fixing something. Please stay with us.', tone: '#e5484d' },
  privacy: { title: 'Private moment', line: 'The picture is hidden for a short while, out of respect for someone.', tone: '#8e4ec6' },
  quiet: { title: 'A quiet moment', line: 'Please keep the chat calm. We go on soon.', tone: '#30a46c' },
  end: { title: 'Thank you for watching', line: 'See you at the next live. Follow the host so you do not miss it.', tone: '#30a46c' },
}
/** The small label above the words, and the waiting time when the host gives one. */
export const SLATE_KICKER: Record<Slate, string> = { soon: 'Up next', brb: 'Live paused', net: 'Live paused', tech: 'Live paused', privacy: 'Live paused', quiet: 'Live paused', end: 'The live is over' }
export const ETAS = [0, 1, 2, 5, 10] as const
export const slateEtaText = (k: Slate, eta: number) => (!eta || k === 'end' || k === 'privacy' ? '' : k === 'soon' ? `Starts in about ${eta} min` : `Back in about ${eta} min`)

export interface Snapshot { on: boolean; templateId: string; title: string; subtitle: string; ticker: string; watermark: string }
/** A saved set-up the host can switch to with one tap or one key. */
export interface SavedLook { id: string; name: string; snap: Snapshot; zones: Omit<Zone, 'id'>[]; edit?: Edit }

export interface OverlayState extends Snapshot {
  caption: string
  zones: Zone[]
  /** a full-picture card shown to viewers, or none */
  slate: Slate | null
  /** how a screen looks, and the words the host changed */
  slateStyle: SlateStyle
  slateTexts: Partial<Record<Slate, { title: string; line: string }>>
  /** show the "waiting for the connection" screen by itself when the internet drops */
  autoNet: boolean
  slateEta: number
  /** templates the host made */
  custom: Template[]
  /** set-ups the host saved */
  looks: SavedLook[]
}
interface Store extends OverlayState {
  patch: (p: Partial<OverlayState>) => void
  addZone: (z: Omit<Zone, 'id'>) => void
  updateZone: (id: number, p: Partial<Omit<Zone, 'id'>>) => void
  removeZone: (id: number) => void
  clearZones: () => void
  undoZones: () => void
  canUndo: boolean
  saveCustom: (t: Omit<Template, 'id'>) => string
  removeCustom: (id: string) => void
  saveLook: (name: string) => void
  applyLook: (id: string) => void
  removeLook: (id: string) => void
}

export const MAX_ZONES = 8
export const MAX_CUSTOM = 8
export const MAX_LOOKS = 6
const KEY = 'valmart-overlay'
const DEFAULT: OverlayState = { on: false, templateId: 'clean', title: '', subtitle: '', ticker: '', watermark: '', caption: '', zones: [], slate: null, slateStyle: 'glass', slateTexts: {}, autoNet: false, slateEta: 0, custom: [], looks: [] }
const PERSIST = ['on', 'templateId', 'title', 'subtitle', 'ticker', 'watermark', 'zones', 'custom', 'looks', 'slateStyle', 'slateTexts', 'autoNet', 'slateEta'] as const

const str = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '')
const num = (v: unknown, a: number, b: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d)
const normZone = (z: any, id: number): Zone => ({ id, x: num(z?.x, 0, 95, 10), y: num(z?.y, 0, 95, 10), w: num(z?.w, 3, 100, 24), h: num(z?.h, 3, 100, 30), kind: z?.kind === 'cover' || z?.kind === 'oval' ? z.kind : 'blur' }) // eslint-disable-line @typescript-eslint/no-explicit-any
/** Anything read from storage is checked: a damaged value must never break the live. */
const normTemplate = (t: any): Template | null => { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!t || typeof t.id !== 'string') return null
  return { id: t.id, name: str(t.name, 24) || 'My template', blurb: str(t.blurb, 60), lower: ['none', 'bar', 'tag'].includes(t.lower) ? t.lower : 'bar', ticker: !!t.ticker, badge: !!t.badge, frame: !!t.frame, accent: /^#[0-9a-f]{6}$/i.test(t.accent) ? t.accent : '#24b1f4', pos: ['left', 'center', 'right'].includes(t.pos) ? t.pos : 'left', look: ['solid', 'glass', 'outline'].includes(t.look) ? t.look : 'solid' }
}
const load = (): OverlayState => {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT
    const j = JSON.parse(raw)
    const zones = Array.isArray(j.zones) ? j.zones.slice(0, MAX_ZONES).map((z: unknown, i: number) => normZone(z, Date.now() + i)) : []
    const custom = Array.isArray(j.custom) ? (j.custom.map(normTemplate).filter(Boolean) as Template[]).slice(0, MAX_CUSTOM) : []
    const looks = Array.isArray(j.looks) ? j.looks.slice(0, MAX_LOOKS).filter((l: any) => l && typeof l.id === 'string' && l.snap).map((l: any) => ({ id: l.id, name: str(l.name, 20) || 'Look', snap: { on: !!l.snap.on, templateId: str(l.snap.templateId, 40) || 'clean', title: str(l.snap.title, 46), subtitle: str(l.snap.subtitle, 60), ticker: str(l.snap.ticker, 120), watermark: str(l.snap.watermark, 24) }, zones: Array.isArray(l.zones) ? l.zones.slice(0, MAX_ZONES).map((z: unknown) => { const { id: _i, ...r } = normZone(z, 0); return r }) : [], edit: l.edit ? sanitizeEdit(l.edit) : undefined })) : [] // eslint-disable-line @typescript-eslint/no-explicit-any
    const templateId = str(j.templateId, 40) || 'clean'
    const slateStyle: SlateStyle = j.slateStyle === 'dark' || j.slateStyle === 'strip' ? j.slateStyle : 'glass'
    const slateTexts: OverlayState['slateTexts'] = {}
    if (j.slateTexts && typeof j.slateTexts === 'object') for (const k of Object.keys(SLATES) as Slate[]) { const v = j.slateTexts[k]; if (v && typeof v === 'object') slateTexts[k] = { title: str(v.title, 40) || SLATES[k].title, line: str(v.line, 90) || SLATES[k].line } }
    return { ...DEFAULT, slateStyle, slateTexts, autoNet: !!j.autoNet, slateEta: (ETAS as readonly number[]).includes(j.slateEta) ? j.slateEta : 0, on: !!j.on, templateId, title: str(j.title, 46), subtitle: str(j.subtitle, 60), ticker: str(j.ticker, 120), watermark: str(j.watermark, 24), zones, custom, looks }
  } catch { return DEFAULT }
}
const save = (s: OverlayState) => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(PERSIST.map((k) => [k, s[k]])))) } catch { /* storage unavailable */ } }

let uid = 0
const nid = () => Date.now() * 10 + (uid++ % 10)

export const useOverlay = create<Store>((set, get) => {
  const history: Zone[][] = []
  const put = (p: Partial<OverlayState>) => { set(p); save(get()) }
  /** every change to the zones can be undone, up to 20 steps */
  const putZones = (zones: Zone[]) => { history.push(get().zones); if (history.length > 20) history.shift(); set({ canUndo: true }); put({ zones: zones.slice(-MAX_ZONES) }) }
  return {
    ...load(),
    canUndo: false,
    patch: put,
    addZone: (z) => putZones([...get().zones, { ...z, id: nid() }]),
    updateZone: (id, p) => putZones(get().zones.map((z) => (z.id === id ? { ...z, ...p } : z))),
    removeZone: (id) => putZones(get().zones.filter((z) => z.id !== id)),
    clearZones: () => putZones([]),
    undoZones: () => { const prev = history.pop(); if (prev) { put({ zones: prev }); set({ canUndo: history.length > 0 }) } },
    saveCustom: (t) => { const id = `my-${nid()}`; put({ custom: [...get().custom, { ...t, id }].slice(-MAX_CUSTOM), templateId: id, on: true }); return id },
    removeCustom: (id) => put({ custom: get().custom.filter((x) => x.id !== id), templateId: get().templateId === id ? 'clean' : get().templateId }),
    saveLook: (name) => {
      const s = get()
      const look: SavedLook = { id: `look-${nid()}`, name: name.trim().slice(0, 20) || 'Look', snap: { on: true, templateId: s.templateId, title: s.title, subtitle: s.subtitle, ticker: s.ticker, watermark: s.watermark }, zones: s.zones.map(({ id: _i, ...r }) => r), edit: useEdit.getState().edit }
      put({ looks: [...s.looks, look].slice(-MAX_LOOKS) })
    },
    applyLook: (id) => {
      const l = get().looks.find((x) => x.id === id); if (!l) return
      putZones(l.zones.map((z, i) => ({ ...z, id: nid() + i })))
      if (l.edit) useEdit.getState().replace(l.edit)
      put({ ...l.snap, templateId: allTemplates(get().custom).some((t) => t.id === l.snap.templateId) ? l.snap.templateId : 'clean' })
    },
    removeLook: (id) => put({ looks: get().looks.filter((x) => x.id !== id) }),
  }
})
export const allTemplates = (custom: Template[]) => [...TEMPLATES, ...custom]
export const templateOf = (id: string, custom = useOverlay.getState().custom) => allTemplates(custom).find((t) => t.id === id) ?? TEMPLATES[0]
/** The parts of the overlay that follow the picture's clock. Blur, covers, slates and panic do not: they apply to everyone at once. */
export const styleOf = (s: OverlayState): Snapshot => ({ on: s.on, templateId: s.templateId, title: s.title, subtitle: s.subtitle, ticker: s.ticker, watermark: s.watermark })

/** The words and colour of a screen, with the host's own wording when there is one. */
export const slateInfo = (k: Slate, texts: OverlayState['slateTexts']) => ({ ...SLATES[k], ...(texts[k] ?? {}) })

/** When the internet drops, show the waiting screen by itself (if the host turned that on); take it down when it is back. */
export function useAutoScreens() {
  const auto = useOverlay((s) => s.autoNet)
  useEffect(() => {
    if (!auto) return
    const off = () => useOverlay.getState().patch({ slate: 'net' })
    const on = () => { if (useOverlay.getState().slate === 'net') useOverlay.getState().patch({ slate: null }) }
    if (!navigator.onLine) off()
    window.addEventListener('offline', off); window.addEventListener('online', on)
    return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on) }
  }, [auto])
}

// Picture edits the host can make while live: colour, framing and size, and delivery quality.
// Plain data, checked when read, so a damaged value in storage can never break a live.
import { create } from 'zustand'

export interface Color { exposure: number; contrast: number; saturation: number; temperature: number; tint: number; sharpen: number; vignette: number; grain: number }
export type Aspect = '16:9' | '9:16' | '1:1' | '4:5' | '4:3'
export interface Frame { aspect: Aspect; zoom: number; panX: number; panY: number; rotate: 0 | 90 | 180 | 270; tilt: number; flipH: boolean; flipV: boolean; bg: 'blur' | 'black' }
export interface Quality { height: 360 | 480 | 720 | 1080; fps: 15 | 24 | 30 | 60; profile: 'saver' | 'balanced' | 'high' }
export interface Edit { color: Color; frame: Frame; quality: Quality; filter: string }

export const DEFAULT_COLOR: Color = { exposure: 0, contrast: 0, saturation: 0, temperature: 0, tint: 0, sharpen: 0, vignette: 0, grain: 0 }
export const DEFAULT_FRAME: Frame = { aspect: '16:9', zoom: 100, panX: 0, panY: 0, rotate: 0, tilt: 0, flipH: false, flipV: false, bg: 'blur' }
export const DEFAULT_QUALITY: Quality = { height: 720, fps: 30, profile: 'balanced' }
export const DEFAULT_EDIT: Edit = { color: DEFAULT_COLOR, frame: DEFAULT_FRAME, quality: DEFAULT_QUALITY, filter: 'natural' }

export const ASPECTS: { id: Aspect; label: string; use: string; ratio: number }[] = [
  { id: '16:9', label: 'Wide 16:9', use: 'Web and TV', ratio: 16 / 9 },
  { id: '9:16', label: 'Vertical 9:16', use: 'Phones, reels', ratio: 9 / 16 },
  { id: '1:1', label: 'Square 1:1', use: 'Feeds', ratio: 1 },
  { id: '4:5', label: 'Portrait 4:5', use: 'Feeds, stories', ratio: 4 / 5 },
  { id: '4:3', label: 'Classic 4:3', use: 'Old screens', ratio: 4 / 3 },
]
export const ratioOf = (a: Aspect) => ASPECTS.find((x) => x.id === a)?.ratio ?? 16 / 9

/** Ready-made colour looks. Each is a starting point: the sliders still work after. */
export const FILTERS: { id: string; name: string; blurb: string; color: Partial<Color> }[] = [
  { id: 'natural', name: 'Natural', blurb: 'No change.', color: {} },
  { id: 'warm', name: 'Golden hour', blurb: 'Warm, soft light.', color: { temperature: 28, exposure: 6, saturation: 8, vignette: 12 } },
  { id: 'cool', name: 'Fresh', blurb: 'Clean and cool.', color: { temperature: -24, contrast: 6, saturation: 4 } },
  { id: 'vivid', name: 'Vivid', blurb: 'Rich colour for markets, food, nature.', color: { saturation: 32, contrast: 12, sharpen: 25 } },
  { id: 'cinema', name: 'Cinema', blurb: 'Deep contrast, a little grain.', color: { contrast: 24, saturation: -12, temperature: -8, vignette: 32, grain: 14 } },
  { id: 'night', name: 'Night boost', blurb: 'Lifts dark streets without noise.', color: { exposure: 28, contrast: -6, saturation: 12, temperature: -10, sharpen: 18 } },
  { id: 'mono', name: 'Black and white', blurb: 'Classic, timeless.', color: { saturation: -100, contrast: 16, vignette: 18, grain: 10 } },
  { id: 'soft', name: 'Soft', blurb: 'Gentle and calm.', color: { contrast: -14, saturation: -8, exposure: 8 } },
]
/** Which look suits which kind of live. Used by "Apply suggested set-up". */
export const SUGGESTED: Record<string, string> = { 'Night Exploration': 'night', 'Nightlife & Music': 'vivid', 'Street Food Market': 'warm', 'Kitchen & Restaurant': 'warm', 'Wildlife & Safari': 'vivid', 'Horror': 'cinema', 'Haunted & Abandoned': 'night', 'Art & Museums': 'soft', 'Travel Guide': 'warm' }

const clamp = (v: unknown, a: number, b: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d)
const pick = <T,>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d)

export function sanitizeEdit(j: unknown): Edit {
  const o = (j && typeof j === 'object' ? j : {}) as { color?: Record<string, unknown>; frame?: Record<string, unknown>; quality?: Record<string, unknown>; filter?: unknown }
  const c = o.color ?? {}, f = o.frame ?? {}, q = o.quality ?? {}
  return {
    color: { exposure: clamp(c.exposure, -100, 100, 0), contrast: clamp(c.contrast, -100, 100, 0), saturation: clamp(c.saturation, -100, 100, 0), temperature: clamp(c.temperature, -100, 100, 0), tint: clamp(c.tint, -100, 100, 0), sharpen: clamp(c.sharpen, 0, 100, 0), vignette: clamp(c.vignette, 0, 100, 0), grain: clamp(c.grain, 0, 100, 0) },
    frame: { aspect: pick(f.aspect, ['16:9', '9:16', '1:1', '4:5', '4:3'] as Aspect[], '16:9'), zoom: clamp(f.zoom, 100, 300, 100), panX: clamp(f.panX, -100, 100, 0), panY: clamp(f.panY, -100, 100, 0), rotate: pick(f.rotate, [0, 90, 180, 270] as const, 0), tilt: clamp(f.tilt, -15, 15, 0), flipH: f.flipH === true, flipV: f.flipV === true, bg: pick(f.bg, ['blur', 'black'] as const, 'blur') },
    quality: { height: pick(q.height, [360, 480, 720, 1080] as const, 720), fps: pick(q.fps, [15, 24, 30, 60] as const, 30), profile: pick(q.profile, ['saver', 'balanced', 'high'] as const, 'balanced') },
    filter: typeof o.filter === 'string' && (o.filter === 'custom' || FILTERS.some((x) => x.id === o.filter)) ? o.filter : 'natural',
  }
}

const KEY = 'valmart-edit'
const load = (): Edit => { try { const r = localStorage.getItem(KEY); return r ? sanitizeEdit(JSON.parse(r)) : DEFAULT_EDIT } catch { return DEFAULT_EDIT } }
const save = (e: Edit) => { try { localStorage.setItem(KEY, JSON.stringify(e)) } catch { /* storage unavailable */ } }

interface Store {
  edit: Edit
  setColor: (p: Partial<Color>) => void
  setFrame: (p: Partial<Frame>) => void
  setQuality: (p: Partial<Quality>) => void
  applyFilter: (id: string) => void
  /** replaces the whole edit, for saved looks */
  replace: (e: Edit) => void
  resetColor: () => void
  resetFrame: () => void
  resetAll: () => void
}
export const useEdit = create<Store>((set, get) => {
  const put = (edit: Edit) => { const e = sanitizeEdit(edit); set({ edit: e }); save(e) }
  return {
    edit: load(),
    // moving a slider leaves the named filter: it is now a custom colour
    setColor: (p) => put({ ...get().edit, color: { ...get().edit.color, ...p }, filter: 'custom' }),
    setFrame: (p) => put({ ...get().edit, frame: { ...get().edit.frame, ...p } }),
    setQuality: (p) => put({ ...get().edit, quality: { ...get().edit.quality, ...p } }),
    applyFilter: (id) => { const f = FILTERS.find((x) => x.id === id); if (f) put({ ...get().edit, color: { ...DEFAULT_COLOR, ...f.color }, filter: id }) },
    replace: put,
    resetColor: () => put({ ...get().edit, color: DEFAULT_COLOR, filter: 'natural' }),
    resetFrame: () => put({ ...get().edit, frame: DEFAULT_FRAME }),
    resetAll: () => put(DEFAULT_EDIT),
  }
})

export const isDefaultColor = (c: Color) => (Object.keys(DEFAULT_COLOR) as (keyof Color)[]).every((k) => c[k] === DEFAULT_COLOR[k])
export const isDefaultFrame = (f: Frame) => (Object.keys(DEFAULT_FRAME) as (keyof Frame)[]).every((k) => f[k] === DEFAULT_FRAME[k])
export const isDefaultEdit = (e: Edit) => isDefaultColor(e.color) && isDefaultFrame(e.frame) && e.quality.height === 720 && e.quality.fps === 30 && e.quality.profile === 'balanced'

/** What a quality choice costs. A guide, not a promise: real bitrate depends on the picture. */
export function estimate(q: Quality) {
  const base = { 360: 0.7, 480: 1.1, 720: 2.5, 1080: 4.5 }[q.height]
  const fps = { 15: 0.7, 24: 0.9, 30: 1, 60: 1.6 }[q.fps]
  const prof = { saver: 0.7, balanced: 1, high: 1.35 }[q.profile]
  const mbps = Math.round(base * fps * prof * 10) / 10
  return { mbps, gbPerHour: Math.round((mbps * 3600) / 8 / 1000 * 100) / 100 }
}

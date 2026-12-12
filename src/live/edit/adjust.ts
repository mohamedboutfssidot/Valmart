// Picture edits the host can make while live: colour, framing and size, and delivery quality.
// Plain data, checked when read, so a damaged value in storage can never break a live.
import { create } from 'zustand'

export interface Color { exposure: number; contrast: number; highlights: number; shadows: number; fade: number; saturation: number; vibrance: number; temperature: number; tint: number; hue: number; shadowTone: number; highlightTone: number; sharpen: number; glow: number; vignette: number; grain: number }
export type Aspect = '16:9' | '9:16' | '1:1' | '4:5' | '4:3'
export interface Frame { aspect: Aspect; zoom: number; panX: number; panY: number; rotate: 0 | 90 | 180 | 270; tilt: number; flipH: boolean; flipV: boolean; bg: 'blur' | 'black' }
export interface Quality { height: 360 | 480 | 720 | 1080; fps: 15 | 24 | 30 | 60; profile: 'saver' | 'balanced' | 'high' }
export interface Edit { color: Color; frame: Frame; quality: Quality; filter: string; strength: number }

export const DEFAULT_COLOR: Color = { exposure: 0, contrast: 0, highlights: 0, shadows: 0, fade: 0, saturation: 0, vibrance: 0, temperature: 0, tint: 0, hue: 0, shadowTone: 0, highlightTone: 0, sharpen: 0, glow: 0, vignette: 0, grain: 0 }
export const DEFAULT_FRAME: Frame = { aspect: '16:9', zoom: 100, panX: 0, panY: 0, rotate: 0, tilt: 0, flipH: false, flipV: false, bg: 'blur' }
export const DEFAULT_QUALITY: Quality = { height: 720, fps: 30, profile: 'balanced' }
export const DEFAULT_EDIT: Edit = { color: DEFAULT_COLOR, frame: DEFAULT_FRAME, quality: DEFAULT_QUALITY, filter: 'natural', strength: 100 }

export const ASPECTS: { id: Aspect; label: string; use: string; ratio: number }[] = [
  { id: '16:9', label: 'Wide 16:9', use: 'Web and TV', ratio: 16 / 9 },
  { id: '9:16', label: 'Vertical 9:16', use: 'Phones, reels', ratio: 9 / 16 },
  { id: '1:1', label: 'Square 1:1', use: 'Feeds', ratio: 1 },
  { id: '4:5', label: 'Portrait 4:5', use: 'Feeds, stories', ratio: 4 / 5 },
  { id: '4:3', label: 'Classic 4:3', use: 'Old screens', ratio: 4 / 3 },
]
export const ratioOf = (a: Aspect) => ASPECTS.find((x) => x.id === a)?.ratio ?? 16 / 9

export type FilterGroup = 'Basic' | 'Warm' | 'Cool' | 'Film' | 'Mood' | 'Black and white' | 'Creative'
export const FILTER_GROUPS: FilterGroup[] = ['Basic', 'Warm', 'Cool', 'Film', 'Mood', 'Black and white', 'Creative']
/** Ready-made colour looks. Each is a starting point: the strength slider and the sliders still work after. */
export const FILTERS: { id: string; name: string; blurb: string; group: FilterGroup; color: Partial<Color> }[] = [
  { id: 'natural', name: 'Natural', blurb: 'No change.', group: 'Basic', color: {} },
  { id: 'clean', name: 'Crisp', blurb: 'Clear and sharp.', group: 'Basic', color: { contrast: 10, sharpen: 30, saturation: 6, vibrance: 10 } },
  { id: 'bright', name: 'Bright', blurb: 'Lifts a dim picture.', group: 'Basic', color: { exposure: 18, shadows: 20, contrast: 4 } },
  { id: 'vivid', name: 'Vivid', blurb: 'Rich colour for markets, food, nature.', group: 'Basic', color: { saturation: 28, vibrance: 20, contrast: 12, sharpen: 25 } },
  { id: 'soft', name: 'Soft', blurb: 'Gentle and calm.', group: 'Basic', color: { contrast: -14, saturation: -8, exposure: 8, glow: 14 } },
  { id: 'warm', name: 'Golden hour', blurb: 'Warm, soft light.', group: 'Warm', color: { temperature: 28, exposure: 6, saturation: 8, highlightTone: 18, vignette: 12 } },
  { id: 'sunset', name: 'Sunset', blurb: 'Orange sky, deep shadows.', group: 'Warm', color: { temperature: 40, tint: 8, saturation: 14, highlightTone: 30, shadows: 10, vignette: 18 } },
  { id: 'amber', name: 'Amber', blurb: 'Honey tones, a little faded.', group: 'Warm', color: { temperature: 55, saturation: -6, fade: 12, contrast: 6 } },
  { id: 'peach', name: 'Peach', blurb: 'Soft and flattering.', group: 'Warm', color: { temperature: 20, tint: 10, fade: 14, saturation: -4, exposure: 8 } },
  { id: 'cool', name: 'Fresh', blurb: 'Clean and cool.', group: 'Cool', color: { temperature: -24, contrast: 6, saturation: 4 } },
  { id: 'arctic', name: 'Arctic', blurb: 'Icy and bright.', group: 'Cool', color: { temperature: -45, contrast: 10, saturation: -10, exposure: 6, highlights: 10 } },
  { id: 'ocean', name: 'Ocean', blurb: 'Deep blues and teal shadows.', group: 'Cool', color: { temperature: -30, tint: -6, saturation: 18, shadowTone: -30 } },
  { id: 'mint', name: 'Mint', blurb: 'Light green-blue air.', group: 'Cool', color: { tint: -22, temperature: -8, saturation: 6, exposure: 6, fade: 8 } },
  { id: 'cinema', name: 'Cinema', blurb: 'Deep contrast, a little grain.', group: 'Film', color: { contrast: 24, saturation: -12, temperature: -8, vignette: 32, grain: 14 } },
  { id: 'tealorange', name: 'Teal and orange', blurb: 'The blockbuster look.', group: 'Film', color: { shadowTone: -45, highlightTone: 40, contrast: 14, saturation: 8 } },
  { id: 'vintage', name: 'Vintage', blurb: 'Faded, warm and grainy.', group: 'Film', color: { fade: 30, temperature: 18, saturation: -20, grain: 18, vignette: 22 } },
  { id: 'kodak', name: 'Old film', blurb: 'Warm negative film.', group: 'Film', color: { temperature: 14, saturation: 12, contrast: 8, fade: 8, grain: 10 } },
  { id: 'night', name: 'Night boost', blurb: 'Lifts dark streets without noise.', group: 'Mood', color: { exposure: 28, shadows: 24, contrast: -6, saturation: 12, temperature: -10, sharpen: 18 } },
  { id: 'moody', name: 'Moody', blurb: 'Dark, muted and serious.', group: 'Mood', color: { exposure: -10, contrast: 20, saturation: -14, shadows: -20, vignette: 30 } },
  { id: 'dream', name: 'Dream', blurb: 'Hazy glow.', group: 'Mood', color: { glow: 45, fade: 18, saturation: 8, exposure: 8, contrast: -8 } },
  { id: 'dramatic', name: 'Dramatic', blurb: 'Strong contrast, deep edges.', group: 'Mood', color: { contrast: 40, highlights: -20, shadows: -18, saturation: 10, vignette: 26 } },
  { id: 'hdr', name: 'HDR', blurb: 'Detail in bright and dark areas.', group: 'Mood', color: { highlights: -35, shadows: 35, contrast: 18, saturation: 18, sharpen: 40 } },
  { id: 'faded', name: 'Faded', blurb: 'Washed out, relaxed.', group: 'Mood', color: { fade: 40, contrast: -10, saturation: -14 } },
  { id: 'mono', name: 'Black and white', blurb: 'Classic, timeless.', group: 'Black and white', color: { saturation: -100, contrast: 16, vignette: 18, grain: 10 } },
  { id: 'silver', name: 'Silver', blurb: 'Light, airy grey.', group: 'Black and white', color: { saturation: -100, exposure: 10, contrast: -4, fade: 10 } },
  { id: 'noir', name: 'Noir', blurb: 'Hard contrast, dark edges.', group: 'Black and white', color: { saturation: -100, contrast: 40, vignette: 40, grain: 14, exposure: -6 } },
  { id: 'neon', name: 'Neon', blurb: 'Glowing colour for nights out.', group: 'Creative', color: { saturation: 50, vibrance: 20, contrast: 22, hue: -12, glow: 30, shadowTone: -30, highlightTone: 20 } },
  { id: 'cyber', name: 'Cyber', blurb: 'Blue and magenta city.', group: 'Creative', color: { hue: 25, saturation: 30, shadowTone: -40, highlightTone: 30, contrast: 16 } },
  { id: 'pastel', name: 'Pastel', blurb: 'Light and sweet.', group: 'Creative', color: { saturation: -18, exposure: 14, fade: 24, contrast: -12, glow: 12 } },
]
/** A filter at a given strength (0 to 100): every slider of the filter is scaled. */
export const filterColor = (id: string, strength: number): Color => {
  const f = FILTERS.find((x) => x.id === id)
  const k = Math.min(100, Math.max(0, strength)) / 100
  const o = { ...DEFAULT_COLOR }
  if (f) for (const key of Object.keys(f.color) as (keyof Color)[]) o[key] = Math.round((f.color[key] ?? 0) * k)
  return o
}
/** Which look suits which kind of live. Used by "Apply suggested set-up". */
export const SUGGESTED: Record<string, string> = { 'Night Exploration': 'night', 'Nightlife & Music': 'vivid', 'Street Food Market': 'warm', 'Kitchen & Restaurant': 'warm', 'Wildlife & Safari': 'vivid', 'Horror': 'cinema', 'Haunted & Abandoned': 'night', 'Art & Museums': 'soft', 'Travel Guide': 'warm' }

/** Allowed range of every colour slider. */
export const RANGE: Record<keyof Color, [number, number]> = { exposure: [-100, 100], contrast: [-100, 100], highlights: [-100, 100], shadows: [-100, 100], fade: [0, 100], saturation: [-100, 100], vibrance: [-100, 100], temperature: [-100, 100], tint: [-100, 100], hue: [-180, 180], shadowTone: [-100, 100], highlightTone: [-100, 100], sharpen: [0, 100], glow: [0, 100], vignette: [0, 100], grain: [0, 100] }
const clamp = (v: unknown, a: number, b: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d)
const pick = <T,>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d)

export function sanitizeEdit(j: unknown): Edit {
  const o = (j && typeof j === 'object' ? j : {}) as { color?: Record<string, unknown>; frame?: Record<string, unknown>; quality?: Record<string, unknown>; filter?: unknown; strength?: unknown }
  const c = o.color ?? {}, f = o.frame ?? {}, q = o.quality ?? {}
  return {
    color: Object.fromEntries((Object.keys(DEFAULT_COLOR) as (keyof Color)[]).map((k) => [k, clamp(c[k], RANGE[k][0], RANGE[k][1], 0)])) as unknown as Color,
    frame: { aspect: pick(f.aspect, ['16:9', '9:16', '1:1', '4:5', '4:3'] as Aspect[], '16:9'), zoom: clamp(f.zoom, 100, 300, 100), panX: clamp(f.panX, -100, 100, 0), panY: clamp(f.panY, -100, 100, 0), rotate: pick(f.rotate, [0, 90, 180, 270] as const, 0), tilt: clamp(f.tilt, -15, 15, 0), flipH: f.flipH === true, flipV: f.flipV === true, bg: pick(f.bg, ['blur', 'black'] as const, 'blur') },
    quality: { height: pick(q.height, [360, 480, 720, 1080] as const, 720), fps: pick(q.fps, [15, 24, 30, 60] as const, 30), profile: pick(q.profile, ['saver', 'balanced', 'high'] as const, 'balanced') },
    filter: typeof o.filter === 'string' && (o.filter === 'custom' || FILTERS.some((x) => x.id === o.filter)) ? o.filter : 'natural',
    strength: clamp(o.strength, 0, 100, 100),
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
  applyFilter: (id: string, strength?: number) => void
  setStrength: (s: number) => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
  resetGroup: (keys: (keyof Color)[]) => void
  /** replaces the whole edit, for saved looks */
  replace: (e: Edit) => void
  resetColor: () => void
  resetFrame: () => void
  resetAll: () => void
}
export const useEdit = create<Store>((set, get) => {
  let past: Edit[] = [], future: Edit[] = [], lastPush = 0
  const flags = () => ({ canUndo: past.length > 0, canRedo: future.length > 0 })
  const put = (edit: Edit) => {
    const e = sanitizeEdit(edit)
    // a slider drag makes many changes: keep one undo step per burst
    const now = Date.now()
    if (now - lastPush > 700) { past = [...past.slice(-39), get().edit]; lastPush = now }
    future = []
    set({ edit: e, ...flags() }); save(e)
  }
  const jump = (e: Edit) => { set({ edit: e, ...flags() }); save(e); lastPush = 0 }
  return {
    edit: load(), canUndo: false, canRedo: false,
    // moving a slider leaves the named filter: it is now a custom colour
    setColor: (p) => put({ ...get().edit, color: { ...get().edit.color, ...p }, filter: 'custom' }),
    setFrame: (p) => put({ ...get().edit, frame: { ...get().edit.frame, ...p } }),
    setQuality: (p) => put({ ...get().edit, quality: { ...get().edit.quality, ...p } }),
    applyFilter: (id, strength = 100) => { if (FILTERS.some((x) => x.id === id)) put({ ...get().edit, color: filterColor(id, strength), filter: id, strength }) },
    setStrength: (st) => { const e = get().edit; if (e.filter !== 'custom' && e.filter !== 'natural') put({ ...e, color: filterColor(e.filter, st), strength: st }) },
    replace: put,
    resetColor: () => put({ ...get().edit, color: DEFAULT_COLOR, filter: 'natural', strength: 100 }),
    resetGroup: (keys) => { const c = { ...get().edit.color }; keys.forEach((k) => { c[k] = 0 }); put({ ...get().edit, color: c, filter: 'custom' }) },
    resetFrame: () => put({ ...get().edit, frame: DEFAULT_FRAME }),
    resetAll: () => put(DEFAULT_EDIT),
    undo: () => { const p = past.pop(); if (!p) return; future = [...future, get().edit]; jump(p) },
    redo: () => { const n = future.pop(); if (!n) return; past = [...past, get().edit]; jump(n) },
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

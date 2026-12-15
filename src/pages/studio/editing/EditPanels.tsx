import { useEffect, useRef, useState } from 'react'
import { Heart, Plus, X, ArrowClockwise, ArrowCounterClockwise, ArrowsClockwise, CaretDown, FlipHorizontal, FlipVertical, MagicWand, ArrowsOutCardinal } from '@phosphor-icons/react'
import { ASPECTS, DEFAULT_COLOR, FILTERS, FILTER_GROUPS, estimate, ratioOf, useEdit, type Color, type Aspect, type FilterGroup } from '../../../live/edit/adjust'
import type { Studio } from '../../../live/preview/useStudio'
import { PACKS, applyPack, packFor, getDefaults, setDefault, hostMaxHeight, type Pack } from '../../../live/edit/packs'
import { useDemo } from '../../../store'
import { Link } from 'react-router-dom'
import { useOverlay, MAX_LOOKS } from '../../../live/overlay/templates'
import type { Category } from '../../../data/mock'

const sel = 'w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px] font-normal focus:border-sky focus:outline-none'
const card = 'rounded-card border border-line bg-ink-800 p-5'
const chip = (on: boolean) => `rounded-pill border px-3.5 py-1.5 text-sm font-semibold ${on ? 'border-sun bg-sun/15' : 'border-line text-fg-muted hover:border-sky'}`

export function Slider({ label, value, min, max, onChange, def = 0, unit = '', id }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; def?: number; unit?: string; id: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <button type="button" onClick={() => onChange(def)} disabled={value === def} aria-label={`Reset ${label}`} className="text-xs tabular-nums text-fg-muted enabled:hover:text-sun disabled:opacity-100" data-testid={`${id}-value`}>{value > 0 && min < 0 ? '+' : ''}{value}{unit}</button>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} onDoubleClick={() => onChange(def)} className="col-span-2 w-full accent-[var(--sun)]" data-testid={id} />
    </div>
  )
}

const Head = ({ title, sub, action }: { title: string; sub: string; action?: React.ReactNode }) => (
  <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-semibold">{title}</h2><p className="text-sm text-fg-muted">{sub}</p></div>{action}</div>
)

/** A still picture (one frame of your live) with one look applied. It does not play. */
function Thumb({ studio, color, label, on, onPick, testid, badge }: { studio: Studio; color: Partial<Color>; label: string; on: boolean; onPick: () => void; testid: string; badge?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (ref.current) studio.thumb(ref.current, { ...DEFAULT_COLOR, ...color })
  }, [studio.thumb, studio.sampleN, color]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onPick} data-testid={testid} className={`flex flex-col gap-1.5 rounded-xl border p-1.5 text-left ${on ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
      <canvas ref={ref} width={160} height={90} className="aspect-video w-full rounded-lg" aria-hidden="true" />
      <span className="flex items-center justify-between gap-2 px-1 pb-0.5 text-sm font-semibold">{label}{badge && <span className="rounded-pill bg-sun/20 px-2 py-0.5 text-[11px] font-semibold text-sun-soft">{badge}</span>}</span>
    </button>
  )
}

const LKEY = 'valmart-liked-filters'
const readLiked = (): string[] => { try { return JSON.parse(localStorage.getItem(LKEY) || '[]') as string[] } catch { return [] } }
function useLiked() {
  const [liked, setLiked] = useState<string[]>(readLiked)
  const toggle = (id: string) => { const n = liked.includes(id) ? liked.filter((x) => x !== id) : [...liked, id]; setLiked(n); try { localStorage.setItem(LKEY, JSON.stringify(n)) } catch { /* private mode */ } }
  return { liked, toggle }
}
const corner = 'absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-transform hover:scale-110 active:scale-90'

/** Saved: your own looks, the filters you liked, and a few starters. Pictures first, almost no words. */
export function SavedPanel({ studio }: { studio: Studio }) {
  const ov = useOverlay()
  const { liked } = useLiked()
  const { applyFilter } = useEdit()
  const [name, setName] = useState('')
  const [done, setDone] = useState<string | null>(null)
  const save = () => { if (!name.trim() || ov.looks.length >= MAX_LOOKS) return; ov.saveLook(name); setName('') }
  return (
    <section className="flex flex-col gap-5" aria-labelledby="h-packs" data-testid="packs">
      <h2 className="text-xl font-semibold" id="h-packs">Saved</h2>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); save() }}>
        <input className="min-w-0 flex-1 rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px] placeholder:text-fg-muted focus:border-sky focus:outline-none" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Save this look as…" aria-label="Look name" data-testid="look-name" />
        <button type="submit" disabled={!name.trim() || ov.looks.length >= MAX_LOOKS} data-testid="look-save" className="flex items-center gap-1.5 rounded-pill bg-sun px-4 py-2 text-sm font-bold text-ink-950 transition-transform active:scale-95 disabled:bg-ink-700 disabled:text-fg-muted"><Plus size={14} weight="bold" aria-hidden="true" />Save</button>
      </form>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">My looks <span className="font-normal text-fg-muted">{ov.looks.length}/{MAX_LOOKS}</span></h3>
        {ov.looks.length === 0 ? <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-sm text-fg-muted">Nothing saved yet</p> : (
          <ul className="grid grid-cols-2 gap-2" data-testid="look-list">
            {ov.looks.map((l, i) => (
              <li key={l.id} className="relative">
                <Thumb studio={studio} color={l.edit?.color ?? {}} label={`${i + 1} · ${l.name}`} on={done === l.id} onPick={() => { ov.applyLook(l.id); setDone(l.id) }} testid={`look-${l.id}`} />
                <button type="button" onClick={() => ov.removeLook(l.id)} aria-label={`Delete ${l.name}`} className={corner}><X size={13} weight="bold" aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold"><Heart size={14} weight="fill" className="text-sun" aria-hidden="true" />Liked filters</h3>
        {liked.length === 0 ? <p className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-sm text-fg-muted">Tap the heart on a filter</p> : (
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Liked filters">
            {liked.map((id) => FILTERS.find((f) => f.id === id)).filter(Boolean).map((f) => <Thumb key={f!.id} studio={studio} color={f!.color} label={f!.name} on={false} onPick={() => applyFilter(f!.id)} testid={`liked-${f!.id}`} />)}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">Starters</h3>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Starters">
          {PACKS.map((p) => <Thumb key={p.id} studio={studio} color={FILTERS.find((x) => x.id === p.filter)?.color ?? {}} label={p.name} on={done === p.id} onPick={() => { applyPack(p); setDone(p.id) }} testid={`pack-apply-${p.id}`} />)}
        </div>
      </div>
    </section>
  )
}

export function FiltersPanel({ studio, suggested }: { studio: Studio; suggested?: string }) {
  const { edit, applyFilter, setStrength } = useEdit()
  const [group, setGroup] = useState<FilterGroup | 'All'>('All')
  const liked = useLiked()
  const cur = FILTERS.find((f) => f.id === edit.filter)
  const list = FILTERS.filter((f) => group === 'All' || f.group === group)
  const named = edit.filter !== 'custom' && edit.filter !== 'natural'
  return (
    <section className="flex flex-col gap-4" aria-labelledby="h-filters">
      <Head title="Filters" sub={edit.filter === 'custom' ? 'Custom' : cur?.name ?? 'Natural'}
        action={<button type="button" onClick={() => studio.newSample()} data-testid="new-sample" className="flex items-center gap-1.5 rounded-pill border border-line px-3 py-1.5 text-xs font-semibold hover:border-sky"><ArrowsClockwise size={14} weight="bold" aria-hidden="true" />New sample</button>} />
      <div className={`${card} flex flex-col gap-2 ${named ? '' : 'opacity-60'}`}>
        <Slider id="filter-strength" label={`Strength${named ? ` of ${cur?.name}` : ''}`} value={named ? edit.strength : 100} min={0} max={100} onChange={(v) => { if (named) setStrength(v) }} />
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter families">
        {(['All', ...FILTER_GROUPS] as const).map((g) => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} data-testid={`fgroup-${g.replace(/\s+/g, '-').toLowerCase()}`} className={`rounded-pill border px-3 py-1 text-xs font-semibold ${group === g ? 'border-sun bg-sun/15' : 'border-line text-fg-muted hover:border-sky'}`}>{g}</button>)}
      </div>
      <div role="radiogroup" aria-label="Filter" className="grid grid-cols-3 gap-2">
        {list.map((f) => <div key={f.id} className="relative"><Thumb studio={studio} color={f.color} label={f.name} on={edit.filter === f.id} onPick={() => applyFilter(f.id)} testid={`filter-${f.id}`} /><button type="button" onClick={() => liked.toggle(f.id)} aria-pressed={liked.liked.includes(f.id)} aria-label={`Like ${f.name}`} data-testid={`like-${f.id}`} className={corner}><Heart size={14} weight={liked.liked.includes(f.id) ? 'fill' : 'regular'} className={liked.liked.includes(f.id) ? 'text-sun' : ''} aria-hidden="true" /></button></div>)}
      </div>
    </section>
  )
}

export function Histogram({ bins }: { bins: number[] }) {
  return (
    <svg viewBox="0 0 64 24" className="h-20 w-full rounded-lg border border-line bg-ink-900" role="img" aria-label="Brightness of the picture, dark on the left, bright on the right" data-testid="histogram" preserveAspectRatio="none">
      {bins.map((b, i) => <rect key={i} x={i * 2} y={24 - b * 22} width="1.6" height={b * 22} fill="#fa8f1c" opacity=".85" />)}
    </svg>
  )
}

type Row = { k: keyof Color; label: string; min: number; max: number }
const GROUPS: { title: string; hint: string; rows: Row[] }[] = [
  { title: 'Light', hint: 'How bright and how deep', rows: [{ k: 'exposure', label: 'Exposure', min: -100, max: 100 }, { k: 'contrast', label: 'Contrast', min: -100, max: 100 }, { k: 'highlights', label: 'Highlights (bright areas)', min: -100, max: 100 }, { k: 'shadows', label: 'Shadows (dark areas)', min: -100, max: 100 }, { k: 'fade', label: 'Fade (lifted blacks)', min: 0, max: 100 }] },
  { title: 'Colour', hint: 'How colourful and how warm', rows: [{ k: 'saturation', label: 'Saturation', min: -100, max: 100 }, { k: 'vibrance', label: 'Vibrance (protects skin)', min: -100, max: 100 }, { k: 'temperature', label: 'Temperature (cool to warm)', min: -100, max: 100 }, { k: 'tint', label: 'Tint (green to pink)', min: -100, max: 100 }, { k: 'hue', label: 'Hue shift', min: -180, max: 180 }] },
  { title: 'Tone', hint: 'Colour of the dark and bright areas', rows: [{ k: 'shadowTone', label: 'Shadow tone (teal to orange)', min: -100, max: 100 }, { k: 'highlightTone', label: 'Highlight tone (blue to gold)', min: -100, max: 100 }] },
  { title: 'Finish', hint: 'Detail and texture', rows: [{ k: 'sharpen', label: 'Sharpen', min: 0, max: 100 }, { k: 'glow', label: 'Glow (soft bloom)', min: 0, max: 100 }, { k: 'vignette', label: 'Vignette', min: 0, max: 100 }, { k: 'grain', label: 'Film grain', min: 0, max: 100 }] },
]

export function ColourPanel({ studio }: { studio: Studio }) {
  const { edit, setColor, resetColor, resetGroup } = useEdit()
  const c = edit.color
  const fix = () => { const f = studio.analyse(); if (f) setColor(f) }
  return (
    <section className="flex flex-col gap-4" aria-labelledby="h-colour">
      <Head title="Colour" sub="Four groups, from light to finish. Double-click a slider to reset it."
        action={<div className="flex gap-2"><button type="button" onClick={fix} data-testid="auto-fix" className="flex items-center gap-1.5 rounded-pill bg-sun px-3.5 py-1.5 text-sm font-bold text-ink-950"><MagicWand size={15} weight="bold" aria-hidden="true" />Auto fix</button>
          <button type="button" onClick={resetColor} data-testid="reset-colour" className="flex items-center gap-1.5 rounded-pill border border-line px-3.5 py-1.5 text-sm font-semibold hover:border-sky"><ArrowCounterClockwise size={15} weight="bold" aria-hidden="true" />Reset</button></div>} />
      <div className="flex flex-col gap-1.5"><Histogram bins={studio.stats.hist.length ? studio.stats.hist : new Array(32).fill(0)} /><p className="text-xs text-fg-muted">Brightness: dark on the left, bright on the right.</p></div>
      {GROUPS.map((g, i) => {
        const touched = g.rows.some((r) => c[r.k] !== 0)
        return (
          <details key={g.title} open={i < 2} className="group rounded-xl border border-line bg-ink-800" data-testid={`cgroup-${g.title.toLowerCase()}`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5">
              <span><span className="flex items-center gap-2 text-sm font-semibold">{g.title}{touched && <span className="h-1.5 w-1.5 rounded-full bg-sun" aria-label="Changed" />}</span><span className="text-xs text-fg-muted">{g.hint}</span></span>
              <span className="flex items-center gap-2">{touched && <button type="button" onClick={(e) => { e.preventDefault(); resetGroup(g.rows.map((r) => r.k)) }} className="rounded-pill border border-line px-2 py-0.5 text-[11px] font-semibold text-fg-muted hover:border-sky">Reset</button>}<CaretDown size={16} className="transition-transform group-open:rotate-180" aria-hidden="true" /></span>
            </summary>
            <div className="flex flex-col gap-4 border-t border-line p-3">
              {g.rows.map((r) => <Slider key={r.k} id={`col-${r.k}`} label={r.label} value={c[r.k]} min={r.min} max={r.max} onChange={(v) => setColor({ [r.k]: v })} />)}
            </div>
          </details>
        )
      })}
      <p className="text-xs text-fg-muted">Auto fix reads the picture now and suggests exposure, contrast and warmth. It is a starting point.</p>
    </section>
  )
}

function AspectShape({ a, on }: { a: Aspect; on: boolean }) {
  const r = ratioOf(a), w = r >= 1 ? 30 : 30 * r, h = r >= 1 ? 30 / r : 30
  return <span className="grid h-9 w-9 place-items-center" aria-hidden="true"><span className={`block rounded-sm border-2 ${on ? 'border-sun bg-sun/25' : 'border-fg-muted'}`} style={{ width: w, height: h }} /></span>
}

export function FramePanel() {
  const { edit, setFrame, resetFrame } = useEdit()
  const f = edit.frame
  return (
    <section className="flex flex-col gap-5" aria-labelledby="h-frame">
      <Head title="Frame and size" sub="Shape of the picture, crop, zoom and turn. What you publish follows this shape." action={<button type="button" onClick={resetFrame} className="flex items-center gap-1.5 rounded-pill border border-line px-4 py-2 text-sm font-semibold hover:border-sky"><ArrowCounterClockwise size={15} weight="bold" aria-hidden="true" />Reset framing</button>} />
      <div role="radiogroup" aria-label="Shape" className="grid grid-cols-2 gap-2">
        {ASPECTS.map((a) => (
          <button key={a.id} type="button" role="radio" aria-checked={f.aspect === a.id} onClick={() => setFrame({ aspect: a.id })} data-testid={`aspect-${a.id.replace(':', 'x')}`} className={`flex items-center gap-2 rounded-xl border p-2 text-left ${f.aspect === a.id ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
            <AspectShape a={a.id} on={f.aspect === a.id} /><span><span className="block text-sm font-semibold">{a.label}</span><span className="block text-xs text-fg-muted">{a.use}</span></span>
          </button>
        ))}
      </div>
      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 !grid-cols-1">
        <Slider id="fr-zoom" label="Zoom" value={f.zoom} min={100} max={300} def={100} unit="%" onChange={(v) => setFrame({ zoom: v })} />
        <Slider id="fr-tilt" label="Straighten" value={f.tilt} min={-15} max={15} unit="°" onChange={(v) => setFrame({ tilt: v })} />
        <Slider id="fr-panx" label="Move left or right" value={f.panX} min={-100} max={100} onChange={(v) => setFrame({ panX: v })} />
        <Slider id="fr-pany" label="Move up or down" value={f.panY} min={-100} max={100} onChange={(v) => setFrame({ panY: v })} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setFrame({ rotate: ((f.rotate + 270) % 360) as 0 | 90 | 180 | 270 })} className={chip(false)} data-testid="rot-left"><ArrowCounterClockwise size={14} weight="bold" className="mr-1 inline" aria-hidden="true" />Turn left</button>
        <button type="button" onClick={() => setFrame({ rotate: ((f.rotate + 90) % 360) as 0 | 90 | 180 | 270 })} className={chip(false)} data-testid="rot-right"><ArrowClockwise size={14} weight="bold" className="mr-1 inline" aria-hidden="true" />Turn right</button>
        <button type="button" aria-pressed={f.flipH} onClick={() => setFrame({ flipH: !f.flipH })} className={chip(f.flipH)}><FlipHorizontal size={14} weight="bold" className="mr-1 inline" aria-hidden="true" />Mirror</button>
        <button type="button" aria-pressed={f.flipV} onClick={() => setFrame({ flipV: !f.flipV })} className={chip(f.flipV)}><FlipVertical size={14} weight="bold" className="mr-1 inline" aria-hidden="true" />Flip</button>
        <button type="button" onClick={() => setFrame({ panX: 0, panY: 0, zoom: 100, tilt: 0 })} className={chip(false)}><ArrowsOutCardinal size={14} weight="bold" className="mr-1 inline" aria-hidden="true" />Centre</button>
        <span className="text-xs text-fg-muted">Turn: {f.rotate}°</span>
      </div>
      {f.aspect !== '16:9' && (
        <div role="radiogroup" aria-label="Around the picture" className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold">Around the picture</span>
          {([['blur', 'Blurred picture'], ['black', 'Black']] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={f.bg === k} onClick={() => setFrame({ bg: k })} className={chip(f.bg === k)}>{l}</button>)}
          <span className="text-xs text-fg-muted">Seen on wide screens only. Phones show the full {f.aspect} picture.</span></div>
      )}
    </section>
  )
}

const RES = [{ v: 360, l: '360p', s: 'Very small' }, { v: 480, l: '480p', s: 'Small' }, { v: 720, l: '720p HD', s: 'Good for most' }, { v: 1080, l: '1080p Full HD', s: 'Best, needs fast upload' }] as const
const FPS = [{ v: 15, l: '15', s: 'Saves data' }, { v: 24, l: '24', s: 'Film look' }, { v: 30, l: '30', s: 'Smooth' }, { v: 60, l: '60', s: 'Sport, action' }] as const

export function QualityPanel() {
  const { edit, setQuality } = useEdit()
  const plan = useDemo((d) => d.plan)
  const max = hostMaxHeight(plan)
  const q = edit.quality
  const est = estimate(q)
  const conn = (navigator as unknown as { connection?: { downlink?: number } }).connection
  const down = conn?.downlink
  const tight = down !== undefined && est.mbps * 1.5 > down
  const presets: { id: string; l: string; h: 360 | 480 | 720 | 1080; f: 15 | 24 | 30 | 60 }[] = [{ id: 'data', l: 'Mobile data', h: 480, f: 24 }, { id: 'wifi', l: 'Home Wi-Fi', h: 720, f: 30 }, { id: 'event', l: 'Event, best look', h: 1080, f: 30 }]
  return (
    <section className="flex flex-col gap-5" aria-labelledby="h-quality">
      <Head title="Quality and data" sub="Picture size and smoothness. Lower numbers use less data and are steadier on weak connections." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick set-ups">{presets.map((p) => <button key={p.id} type="button" onClick={() => setQuality({ height: Math.min(p.h, max) as 360 | 480 | 720 | 1080, fps: p.f })} className={`${chip(q.height === Math.min(p.h, max) && q.fps === p.f)} transition-transform active:scale-95`} data-testid={`qpreset-${p.id}`}>{p.l}{p.h > max && <span className="ml-1.5 rounded-pill bg-sun/20 px-1.5 text-[10px] text-sun-soft">Plus</span>}</button>)}</div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">Size
          <select value={q.height} onChange={(e) => setQuality({ height: Number(e.target.value) as 360 | 480 | 720 | 1080 })} data-testid="res-select" className={sel}>
            {RES.map((r) => <option key={r.v} value={r.v} disabled={r.v > max}>{r.l} · {r.v > max ? 'Plus' : r.s}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-sm font-semibold">Frames per second
          <select value={q.fps} onChange={(e) => setQuality({ fps: Number(e.target.value) as 15 | 24 | 30 | 60 })} data-testid="fps-select" className={sel}>
            {FPS.map((r) => <option key={r.v} value={r.v}>{r.l} fps · {r.s}</option>)}</select></label>
      </div>
      {max < 1080 && <p className="flex flex-wrap items-center gap-2 rounded-xl border border-sun/40 bg-sun/10 px-3 py-2 text-xs" data-testid="plan-limit">Your Free plan sends up to 720p. <Link to="/pricing" className="font-bold text-sun-soft underline">See Plus for Full HD</Link></p>}
      <div className={`${card} grid gap-4`} data-testid="estimate">
        <div><p className="text-2xl font-bold tabular-nums">≈ {est.mbps} Mbps</p><p className="text-xs text-fg-muted">Upload you need while live</p></div>
        <div><p className="text-2xl font-bold tabular-nums">≈ {est.gbPerHour} GB</p><p className="text-xs text-fg-muted">Data per viewer, per hour</p></div>
        <div><p className="text-sm font-semibold">{down === undefined ? 'Connection not shown by this browser' : `Your connection: about ${down} Mbps down`}</p><p className="text-xs text-fg-muted">{tight ? 'This looks high for your connection. Try a lower size.' : 'Upload is often lower than download. Test before you go live.'}</p></div>
      </div>
      <p className="text-xs text-fg-muted">The studio shows a lower size as a softer picture. When you go live from this browser, the picture is sent at the size and frame rate chosen here, never above what the camera gives. Figures are a guide: real data use depends on the scene.</p>
    </section>
  )
}

const KEYS: [string, string][] = [['Ctrl Z', 'Undo the last edit'], ['Ctrl Shift Z', 'Redo'], ['T', 'Template on or off'], ['G', 'Guides on or off'], ['Hold C', 'Compare with the original'], ['1 to 6', 'Switch to a saved look'], ['Esc', 'Close the open tool']]
export function ShortcutsPanel() {
  return (
    <section className="flex flex-col gap-4" aria-labelledby="h-keys">
      <Head title="Shortcuts" sub="Work without the mouse when every second counts." />
      <dl className="grid gap-2 sm:grid-cols-2 !grid-cols-1">{KEYS.map(([k, d]) => <div key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2"><dt><kbd className="rounded-md border border-line px-2 py-0.5 text-xs font-semibold">{k}</kbd></dt><dd className="text-sm text-fg-muted">{d}</dd></div>)}</dl>
    </section>
  )
}

/** Ready-made set-ups: filter, shape, quality and template in one tap. */
export function PacksPanel({ studio, cat }: { studio: Studio; cat: Category }) {
  const mine = packFor(cat)
  const rest = PACKS.filter((p) => !mine.includes(p))
  const [done, setDone] = useState<string | null>(null)
  const [defs, setDefs] = useState(getDefaults)
  const fav = defs[cat]
  const favPack = PACKS.find((p) => p.id === fav)
  const toggleFav = (id: string) => { setDefault(cat, fav === id ? null : id); setDefs(getDefaults()) }
  const row = (p: Pack, star: boolean) => {
    const f = FILTERS.find((x) => x.id === p.filter)
    return (
      <li key={p.id} className="flex items-stretch gap-3 rounded-xl border border-line p-2" data-testid={`pack-${p.id}`}>
        <div className="w-28 shrink-0"><Thumb studio={studio} color={f?.color ?? {}} label="" on={done === p.id} onPick={() => { applyPack(p); setDone(p.id) }} testid={`pack-apply-${p.id}`} /></div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">{p.name}{star && <span className="rounded-pill bg-sun/20 px-2 py-0.5 text-[11px] text-sun-soft">Best for {cat}</span>}{fav === p.id && <span className="pop-in rounded-pill bg-sky/20 px-2 py-0.5 text-[11px] text-sky">Your default</span>}</p>
          <p className="text-xs text-fg-muted">{p.blurb}</p>
          <p className="flex flex-wrap gap-1">{[f?.name ?? 'Natural', p.aspect, `${p.height}p · ${p.fps} fps`, allName(p.template)].map((t) => <span key={t} className="rounded-pill border border-line px-2 py-0.5 text-[11px] font-semibold text-fg-muted">{t}</span>)}</p>
          <button type="button" onClick={() => { applyPack(p); setDone(p.id) }} className="mt-1 self-start rounded-pill bg-sun px-3 py-1 text-xs font-bold text-ink-950">{done === p.id ? 'Applied' : 'Apply'}</button>
          <button type="button" onClick={() => toggleFav(p.id)} aria-pressed={fav === p.id} data-testid={`pack-fav-${p.id}`} className="self-start text-[11px] font-semibold text-fg-muted underline-offset-2 hover:text-fg hover:underline">{fav === p.id ? 'Remove as default' : `Make default for ${cat}`}</button>
        </div>
      </li>
    )
  }
  return (
    <section className="flex flex-col gap-4" aria-labelledby="h-packs" data-testid="packs">
      <Head title="Recommended set-ups" sub="One tap sets the filter, shape, quality and template. You can change each part after." />
      {favPack && <button type="button" onClick={() => { applyPack(favPack); setDone(favPack.id) }} data-testid="use-default" className="pop-in flex items-center justify-between gap-3 rounded-xl border border-sky/50 bg-sky/10 px-3.5 py-2.5 text-left text-sm font-semibold transition-transform active:scale-[.98]"><span>Use my default for {cat}<span className="block text-xs font-normal text-fg-muted">{favPack.name}</span></span><span className="rounded-pill bg-sky px-3 py-1 text-xs font-bold text-ink-950">Apply</span></button>}
      {mine.length > 0 && (<div className="flex flex-col gap-2"><h3 className="text-sm font-semibold">For {cat}</h3><ul className="flex flex-col gap-2">{mine.map((p) => row(p, true))}</ul></div>)}
      <div className="flex flex-col gap-2"><h3 className="text-sm font-semibold">{mine.length ? 'More set-ups' : 'All set-ups'}</h3><ul className="flex flex-col gap-2">{rest.map((p) => row(p, false))}</ul></div>
    </section>
  )
}
const allName = (id: string) => ({ clean: 'Clean', explorer: 'Explorer', report: 'Report', glass: 'Glass', edge: 'Edge', safe: 'No graphics' } as Record<string, string>)[id] ?? id

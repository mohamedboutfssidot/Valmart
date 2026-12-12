import { useEffect, useRef, useState } from 'react'
import { ArrowClockwise, ArrowCounterClockwise, FlipHorizontal, FlipVertical, MagicWand, ArrowsOutCardinal } from '@phosphor-icons/react'
import { ASPECTS, DEFAULT_COLOR, FILTERS, estimate, ratioOf, useEdit, type Color, type Aspect } from '../../../live/edit/adjust'
import type { Studio } from '../../../live/preview/StudioView'
import { PACKS, applyPack, packDelay, packFor, type Pack } from '../../../live/edit/packs'
import { fmtDelay, delayFloor } from '../../../live/delay'
import type { Category } from '../../../data/mock'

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

/** A small picture of your live with one look applied. */
function Thumb({ studio, color, label, on, onPick, testid, badge }: { studio: Studio; color: Partial<Color>; label: string; on: boolean; onPick: () => void; testid: string; badge?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const draw = () => { if (ref.current) studio.thumb(ref.current, { ...DEFAULT_COLOR, ...color }) }
    draw(); const t = window.setInterval(draw, 1200)
    return () => window.clearInterval(t)
  }, [studio, color])
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onPick} data-testid={testid} className={`flex flex-col gap-1.5 rounded-xl border p-1.5 text-left ${on ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
      <canvas ref={ref} width={160} height={90} className="aspect-video w-full rounded-lg" aria-hidden="true" />
      <span className="flex items-center justify-between gap-2 px-1 pb-0.5 text-sm font-semibold">{label}{badge && <span className="rounded-pill bg-sun/20 px-2 py-0.5 text-[11px] font-semibold text-sun-soft">{badge}</span>}</span>
    </button>
  )
}

export function FiltersPanel({ studio, suggested }: { studio: Studio; suggested?: string }) {
  const { edit, applyFilter } = useEdit()
  const cur = FILTERS.find((f) => f.id === edit.filter)
  return (
    <section className="flex flex-col gap-4" aria-labelledby="h-filters">
      <Head title="Filters" sub={edit.filter === 'custom' ? 'Custom colour. Pick a filter to start over, or fine-tune in Colour.' : `${cur?.name ?? 'Natural'}: ${cur?.blurb ?? ''}`} />
      <div role="radiogroup" aria-label="Filter" className="grid grid-cols-2 gap-3 md:grid-cols-4 min-[1280px]:!grid-cols-2">
        {FILTERS.map((f) => <Thumb key={f.id} studio={studio} color={f.color} label={f.name} on={edit.filter === f.id} onPick={() => applyFilter(f.id)} testid={`filter-${f.id}`} badge={suggested === f.id ? 'Suggested' : undefined} />)}
      </div>
      <p className="text-xs text-fg-muted">Each thumbnail uses your live picture. A filter sets the colour sliders, so you can adjust it after.</p>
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

export function ColourPanel({ studio }: { studio: Studio }) {
  const { edit, setColor, resetColor } = useEdit()
  const c = edit.color
  const fix = () => { const f = studio.analyse(); if (f) setColor(f) }
  return (
    <section className="flex flex-col gap-5" aria-labelledby="h-colour">
      <Head title="Colour" sub="Light, colour and finish. Viewers see changes with the scene you made them over. Double-click a slider to reset it."
        action={<div className="flex gap-2"><button type="button" onClick={fix} data-testid="auto-fix" className="flex items-center gap-1.5 rounded-pill bg-sun px-4 py-2 text-sm font-bold text-ink-950"><MagicWand size={15} weight="bold" aria-hidden="true" />Auto fix</button>
          <button type="button" onClick={resetColor} className="flex items-center gap-1.5 rounded-pill border border-line px-4 py-2 text-sm font-semibold hover:border-sky"><ArrowCounterClockwise size={15} weight="bold" aria-hidden="true" />Reset</button></div>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,260px)_1fr] min-[1280px]:!grid-cols-1">
        <div className="flex flex-col gap-1.5"><Histogram bins={studio.stats.hist.length ? studio.stats.hist : new Array(32).fill(0)} /><p className="text-xs text-fg-muted">Brightness: dark on the left, bright on the right. Aim to fill the middle without touching the edges.</p></div>
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 min-[1280px]:!grid-cols-1">
          <div className="flex flex-col gap-4"><h3 className="text-sm font-semibold text-fg-muted">Light</h3>
            <Slider id="col-exposure" label="Exposure" value={c.exposure} min={-100} max={100} onChange={(v) => setColor({ exposure: v })} />
            <Slider id="col-contrast" label="Contrast" value={c.contrast} min={-100} max={100} onChange={(v) => setColor({ contrast: v })} /></div>
          <div className="flex flex-col gap-4"><h3 className="text-sm font-semibold text-fg-muted">Colour</h3>
            <Slider id="col-saturation" label="Saturation" value={c.saturation} min={-100} max={100} onChange={(v) => setColor({ saturation: v })} />
            <Slider id="col-temperature" label="Temperature (cool to warm)" value={c.temperature} min={-100} max={100} onChange={(v) => setColor({ temperature: v })} />
            <Slider id="col-tint" label="Tint (green to pink)" value={c.tint} min={-100} max={100} onChange={(v) => setColor({ tint: v })} /></div>
          <div className="flex flex-col gap-4 md:col-span-2"><h3 className="text-sm font-semibold text-fg-muted">Finish</h3>
            <div className="grid gap-4 md:grid-cols-3 min-[1280px]:!grid-cols-1">
              <Slider id="col-sharpen" label="Sharpen" value={c.sharpen} min={0} max={100} onChange={(v) => setColor({ sharpen: v })} />
              <Slider id="col-vignette" label="Vignette" value={c.vignette} min={0} max={100} onChange={(v) => setColor({ vignette: v })} />
              <Slider id="col-grain" label="Film grain" value={c.grain} min={0} max={100} onChange={(v) => setColor({ grain: v })} /></div></div>
        </div>
      </div>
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
      <div role="radiogroup" aria-label="Shape" className="grid grid-cols-2 gap-2 md:grid-cols-5 min-[1280px]:!grid-cols-3">
        {ASPECTS.map((a) => (
          <button key={a.id} type="button" role="radio" aria-checked={f.aspect === a.id} onClick={() => setFrame({ aspect: a.id })} data-testid={`aspect-${a.id.replace(':', 'x')}`} className={`flex items-center gap-2 rounded-xl border p-2 text-left ${f.aspect === a.id ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
            <AspectShape a={a.id} on={f.aspect === a.id} /><span><span className="block text-sm font-semibold">{a.label}</span><span className="block text-xs text-fg-muted">{a.use}</span></span>
          </button>
        ))}
      </div>
      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 min-[1280px]:!grid-cols-1">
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
  const q = edit.quality
  const est = estimate(q)
  const conn = (navigator as unknown as { connection?: { downlink?: number } }).connection
  const down = conn?.downlink
  const tight = down !== undefined && est.mbps * 1.5 > down
  const presets: { id: string; l: string; h: 360 | 480 | 720 | 1080; f: 15 | 24 | 30 | 60 }[] = [{ id: 'data', l: 'Mobile data', h: 480, f: 24 }, { id: 'wifi', l: 'Home Wi-Fi', h: 720, f: 30 }, { id: 'event', l: 'Event, best look', h: 1080, f: 30 }]
  return (
    <section className="flex flex-col gap-5" aria-labelledby="h-quality">
      <Head title="Quality and data" sub="Picture size and smoothness. Lower numbers use less data and are steadier on weak connections." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick set-ups">{presets.map((p) => <button key={p.id} type="button" onClick={() => setQuality({ height: p.h, fps: p.f })} className={chip(q.height === p.h && q.fps === p.f)} data-testid={`qpreset-${p.id}`}>{p.l}</button>)}</div>
      <div className="grid gap-5 md:grid-cols-2 min-[1280px]:!grid-cols-1">
        <div role="radiogroup" aria-label="Size" className="flex flex-col gap-2"><h3 className="text-sm font-semibold">Size</h3>
          {RES.map((r) => <button key={r.v} type="button" role="radio" aria-checked={q.height === r.v} onClick={() => setQuality({ height: r.v })} data-testid={`res-${r.v}`} className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left ${q.height === r.v ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}><span className="text-sm font-semibold">{r.l}</span><span className="text-xs text-fg-muted">{r.s}</span></button>)}</div>
        <div role="radiogroup" aria-label="Frames per second" className="flex flex-col gap-2"><h3 className="text-sm font-semibold">Frames per second</h3>
          {FPS.map((r) => <button key={r.v} type="button" role="radio" aria-checked={q.fps === r.v} onClick={() => setQuality({ fps: r.v })} data-testid={`fps-${r.v}`} className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left ${q.fps === r.v ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}><span className="text-sm font-semibold">{r.l} fps</span><span className="text-xs text-fg-muted">{r.s}</span></button>)}</div>
      </div>
      <div className={`${card} grid gap-4 sm:grid-cols-3`} data-testid="estimate">
        <div><p className="text-2xl font-bold tabular-nums">≈ {est.mbps} Mbps</p><p className="text-xs text-fg-muted">Upload you need while live</p></div>
        <div><p className="text-2xl font-bold tabular-nums">≈ {est.gbPerHour} GB</p><p className="text-xs text-fg-muted">Data per viewer, per hour</p></div>
        <div><p className="text-sm font-semibold">{down === undefined ? 'Connection not shown by this browser' : `Your connection: about ${down} Mbps down`}</p><p className="text-xs text-fg-muted">{tight ? 'This looks high for your connection. Try a lower size.' : 'Upload is often lower than download. Test before you go live.'}</p></div>
      </div>
      <p className="text-xs text-fg-muted">The studio shows a lower size as a softer picture. When you go live from this browser, the picture is sent at the size and frame rate chosen here, never above what the camera gives. Figures are a guide: real data use depends on the scene.</p>
    </section>
  )
}

const KEYS: [string, string][] = [['P', 'Panic blur on or off'], ['T', 'Template on or off'], ['B', 'Draw a blur area'], ['C', 'Draw a cover'], ['V', 'Draw an oval blur'], ['Z or Ctrl+Z', 'Undo the last area change'], ['1 to 6', 'Switch to a saved look'], ['Esc', 'Remove the card and stop drawing'], ['Space on “Hold to compare”', 'Show the original picture']]
export function ShortcutsPanel() {
  return (
    <section className="flex flex-col gap-4" aria-labelledby="h-keys">
      <Head title="Shortcuts" sub="Work without the mouse when every second counts." />
      <dl className="grid gap-2 sm:grid-cols-2 min-[1280px]:!grid-cols-1">{KEYS.map(([k, d]) => <div key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2"><dt><kbd className="rounded-md border border-line px-2 py-0.5 text-xs font-semibold">{k}</kbd></dt><dd className="text-sm text-fg-muted">{d}</dd></div>)}</dl>
    </section>
  )
}

/** Ready-made set-ups: filter, shape, quality, delay and template in one tap. */
export function PacksPanel({ studio, cat }: { studio: Studio; cat: Category }) {
  const mine = packFor(cat)
  const rest = PACKS.filter((p) => !mine.includes(p))
  const [done, setDone] = useState<string | null>(null)
  const card1 = (p: Pack, star: boolean) => {
    const f = FILTERS.find((x) => x.id === p.filter)
    const d = packDelay(p, cat)
    return (
      <li key={p.id} className="flex flex-col gap-2 rounded-xl border border-line p-2" data-testid={`pack-${p.id}`}>
        <Thumb studio={studio} color={f?.color ?? {}} label={p.name} on={done === p.id} onPick={() => { applyPack(p, cat); setDone(p.id) }} testid={`pack-apply-${p.id}`} badge={star ? 'Best for ' + cat : undefined} />
        <p className="px-1 text-xs text-fg-muted">{p.blurb}</p>
        <p className="flex flex-wrap gap-1 px-1">{[f?.name ?? 'Natural', p.aspect, `${p.height}p · ${p.fps} fps`, d ? `${fmtDelay(d)} delay` : 'Live', allName(p.template)].map((t) => <span key={t} className="rounded-pill border border-line px-2 py-0.5 text-[11px] font-semibold text-fg-muted">{t}</span>)}</p>
        {d > p.delay && <p className="px-1 text-xs text-sun-soft">Raised to {fmtDelay(d)}: the minimum for {cat}.</p>}
        {p.note && <p className="px-1 text-xs text-sun-soft">{p.note}</p>}
        <button type="button" onClick={() => { applyPack(p, cat); setDone(p.id) }} className="mx-1 mb-1 rounded-pill bg-sun px-3 py-1.5 text-sm font-bold text-ink-950">{done === p.id ? 'Applied' : 'Apply set-up'}</button>
      </li>
    )
  }
  return (
    <section className="flex flex-col gap-4" aria-labelledby="h-packs" data-testid="packs">
      <Head title="Recommended set-ups" sub={`One tap sets the filter, shape, quality, delay and template. ${delayFloor(cat) ? `${cat} keeps its ${fmtDelay(delayFloor(cat))} minimum.` : 'You can still change each part after.'}`} />
      {mine.length > 0 && (<div className="flex flex-col gap-2"><h3 className="text-sm font-semibold">For {cat}</h3><ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 min-[1280px]:!grid-cols-2">{mine.map((p) => card1(p, true))}</ul></div>)}
      <div className="flex flex-col gap-2"><h3 className="text-sm font-semibold">{mine.length ? 'More set-ups' : 'All set-ups'}</h3><ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 min-[1280px]:!grid-cols-2">{rest.map((p) => card1(p, false))}</ul></div>
    </section>
  )
}
const allName = (id: string) => ({ clean: 'Clean', explorer: 'Explorer', report: 'Report', glass: 'Glass', edge: 'Edge', safe: 'No graphics' } as Record<string, string>)[id] ?? id

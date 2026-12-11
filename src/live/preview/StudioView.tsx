import { useEffect, useRef, useState } from 'react'
import { ArrowCounterClockwise, Circle, Cube, Eraser, EyeSlash, Radio, Square, Palette, GridFour, Columns } from '@phosphor-icons/react'
import { ratioOf, useEdit } from '../edit/adjust'
import { MODE_INFO, fmtDelay, modeOf } from '../delay'
import { SLATES, useOverlay, type Slate, type ZoneKind } from '../overlay/templates'
import { useDelay } from '../delay'
import type { useStudio } from './useStudio'

export type Studio = ReturnType<typeof useStudio>
const TOOLS: { k: ZoneKind; label: string; key: string; Icon: typeof Square }[] = [
  { k: 'blur', label: 'Blur', key: 'B', Icon: Square },
  { k: 'cover', label: 'Cover', key: 'C', Icon: Cube },
  { k: 'oval', label: 'Oval', key: 'V', Icon: Circle },
]

/** Keys that work anywhere on the page, except while typing. */
export function useStudioKeys(tool: ZoneKind | null, setTool: (k: ZoneKind | null) => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return
      const o = useOverlay.getState(), d = useDelay.getState()
      const k = e.key.toLowerCase()
      if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); o.undoZones(); return }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (k === 'p') d.setPanic(!d.panic)
      else if (k === 't') o.patch({ on: !o.on })
      else if (k === 'b') setTool(tool === 'blur' ? null : 'blur')
      else if (k === 'c') setTool(tool === 'cover' ? null : 'cover')
      else if (k === 'v') setTool(tool === 'oval' ? null : 'oval')
      else if (k === 'z') o.undoZones()
      else if (k === 'escape') { o.patch({ slate: null }); setTool(null) }
      else if (/^[1-6]$/.test(k)) { const l = o.looks[Number(k) - 1]; if (l) o.applyLook(l.id) }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [tool, setTool])
}

function Pane({ label, tone, children }: { label: string; tone: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="flex items-center gap-2 text-sm font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: tone }} aria-hidden="true" />{label}</p>
      <div className="relative mx-auto max-w-full overflow-hidden rounded-xl border border-line bg-ink-950" style={{ height: 'min(27vh, 270px)', aspectRatio: '16 / 9' }}>{children}</div>
    </div>
  )
}

/** Two screens on one picture: yours, and the one viewers get after the delay. Draw on yours to blur. */
export function StudioView({ studio, delay, tool, setTool }: { studio: Studio; delay: number; tool: ZoneKind | null; setTool: (k: ZoneKind | null) => void }) {
  const { hostRef, viewerRef, source, setSource, camError, clock, setClock, compare, setCompare, stats, lives } = studio
  const o = useOverlay()
  const { panic, setPanic } = useDelay()
  const [drag, setDrag] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [guides, setGuides] = useState(false)
  const aspect = useEdit((e) => e.edit.frame.aspect)
  const ratio = Math.min(ratioOf(aspect), 16 / 9)
  const pt = (e: React.PointerEvent) => { const r = wrap.current!.getBoundingClientRect(); return { x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)), y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)) } }
  const down = (e: React.PointerEvent) => { if (!tool) return; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); const p = pt(e); setDrag({ x0: p.x, y0: p.y, x1: p.x, y1: p.y }) }
  const move = (e: React.PointerEvent) => { if (!drag) return; const p = pt(e); setDrag({ ...drag, x1: p.x, y1: p.y }) }
  const up = () => {
    if (!drag || !tool) { setDrag(null); return }
    let x = Math.min(drag.x0, drag.x1), y = Math.min(drag.y0, drag.y1), w = Math.abs(drag.x1 - drag.x0), h = Math.abs(drag.y1 - drag.y0)
    if (w < 3 && h < 3) { w = 22; h = 30; x = Math.max(0, Math.min(100 - w, drag.x0 - w / 2)); y = Math.max(0, Math.min(100 - h, drag.y0 - h / 2)) } // a tap makes a default zone
    else { w = Math.max(w, 3); h = Math.max(h, 3) }
    o.addZone({ x, y, w, h, kind: tool })
    setDrag(null)
  }
  const mode = modeOf(delay)
  const behind = delay > 0
  return (
    <section className="z-20 flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-3 shadow-lg md:p-4 [@media(min-width:1024px)_and_(min-height:760px)]:sticky [@media(min-width:1024px)_and_(min-height:760px)]:top-[72px]" aria-label="Live studio" data-testid="studio">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-pill bg-sun px-3 py-1 text-xs font-bold text-ink-950"><Radio size={14} weight="bold" aria-hidden="true" />Preview</span>
          <h2 className="text-lg font-semibold">Live studio</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="source-pick">Picture to edit</label>
          <select id="source-pick" value={source} onChange={(e) => setSource(e.target.value)} data-testid="source-pick" className="max-w-[260px] rounded-pill border border-line bg-ink-900 px-3 py-1.5 text-sm font-semibold focus:border-sky focus:outline-none">
            {lives.length > 0 && <optgroup label="Lives of the app">{lives.map((l) => <option key={l.id} value={`live:${l.id}`}>{l.title.length > 38 ? `${l.title.slice(0, 38)}…` : l.title}</option>)}</optgroup>}
            <optgroup label="Other"><option value="camera">My camera</option><option value="demo">Generated scene</option></optgroup>
          </select>
          <label className="flex cursor-pointer items-center gap-1.5 text-sm"><input type="checkbox" checked={clock} onChange={(e) => setClock(e.target.checked)} className="h-4 w-4 accent-[var(--sun)]" />Clock</label>
          <button type="button" aria-pressed={guides} onClick={() => setGuides((v) => !v)} data-testid="guides" className={`flex items-center gap-1.5 rounded-pill border px-3 py-1 text-sm font-semibold ${guides ? 'border-sky bg-sky/15' : 'border-line hover:border-sky'}`}><GridFour size={14} weight="bold" aria-hidden="true" />Guides</button>
          <button type="button" aria-pressed={compare} onPointerDown={() => setCompare(true)} onPointerUp={() => setCompare(false)} onPointerLeave={() => compare && setCompare(false)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setCompare(true) }} onKeyUp={() => setCompare(false)} data-testid="compare" className={`flex items-center gap-1.5 rounded-pill border px-3 py-1 text-sm font-semibold ${compare ? 'border-sun bg-sun/15' : 'border-line hover:border-sun'}`}><Columns size={14} weight="bold" aria-hidden="true" />Hold to compare</button>
        </div>
      </div>
      {camError && <p className="text-sm text-sun-soft" role="status">{camError}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <Pane label={compare ? 'You see now · original' : 'You see now'} tone="#30a46c">
          <canvas ref={hostRef} width={640} height={360} className="absolute inset-0 h-full w-full" aria-label="Your live picture, with your edits and graphics" />
          <div ref={wrap} className={`absolute left-1/2 top-0 h-full -translate-x-1/2 touch-none ${tool ? 'cursor-crosshair' : ''}`} style={{ aspectRatio: String(ratio) }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} data-testid="host-pane">
            {guides && (
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" data-testid="guide-lines">
                <g stroke="rgba(255,255,255,.55)" strokeWidth=".4" vectorEffect="non-scaling-stroke" fill="none"><path d="M33.3 0V100M66.6 0V100M0 33.3H100M0 66.6H100" /><rect x="5" y="5" width="90" height="90" strokeDasharray="2 2" /></g>
              </svg>
            )}
            {drag && <span className="absolute border-2 border-dashed border-sky bg-sky/20" style={{ left: `${Math.min(drag.x0, drag.x1)}%`, top: `${Math.min(drag.y0, drag.y1)}%`, width: `${Math.abs(drag.x1 - drag.x0)}%`, height: `${Math.abs(drag.y1 - drag.y0)}%` }} />}
            {tool && !drag && <span className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-fit rounded-pill bg-ink-950/80 px-3 py-1 text-xs font-semibold text-white">Drag to {tool === 'cover' ? 'cover' : 'blur'} an area</span>}
          </div>
        </Pane>
        <Pane label={behind ? `Viewers see · ${fmtDelay(delay)} behind` : 'Viewers see · about 2 s behind'} tone="#fa8f1c">
          <canvas ref={viewerRef} width={640} height={360} className="h-full w-full" aria-label="What viewers see after the delay" data-testid="viewer-canvas" />
          <span className="pointer-events-none absolute left-2 top-2 rounded-pill bg-ink-950/80 px-2.5 py-1 text-[11px] font-semibold text-white" data-testid="viewer-badge">{MODE_INFO[mode].label}{behind ? ` · ${fmtDelay(delay)} behind` : ''}</span>
        </Pane>
      </div>

      <div className="flex flex-col gap-1.5" data-testid="timeline">
        <div className="relative h-3 overflow-hidden rounded-pill bg-ink-900" role="img" aria-label={behind ? `Viewers are ${fmtDelay(delay)} behind you` : 'Viewers are about 2 seconds behind you'}>
          {behind && <span className="absolute inset-y-0 rounded-pill bg-sun/35" style={{ left: `${Math.max(0, 100 - Math.min(100, (stats.lag / Math.max(delay, 1)) * 100))}%`, right: 0 }} />}
          <span className="absolute inset-y-0 w-1.5 -translate-x-1/2 rounded-full bg-sun" style={{ left: `${behind ? Math.max(2, 100 - Math.min(100, (stats.lag / Math.max(delay, 1)) * 100)) : 98}%` }} />
          <span className="absolute inset-y-0 right-0 w-1.5 rounded-full bg-[#30a46c]" />
        </div>
        <p className="flex flex-wrap justify-between gap-x-4 text-xs text-fg-muted">
          <span>{behind ? `Blur, covers and panic reach viewers at once, even for footage you already shot. Titles follow the picture.` : 'Live: nothing to catch up. Edits show at once.'}</span>
          <span className="tabular-nums" data-testid="studio-status">
            {stats.filling ? `Filling the delay: ${stats.buffered} of ${Math.round(delay)} s` : stats.adjusting ? `Viewers moving to ${fmtDelay(delay)}` : behind ? `${stats.buffered} s kept` : ''}
          </span>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Quick tools">
        {TOOLS.map(({ k, label, key, Icon }) => (
          <button key={k} type="button" aria-pressed={tool === k} onClick={() => setTool(tool === k ? null : k)} data-testid={`tool-${k}`} className={`flex items-center gap-1.5 rounded-pill border px-3.5 py-1.5 text-sm font-semibold ${tool === k ? 'border-sky bg-sky/15' : 'border-line hover:border-sky'}`}>
            <Icon size={15} weight="bold" aria-hidden="true" />{label}<kbd className="text-[10px] text-fg-muted">{key}</kbd>
          </button>
        ))}
        <button type="button" onClick={o.undoZones} disabled={!o.canUndo} data-testid="undo" className="flex items-center gap-1.5 rounded-pill border border-line px-3.5 py-1.5 text-sm font-semibold hover:border-sky disabled:opacity-40"><ArrowCounterClockwise size={15} weight="bold" aria-hidden="true" />Undo<kbd className="text-[10px] text-fg-muted">Z</kbd></button>
        <button type="button" onClick={o.clearZones} disabled={!o.zones.length} className="flex items-center gap-1.5 rounded-pill border border-line px-3.5 py-1.5 text-sm font-semibold hover:border-sky disabled:opacity-40"><Eraser size={15} weight="bold" aria-hidden="true" />Clear {o.zones.length || ''}</button>
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
        <button type="button" role="switch" aria-checked={o.on} onClick={() => o.patch({ on: !o.on })} data-testid="on-air" className={`flex items-center gap-1.5 rounded-pill px-3.5 py-1.5 text-sm font-bold ${o.on ? 'bg-sun text-ink-950' : 'border border-line text-fg-muted hover:border-sun'}`}><Palette size={15} weight="bold" aria-hidden="true" />{o.on ? 'Template on' : 'Template off'}<kbd className="text-[10px] opacity-70">T</kbd></button>
        <button type="button" aria-pressed={panic} onClick={() => setPanic(!panic)} data-testid="panic-quick" className={`flex items-center gap-1.5 rounded-pill px-3.5 py-1.5 text-sm font-bold ${panic ? 'bg-[#e5484d] text-white' : 'border border-line hover:border-[#e5484d]'}`}><EyeSlash size={15} weight="bold" aria-hidden="true" />{panic ? 'Show again' : 'Panic'}<kbd className="text-[10px] opacity-70">P</kbd></button>
        <label className="sr-only" htmlFor="slate-pick">Card for viewers</label>
        <select id="slate-pick" value={o.slate ?? ''} onChange={(e) => o.patch({ slate: (e.target.value || null) as Slate | null })} data-testid="slate-pick" className="rounded-pill border border-line bg-ink-900 px-3 py-1.5 text-sm font-semibold focus:border-sky focus:outline-none">
          <option value="">No card</option>
          {(Object.keys(SLATES) as Slate[]).map((k) => <option key={k} value={k}>{SLATES[k].title}</option>)}
        </select>
      </div>
    </section>
  )
}

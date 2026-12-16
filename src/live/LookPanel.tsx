// The host's "Look" tab, kept simple: pictures first. Recommended, liked and all filters (the same ones as in Editing),
// then the on-screen graphics, and everything else folded away under "More".
import { useState } from 'react'
import { CaretDown, Heart } from '@phosphor-icons/react'
import { DEFAULT_COLOR, FILTERS, useEdit, type Color } from './edit/adjust'
import { PACKS, applyPack } from './edit/packs'
import { useLiked } from './edit/liked'
import { allTemplates, useOverlay } from './overlay/templates'
import { TemplatePanel } from './overlay/TemplatePanel'
import { ClipTool } from './clip/ClipTool'

const css = (c: Partial<Color>) => { const k = { ...DEFAULT_COLOR, ...c }; return `brightness(${1 + k.exposure / 100}) contrast(${1 + k.contrast / 100}) saturate(${1 + (k.saturation + k.vibrance / 2) / 100}) hue-rotate(${k.hue}deg) sepia(${Math.max(0, k.temperature) / 120})` }

function Swatch({ color, label, on, onPick, heart, onHeart, testid }: { color: Partial<Color>; label: string; on: boolean; onPick: () => void; heart?: boolean; onHeart?: () => void; testid?: string }) {
  return (
    <div className="relative">
      <button type="button" aria-pressed={on} onClick={onPick} data-testid={testid} className={`group flex w-full flex-col gap-1 rounded-xl border p-1 text-left transition-all duration-200 active:scale-95 ${on ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
        <span className="relative block aspect-video w-full overflow-hidden rounded-lg" style={{ filter: css(color), background: 'radial-gradient(circle at 70% 28%, #ffe7b0 0 9%, transparent 10%), linear-gradient(180deg, #5f9fd6 0%, #b5d3ea 48%, #5a7a3f 49%, #2e4a2b 100%)' }} aria-hidden="true" />
        <span className="truncate px-1 pb-0.5 text-[12px] font-semibold">{label}</span>
      </button>
      {onHeart && <button type="button" onClick={onHeart} aria-pressed={heart} aria-label={`Like ${label}`} className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition-transform hover:scale-110 active:scale-90"><Heart size={12} weight={heart ? 'fill' : 'regular'} className={heart ? 'text-sun' : ''} aria-hidden="true" /></button>}
    </div>
  )
}

export function LookPanel({ stream }: { stream?: MediaStream | null }) {
  const [view, setView] = useState<'rec' | 'liked' | 'all'>('rec')
  const [more, setMore] = useState(false)
  const edit = useEdit((e) => e.edit)
  const { applyFilter, setStrength } = useEdit()
  const ov = useOverlay()
  const { liked, toggle } = useLiked()
  const [done, setDone] = useState('')
  const named = edit.filter !== 'custom' && edit.filter !== 'natural'
  const likedList = liked.map((id) => FILTERS.find((f) => f.id === id)).filter((f): f is (typeof FILTERS)[number] => !!f)
  const tabs = [['rec', 'Recommended'], ['liked', `Liked${liked.length ? ` ${liked.length}` : ''}`], ['all', 'All filters']] as const
  return (
    <div className="flex flex-col gap-3" data-testid="look-panel">
      <section className="flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-3.5" aria-label="Filters">
        <div className="seg seg-full" role="tablist" aria-label="Filters" style={{ ['--n' as string]: 3, ['--k' as string]: tabs.findIndex(([id]) => id === view) }}>
          <span className="seg-dot" aria-hidden="true" />
          {tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className="seg-b text-[13px]">{label}</button>)}
        </div>
        <div key={view} className="pane-in grid max-h-[300px] grid-cols-3 gap-2 overflow-y-auto pr-0.5">
          {view === 'rec' && <>
            {ov.looks.map((l) => <Swatch key={l.id} color={l.edit?.color ?? {}} label={l.name} on={done === l.id} onPick={() => { ov.applyLook(l.id); setDone(l.id) }} />)}
            {PACKS.map((p) => <Swatch key={p.id} color={FILTERS.find((x) => x.id === p.filter)?.color ?? {}} label={p.name} on={done === p.id} onPick={() => { applyPack(p); setDone(p.id) }} testid={`look-pack-${p.id}`} />)}
          </>}
          {view === 'liked' && (likedList.length ? likedList.map((f) => <Swatch key={f.id} color={f.color} label={f.name} on={edit.filter === f.id} onPick={() => applyFilter(f.id)} heart onHeart={() => toggle(f.id)} />) : <p className="col-span-3 rounded-xl border border-dashed border-line px-3 py-6 text-center text-sm text-fg-muted">No liked filters yet. Heart some in All filters, or in Editing.</p>)}
          {view === 'all' && FILTERS.map((f) => <Swatch key={f.id} color={f.color} label={f.name} on={edit.filter === f.id} onPick={() => applyFilter(f.id)} heart={liked.includes(f.id)} onHeart={() => toggle(f.id)} testid={`look-filter-${f.id}`} />)}
        </div>
        {named && (
          <label className="flex items-center gap-3 text-sm font-semibold">Strength
            <input type="range" min={0} max={100} value={edit.strength} onChange={(e) => setStrength(Number(e.target.value))} className="min-w-0 flex-1 accent-[var(--sun)]" aria-label="Filter strength" />
            <span className="w-8 text-right text-xs tabular-nums text-fg-muted">{edit.strength}</span>
          </label>
        )}
      </section>

      <section className="flex flex-col gap-2.5 rounded-card border border-line bg-ink-800 p-3.5" aria-label="Graphics">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Graphics</h2>
          <button type="button" role="switch" aria-checked={ov.on} onClick={() => ov.patch({ on: !ov.on })} data-testid="template-on" className={`rounded-pill px-3.5 py-1 text-sm font-bold transition-colors ${ov.on ? 'bg-sun text-ink-950' : 'border border-line text-fg-muted'}`}>{ov.on ? 'On air' : 'Off'}</button>
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="radiogroup" aria-label="Template">
          {allTemplates(ov.custom).map((x) => <button key={x.id} type="button" role="radio" aria-checked={ov.templateId === x.id} onClick={() => ov.patch({ templateId: x.id, on: x.id === 'safe' ? ov.on : true })} data-testid={`template-${x.id}`} className={`shrink-0 rounded-pill border px-3.5 py-1.5 text-[13px] font-semibold transition-colors active:scale-95 ${ov.templateId === x.id ? 'border-sun bg-sun/15' : 'border-line text-fg-muted hover:border-sky'}`}>{x.name}</button>)}
        </div>
        <input className="w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px] placeholder:text-fg-muted focus:border-sky focus:outline-none" value={ov.title} maxLength={46} onChange={(e) => ov.patch({ title: e.target.value })} placeholder="Title on your picture" aria-label="Title" data-testid="template-title" />
      </section>

      <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} className="flex items-center justify-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold transition-colors hover:border-sky"><CaretDown size={14} weight="bold" className={`transition-transform duration-300 ${more ? 'rotate-180' : ''}`} aria-hidden="true" />{more ? 'Less' : 'More: hide areas, clip'}</button>
      {more && <div className="pane-in flex flex-col gap-3"><TemplatePanel /><ClipTool stream={stream ?? null} /></div>}
    </div>
  )
}

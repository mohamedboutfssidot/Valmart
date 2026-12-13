import { useEffect, useState } from 'react'
import { ArrowUUpLeft, ArrowUUpRight, Eye, Sparkle, Palette, Crop, Gauge, Layout, MagicWand, MonitorPlay } from '@phosphor-icons/react'
import { useStudio } from '../live/preview/useStudio'
import { ScreensPanel } from '../pages/studio/editing/ScreensPanel'
import { allTemplates, useAutoScreens, useOverlay } from '../live/overlay/templates'
import { FILTERS, SUGGESTED, isDefaultColor, isDefaultFrame, useEdit } from '../live/edit/adjust'
import { ColourPanel, FiltersPanel, FramePanel, PacksPanel, QualityPanel } from '../pages/studio/editing/EditPanels'
import { FAMILIES } from '../data/taxonomy'
import type { Category } from '../data/mock'

type Tab = 'packs' | 'filters' | 'colour' | 'frame' | 'quality' | 'templates' | 'screens'
const TABS: [Tab, string, typeof Sparkle][] = [
  ['packs', 'Set-ups', MagicWand], ['filters', 'Filters', Sparkle], ['colour', 'Colour', Palette], ['frame', 'Frame', Crop], ['quality', 'Quality', Gauge], ['screens', 'Screens', MonitorPlay], ['templates', 'Titles', Layout],
]

/** The phone Editing screen: the same picture, filters and colour as the web page, in a thumb-friendly layout. */
export function MobileEditing() {
  const [tab, setTab] = useState<Tab>('packs')
  const [cat, setCat] = useState<Category>('Discovery')
  const studio = useStudio()
  useAutoScreens()
  const { setTarget, setCompare, source, setSource, lives, compare } = studio
  useEffect(() => { setTarget(0, true) }, [setTarget])
  const edit = useEdit((e) => e.edit)
  const canUndo = useEdit((e) => e.canUndo), canRedo = useEdit((e) => e.canRedo)
  const ov = useOverlay()
  const fname = edit.filter === 'custom' ? 'Custom' : FILTERS.find((f) => f.id === edit.filter)?.name ?? 'Natural'
  const edited: Partial<Record<Tab, boolean>> = {
    filters: edit.filter !== 'natural', colour: !isDefaultColor(edit.color), frame: !isDefaultFrame(edit.frame),
    screens: !!ov.slate || ov.autoNet,
    quality: edit.quality.height !== 720 || edit.quality.fps !== 30 || edit.quality.profile !== 'balanced', templates: ov.on,
  }
  const tpls = allTemplates(ov.custom)
  const press = 'transition-transform duration-150 active:scale-90'
  return (
    <div className="flex flex-col gap-3" data-testid="m-editing">
      <div className="sticky top-0 z-10 -mx-1 flex flex-col gap-2 rounded-2xl bg-ink-950/95 p-1 backdrop-blur">
        <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-black">
          <canvas ref={studio.hostRef} width={960} height={540} className="absolute inset-0 h-full w-full" aria-label="Your live picture with your edits" data-testid="m-host-canvas" />
          <span className="absolute left-2 top-2 rounded-pill bg-black/65 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur">{compare ? 'Original' : `${fname} · ${edit.frame.aspect}`}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Picture to edit" data-testid="m-source" className="min-w-0 flex-1 rounded-pill border border-line bg-ink-900 px-3 py-2 text-[13px] font-semibold">
            {lives.length > 0 && <optgroup label="Lives of the app">{lives.map((l) => <option key={l.id} value={`live:${l.id}`}>{l.title.length > 30 ? `${l.title.slice(0, 30)}…` : l.title}</option>)}</optgroup>}
            <optgroup label="Other"><option value="camera">My camera</option><option value="demo">Generated scene</option></optgroup>
          </select>
          <button type="button" aria-label="Undo" disabled={!canUndo} onClick={() => useEdit.getState().undo()} className={`grid h-10 w-10 place-items-center rounded-full border border-line bg-ink-900 disabled:opacity-35 ${press}`} data-testid="m-undo"><ArrowUUpLeft size={18} /></button>
          <button type="button" aria-label="Redo" disabled={!canRedo} onClick={() => useEdit.getState().redo()} className={`grid h-10 w-10 place-items-center rounded-full border border-line bg-ink-900 disabled:opacity-35 ${press}`}><ArrowUUpRight size={18} /></button>
          <button type="button" aria-label="Hold to compare" data-testid="m-compare"
            onPointerDown={() => setCompare(true)} onPointerUp={() => setCompare(false)} onPointerLeave={() => setCompare(false)} onPointerCancel={() => setCompare(false)}
            className={`grid h-10 w-10 touch-none place-items-center rounded-full border ${compare ? 'border-sun bg-sun/20' : 'border-line bg-ink-900'} ${press}`}><Eye size={18} /></button>
        </div>
        <div role="tablist" aria-label="Editing tools" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {TABS.map(([k, label, Ico]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} data-testid={`m-tab-${k}`}
              className={`relative flex shrink-0 items-center gap-1.5 rounded-pill border px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 ${press} ${tab === k ? 'border-sun bg-sun text-ink-950' : 'border-line bg-ink-900 text-fg-muted'}`}>
              <Ico size={16} weight={tab === k ? 'fill' : 'regular'} aria-hidden="true" />{label}
              {edited[k] && <span className="pop-in absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-ink-950 bg-sky" aria-label="edited" />}
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center justify-between gap-2 text-[13px] font-semibold text-fg-muted">Your live is about
        <select value={cat} onChange={(e) => setCat(e.target.value as Category)} className="max-w-[55%] rounded-xl border border-line bg-ink-900 px-2.5 py-1.5 text-[13px] text-fg">
          {FAMILIES.map((f) => <optgroup key={f.id} label={f.title}>{f.items.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>)}
        </select></label>
      <div key={tab} role="tabpanel" className="fade-in rounded-card border border-line bg-ink-800 p-3.5">
        {tab === 'packs' && <PacksPanel studio={studio} cat={cat} />}
        {tab === 'filters' && <FiltersPanel studio={studio} suggested={SUGGESTED[cat]} />}
        {tab === 'colour' && <ColourPanel studio={studio} />}
        {tab === 'frame' && <FramePanel />}
        {tab === 'quality' && <QualityPanel />}
        {tab === 'screens' && <ScreensPanel studio={studio} />}
        {tab === 'templates' && (
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Titles and text</h2>
            <label className="flex items-center justify-between gap-2 text-sm font-semibold">Show on my picture
              <input type="checkbox" checked={ov.on} onChange={(e) => ov.patch({ on: e.target.checked })} className="h-5 w-5 accent-[var(--sun)]" data-testid="m-tpl-on" /></label>
            <label className="flex items-center justify-between gap-2 text-sm font-semibold">Style
              <select value={ov.templateId} onChange={(e) => ov.patch({ templateId: e.target.value, on: e.target.value === 'safe' ? ov.on : true })} className="rounded-pill border border-line bg-ink-900 px-3 py-1.5 text-sm" data-testid="m-style">
                {tpls.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
            <input value={ov.title} onChange={(e) => ov.patch({ title: e.target.value })} placeholder="Title" maxLength={46} className="w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px]" data-testid="m-tpl-title" />
            <input value={ov.subtitle} onChange={(e) => ov.patch({ subtitle: e.target.value })} placeholder="Line under the title" maxLength={60} className="w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px]" />
            <input value={ov.watermark} onChange={(e) => ov.patch({ watermark: e.target.value })} placeholder="@yourname" maxLength={24} className="w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px]" />
          </div>
        )}
      </div>
    </div>
  )
}

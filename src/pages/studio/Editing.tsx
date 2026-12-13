import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MonitorPlay, CheckCircle, WarningCircle, Info, Trash, Plus, Sparkle, Palette, SlidersHorizontal, Crop, Gauge, Layout, TextT, PlusCircle, BookmarkSimple, Scissors, ListChecks, Keyboard, GridFour, Columns, Radio, ArrowUUpLeft, ArrowUUpRight } from '@phosphor-icons/react'
import { useDemo } from '../../store'
import { HostGate } from './Gates'
import { Head } from '../../features/kit'
import { type Category } from '../../data/mock'
import { FAMILIES } from '../../data/taxonomy'
import { OverlayView } from '../../live/overlay/OverlayView'
import { useCaptions } from '../../live/overlay/TemplatePanel'
import { allTemplates, useAutoScreens, useOverlay, MAX_LOOKS, type Look, type Pos, type Lower, type Template } from '../../live/overlay/templates'
import { ClipTool } from '../../live/clip/ClipTool'
import { useStudio, type Studio } from '../../live/preview/useStudio'
import { FILTERS, SUGGESTED, estimate, isDefaultColor, isDefaultFrame, useEdit } from '../../live/edit/adjust'
import { ScreensPanel } from './editing/ScreensPanel'
import { ColourPanel, FiltersPanel, FramePanel, PacksPanel, QualityPanel, ShortcutsPanel } from './editing/EditPanels'

const ACCENTS = ['#24b1f4', '#fa8f1c', '#e5484d', '#30a46c', '#8e4ec6', '#f5f5f5']
const field = 'w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px] placeholder:text-fg-muted focus:border-sky focus:outline-none'
const card = 'rounded-card border border-line bg-ink-800 p-4'
const chip = (on: boolean) => `rounded-pill border px-3.5 py-1.5 text-sm font-semibold ${on ? 'border-sun bg-sun/15' : 'border-line text-fg-muted hover:border-sky'}`
const SAMPLE = { title: 'Night shift at the bakery', subtitle: 'Lyon · 4:30 am', ticker: 'Ask me anything in the chat' }

/** One still frame of the live, with a template drawn over it: every preview shares the same picture and does not play. */
function Mini({ tpl, studio }: { tpl: Template; studio: Studio }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const color = useEdit((e) => e.edit.color)
  useEffect(() => { if (ref.current) studio.thumb(ref.current, color) }, [studio.thumb, studio.sampleN, color]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-ink-950" aria-hidden="true">
      <canvas ref={ref} width={320} height={180} className="absolute inset-0 h-full w-full" />
      <OverlayView tpl={tpl} sample={SAMPLE} />
    </div>
  )
}

function Creator({ studio }: { studio: Studio }) {
  const { saveCustom, custom, removeCustom, templateId, patch } = useOverlay()
  const [name, setName] = useState('')
  const [lower, setLower] = useState<Lower>('bar')
  const [pos, setPos] = useState<Pos>('left')
  const [look, setLook] = useState<Look>('solid')
  const [ticker, setTicker] = useState(false)
  const [badge, setBadge] = useState(true)
  const [frame, setFrame] = useState(false)
  const [accent, setAccent] = useState(ACCENTS[0])
  const draft: Template = { id: 'draft', name: name || 'My template', blurb: '', lower, ticker, badge, frame, accent, pos, look }
  const toggle = (label: string, v: boolean, set: (b: boolean) => void) => (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 text-sm font-semibold">{label}
      <input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} className="h-4 w-4 accent-[var(--sun)]" /></label>
  )
  const group = <T extends string>(label: string, val: T, set: (v: T) => void, opts: [T, string][]) => (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-2"><span className="w-20 text-sm font-semibold">{label}</span>
      {opts.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={val === k} onClick={() => set(k)} className={chip(val === k)}>{l}</button>)}</div>
  )
  return (
    <div className="flex flex-col gap-4" aria-label="Create a template" data-testid="template-creator">
      <div className="grid gap-4">
        <div className="flex flex-col gap-2"><Mini tpl={draft} studio={studio} /><p className="text-xs text-fg-muted">Preview with a sample title. You write your own when you go live.</p></div>
        <div className="flex flex-col gap-3">
          <input className={field} value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Template name, for example Market day" aria-label="Template name" data-testid="creator-name" />
          {group('Title', lower, setLower, [['none', 'None'], ['bar', 'Bar'], ['tag', 'Place tag']])}
          {group('Position', pos, setPos, [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']])}
          {group('Style', look, setLook, [['solid', 'Solid'], ['glass', 'Glass'], ['outline', 'Outline']])}
          <div className="grid gap-2">{toggle('Ticker line', ticker, setTicker)}{toggle('Live badge', badge, setBadge)}{toggle('Frame', frame, setFrame)}</div>
          <div role="radiogroup" aria-label="Accent colour" className="flex items-center gap-2"><span className="w-20 text-sm font-semibold">Colour</span>
            {ACCENTS.map((c) => <button key={c} type="button" role="radio" aria-checked={accent === c} aria-label={c} onClick={() => setAccent(c)} className={`h-7 w-7 rounded-full border-2 ${accent === c ? 'border-white' : 'border-transparent'}`} style={{ background: c }} />)}
          </div>
          <button type="button" disabled={!name.trim()} onClick={() => { saveCustom({ name: name.trim(), blurb: 'Your template.', lower, ticker, badge, frame, accent, pos, look }); setName('') }} data-testid="creator-save"
            className="self-start rounded-pill bg-sun px-5 py-2.5 font-display text-sm font-bold text-ink-950 active:scale-95 disabled:bg-ink-700 disabled:text-fg-muted">Save and use</button>
        </div>
      </div>
      {custom.length > 0 && (
        <div className="flex flex-col gap-2"><h3 className="text-sm font-semibold">Your templates ({custom.length} of 8)</h3>
          {custom.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2" data-testid="my-template">
              <span className="flex items-center gap-2 text-sm font-semibold"><span className="h-3 w-3 rounded-full" style={{ background: t.accent }} />{t.name}{templateId === t.id && <span className="text-xs text-sun-soft">in use</span>}</span>
              <span className="flex gap-3 text-sm font-semibold"><button type="button" onClick={() => patch({ templateId: t.id, on: true })} className="text-sky-deep hover:underline">Use</button><button type="button" onClick={() => removeCustom(t.id)} className="text-fg-muted hover:underline">Delete</button></span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

type TabId = 'packs' | 'filters' | 'colour' | 'frame' | 'quality' | 'templates' | 'screens' | 'text' | 'create' | 'looks' | 'clip' | 'checks' | 'keys'
type Ic = typeof Sparkle
/** The inner navigation: every editing tool, in groups. */
const NAV: { group: string; items: { id: TabId; label: string; Icon: Ic }[] }[] = [
  { group: 'Start', items: [{ id: 'packs', label: 'Recommended', Icon: Sparkle }] },
  { group: 'Picture', items: [{ id: 'filters', label: 'Filters', Icon: Palette }, { id: 'colour', label: 'Colour', Icon: SlidersHorizontal }, { id: 'frame', label: 'Frame and size', Icon: Crop }] },
  { group: 'Graphics', items: [{ id: 'templates', label: 'Templates', Icon: Layout }, { id: 'screens', label: 'Screens', Icon: MonitorPlay }, { id: 'text', label: 'Titles and text', Icon: TextT }, { id: 'create', label: 'New template', Icon: PlusCircle }] },
  { group: 'Output', items: [{ id: 'quality', label: 'Quality and data', Icon: Gauge }, { id: 'looks', label: 'Saved looks', Icon: BookmarkSimple }, { id: 'clip', label: 'Clip', Icon: Scissors }] },
  { group: 'Help', items: [{ id: 'checks', label: 'Before you go live', Icon: ListChecks }, { id: 'keys', label: 'Shortcuts', Icon: Keyboard }] },
]

export default function Editing() {
  const user = useDemo((s) => s.user)
  if (!user?.isHost) return <HostGate what="Editing" />
  return <EditingStudio />
}

function EditingStudio() {
  const [cat, setCat] = useState<Category>('Discovery')
  const [tab, setTab] = useState<TabId>('packs')
  const [guides, setGuides] = useState(false)
  const ov = useOverlay()
  const edit = useEdit((e) => e.edit)
  const canUndo = useEdit((e) => e.canUndo), canRedo = useEdit((e) => e.canRedo)
  const studio = useStudio()
  useAutoScreens()
  const { setTarget, setCompare } = studio
  useEffect(() => { setTarget(0, true) }, [setTarget])
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return
      const k = e.key.toLowerCase()
      if ((e.metaKey || e.ctrlKey) && (k === 'z' || k === 'y')) { e.preventDefault(); if (k === 'y' || e.shiftKey) useEdit.getState().redo(); else useEdit.getState().undo(); return }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (k === 't') useOverlay.getState().patch({ on: !useOverlay.getState().on })
      else if (k === 'g') setGuides((v) => !v)
      else if (k === 'c') setCompare(true)
      else if (k === 'escape') useOverlay.getState().patch({ slate: null })
      else if (/^[1-6]$/.test(k)) { const l = useOverlay.getState().looks[Number(k) - 1]; if (l) useOverlay.getState().applyLook(l.id) }
    }
    const off = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'c') setCompare(false) }
    window.addEventListener('keydown', on); window.addEventListener('keyup', off)
    return () => { window.removeEventListener('keydown', on); window.removeEventListener('keyup', off) }
  }, [setCompare])
  const [caps, setCaps] = useState(false)
  const capOk = useCaptions(caps, (t) => ov.patch({ caption: t }))
  const [lookName, setLookName] = useState('')
  const tpl = allTemplates(ov.custom).find((t) => t.id === ov.templateId) ?? allTemplates(ov.custom)[0]
  const { compare, source, setSource, clock, setClock, lives } = studio
  const fname = edit.filter === 'custom' ? 'Custom' : FILTERS.find((f) => f.id === edit.filter)?.name ?? 'Natural'
  const edited: Partial<Record<TabId, boolean>> = {
    filters: edit.filter !== 'natural', colour: !isDefaultColor(edit.color), frame: !isDefaultFrame(edit.frame),
    quality: edit.quality.height !== 720 || edit.quality.fps !== 30 || edit.quality.profile !== 'balanced',
    templates: ov.on, screens: !!ov.slate || ov.autoNet, text: !!(ov.title || ov.subtitle || ov.ticker || ov.watermark), looks: ov.looks.length > 0,
  }
  const summary: { tab: TabId; label: string; value: string }[] = [
    { tab: 'filters', label: 'Filter', value: fname },
    { tab: 'frame', label: 'Shape', value: edit.frame.aspect },
    { tab: 'quality', label: 'Quality', value: `${edit.quality.height}p · ${edit.quality.fps}` },
    { tab: 'templates', label: 'Template', value: ov.on ? tpl.name : 'Off' },
  ]
  type Level = 'must' | 'should' | 'tip'
  const hasPicture = studio.source !== 'camera' || !!studio.stream
  const checks: { level: Level; ok: boolean; text: string; fix?: TabId }[] = [
    { level: 'must', ok: hasPicture, text: hasPicture ? (studio.source === 'camera' ? 'Camera is working.' : 'You have a picture to edit.') : 'Camera is starting. Allow it in your browser, or pick a live of the app.', fix: undefined },
    { level: 'must', ok: edit.quality.height <= 1080, text: `You will send ${edit.quality.height}p at ${edit.quality.fps} fps, about ${estimate(edit.quality).mbps} Mbps of upload. Test your connection first.`, fix: 'quality' },
    { level: 'should', ok: !ov.on || !!ov.title, text: ov.on ? (ov.title ? 'Graphics are on and have a title.' : 'Graphics are on but have no title. Add one in Titles and text.') : 'Graphics are off. Turn them on with T if you want a title on your picture.', fix: ov.on ? 'text' : 'templates' },
    { level: 'should', ok: ov.autoNet, text: ov.autoNet ? 'A waiting screen will show by itself if your internet drops.' : 'Turn on the waiting screen, so viewers do not see a frozen picture if your internet drops.', fix: 'screens' },
    { level: 'tip', ok: !!(window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition || !!(window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition, text: 'Live captions need Chrome, Edge or Safari.' },
    { level: 'tip', ok: isDefaultFrame(edit.frame), text: `Picture shape: ${edit.frame.aspect}${isDefaultFrame(edit.frame) ? '' : ', with framing changes'}. Colour: ${isDefaultColor(edit.color) ? 'unchanged' : fname}.`, fix: 'frame' },
  ]
  const LEVELS: [Level, string, string][] = [['must', 'Must be ready', 'Without these your live can fail.'], ['should', 'Should be ready', 'Viewers will notice if these are missing.'], ['tip', 'Good to know', 'Nothing to fix. Just so you are not surprised.']]
  const blockers = checks.filter((c) => c.level === 'must' && !c.ok).length
  const todo = checks.filter((c) => c.level === 'should' && !c.ok).length

  return (
    <div className="flex flex-col gap-4" data-testid="editing-page">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Head title="Editing" sub="Dress your picture and test it on a real live of the app." />
        <label className="flex items-center gap-2 text-sm font-semibold">Your live is about
          <select value={cat} onChange={(e) => setCat(e.target.value as Category)} className={`${field} w-auto`} data-testid="editing-category">
            {FAMILIES.map((f) => <optgroup key={f.id} label={f.title}>{f.items.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>)}
          </select></label>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 min-[1100px]:grid-cols-[188px_minmax(0,1fr)_360px]">
        {/* the stage: one video, in the middle */}
        <section className="flex min-w-0 flex-col gap-3 max-[1099px]:order-first min-[1100px]:col-start-2 min-[1100px]:row-start-1 min-[1100px]:sticky min-[1100px]:top-[72px]" aria-label="Preview" data-testid="studio">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-semibold"><span className="flex items-center gap-1.5 rounded-pill bg-sun px-2.5 py-0.5 text-xs font-bold text-ink-950"><Radio size={13} weight="bold" aria-hidden="true" />Preview</span>{compare ? 'Original picture' : 'With your edits'}</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="source-pick">Picture to edit</label>
              <select id="source-pick" value={source} onChange={(e) => setSource(e.target.value)} data-testid="source-pick" className="max-w-[240px] rounded-pill border border-line bg-ink-900 px-3 py-1.5 text-sm font-semibold focus:border-sky focus:outline-none">
                {lives.length > 0 && <optgroup label="Lives of the app">{lives.map((l) => <option key={l.id} value={`live:${l.id}`}>{l.title.length > 38 ? `${l.title.slice(0, 38)}…` : l.title}</option>)}</optgroup>}
                <optgroup label="Other"><option value="camera">My camera</option><option value="demo">Generated scene</option></optgroup>
              </select>
            </div>
          </div>
          <div className="relative mx-auto w-full overflow-hidden rounded-card border border-line bg-black shadow-lg" style={{ aspectRatio: '16 / 9', width: 'min(100%, calc((100vh - 330px) * 16 / 9))' }}>
            <canvas ref={studio.hostRef} width={960} height={540} className="absolute inset-0 h-full w-full" aria-label="Your live picture, with your edits and graphics" data-testid="host-canvas" />
            {guides && (
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" data-testid="guide-lines">
                <g stroke="rgba(255,255,255,.55)" strokeWidth=".4" vectorEffect="non-scaling-stroke" fill="none"><path d="M33.3 0V100M66.6 0V100M0 33.3H100M0 66.6H100" /><rect x="5" y="5" width="90" height="90" strokeDasharray="2 2" /></g>
              </svg>
            )}
            <span className="pointer-events-none absolute left-3 top-3 rounded-pill bg-black/65 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">{edit.frame.aspect} · {edit.quality.height}p · {edit.quality.fps} fps</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2" role="toolbar" aria-label="Preview tools">
            <span className="flex overflow-hidden rounded-pill border border-line" role="group" aria-label="History">
              <button type="button" onClick={() => useEdit.getState().undo()} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)" data-testid="undo-edit" className="grid h-8 w-9 place-items-center hover:bg-ink-700 disabled:opacity-35"><ArrowUUpLeft size={16} weight="bold" aria-hidden="true" /></button>
              <button type="button" onClick={() => useEdit.getState().redo()} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)" data-testid="redo-edit" className="grid h-8 w-9 place-items-center border-l border-line hover:bg-ink-700 disabled:opacity-35"><ArrowUUpRight size={16} weight="bold" aria-hidden="true" /></button>
            </span>
            <button type="button" aria-pressed={compare} onPointerDown={() => setCompare(true)} onPointerUp={() => setCompare(false)} onPointerLeave={() => compare && setCompare(false)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setCompare(true) }} onKeyUp={() => setCompare(false)} data-testid="compare" className={`flex items-center gap-1.5 rounded-pill border px-3.5 py-1.5 text-sm font-semibold ${compare ? 'border-sun bg-sun/15' : 'border-line hover:border-sun'}`}><Columns size={15} weight="bold" aria-hidden="true" />Hold to compare<kbd className="text-[10px] text-fg-muted">C</kbd></button>
            <button type="button" aria-pressed={guides} onClick={() => setGuides((v) => !v)} data-testid="guides" className={`flex items-center gap-1.5 rounded-pill border px-3.5 py-1.5 text-sm font-semibold ${guides ? 'border-sky bg-sky/15' : 'border-line hover:border-sky'}`}><GridFour size={15} weight="bold" aria-hidden="true" />Guides<kbd className="text-[10px] text-fg-muted">G</kbd></button>
            <label className="flex cursor-pointer items-center gap-1.5 rounded-pill border border-line px-3.5 py-1.5 text-sm font-semibold"><input type="checkbox" checked={clock} onChange={(e) => setClock(e.target.checked)} className="h-4 w-4 accent-[var(--sun)]" />Clock</label>
            <button type="button" role="switch" aria-checked={ov.on} onClick={() => ov.patch({ on: !ov.on })} data-testid="on-air" className={`flex items-center gap-1.5 rounded-pill px-3.5 py-1.5 text-sm font-bold ${ov.on ? 'bg-sun text-ink-950' : 'border border-line text-fg-muted hover:border-sun'}`}><Layout size={15} weight="bold" aria-hidden="true" />{ov.on ? 'Template on' : 'Template off'}<kbd className="text-[10px] opacity-70">T</kbd></button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Your set-up" data-testid="summary">
            {summary.map((c) => (
              <button key={c.tab} type="button" onClick={() => setTab(c.tab)} data-testid={`sum-${c.tab}`} className={`flex items-center gap-2 rounded-pill border px-3 py-1 text-xs ${tab === c.tab ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}><span className="text-fg-muted">{c.label}</span><b className="font-semibold">{c.value}</b></button>
            ))}
            <button type="button" onClick={() => { useEdit.getState().resetAll(); ov.patch({ on: false, slate: null }) }} data-testid="reset-all" className="rounded-pill border border-line px-3 py-1 text-xs font-semibold text-fg-muted hover:border-[#e5484d] hover:text-fg">Reset all edits</button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-ink-900 px-4 py-3" data-testid="golive-cta">
            <p className="flex items-center gap-2 text-sm font-semibold"><span className={`h-2.5 w-2.5 rounded-full transition-colors duration-300 ${blockers ? 'bg-[#e5484d]' : todo ? 'bg-sun' : 'bg-[color:var(--ok)]'}`} aria-hidden="true" />{blockers ? `${blockers} must-do before you go live` : todo ? `${todo} thing${todo > 1 ? 's' : ''} to check` : 'Your picture is ready'}</p>
            <Link to="/studio/go-live" data-testid="golive-link" className="rounded-pill bg-sun px-4 py-2 text-sm font-bold text-ink-950 transition-transform duration-150 hover:-translate-y-0.5 active:scale-95">Go live with this look</Link>
          </div>
        </section>

        {/* inner navigation */}
        <nav aria-label="Editing tools" className="min-[1100px]:col-start-1 min-[1100px]:row-start-1 min-[1100px]:sticky min-[1100px]:top-[72px]">
          <div role="tablist" aria-orientation="vertical" aria-label="Editing tools" className="flex gap-1 overflow-x-auto rounded-card border border-line bg-ink-800 p-1.5 min-[1100px]:flex-col min-[1100px]:overflow-visible min-[1100px]:gap-0.5">
            {NAV.map((g) => (
              <div key={g.group} className="flex shrink-0 gap-1 min-[1100px]:flex-col min-[1100px]:gap-0.5">
                <p className="hidden px-3 pb-1 pt-2.5 text-xs font-semibold text-fg-muted min-[1100px]:block">{g.group}</p>
                {g.items.map(({ id, label, Icon }) => (
                  <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`} onClick={() => setTab(id)} data-testid={`tab-${id}`} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold ${tab === id ? 'bg-sun text-ink-950' : 'text-fg-muted hover:bg-ink-700 hover:text-fg'}`}>
                    <Icon size={18} weight={tab === id ? 'fill' : 'regular'} aria-hidden="true" />{label}{edited[id] && <span className={`ml-auto h-1.5 w-1.5 rounded-full ${tab === id ? 'bg-ink-950' : 'bg-sun'}`} role="img" aria-label="Edited" data-testid={`edited-${id}`} />}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </nav>

        {/* inspector: settings of the chosen tool */}
        <div key={tab} className="ed-panel flex min-w-0 flex-col gap-5 rounded-card border border-line bg-ink-900 p-4 min-[1100px]:col-start-3 min-[1100px]:row-start-1 min-[1100px]:max-h-[calc(100vh-96px)] min-[1100px]:overflow-y-auto" data-testid="inspector" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === 'screens' && <ScreensPanel studio={studio} />}
          {tab === 'packs' && <PacksPanel studio={studio} cat={cat} />}
          {tab === 'filters' && <FiltersPanel studio={studio} suggested={SUGGESTED[cat]} />}
          {tab === 'colour' && <ColourPanel studio={studio} />}
          {tab === 'frame' && <FramePanel />}
          {tab === 'quality' && <QualityPanel />}
          {tab === 'keys' && <ShortcutsPanel />}

          {tab === 'templates' && (
            <section className="flex flex-col gap-4" aria-labelledby="h-templates">
              <div><h2 className="text-xl font-semibold">Templates</h2><p className="text-sm text-fg-muted">Each one is shown on the same live picture. Pick one and the preview changes at once.</p></div>
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Template">
                {allTemplates(ov.custom).map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={ov.templateId === x.id} onClick={() => ov.patch({ templateId: x.id, on: x.id === 'safe' ? ov.on : true })} data-testid={`template-${x.id}`}
                    className={`flex flex-col gap-2 rounded-xl border p-1.5 text-left ${ov.templateId === x.id ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
                    <Mini tpl={x} studio={studio} /><span className="px-1 pb-1"><span className="block text-sm font-semibold">{x.name}</span><span className="block text-xs text-fg-muted">{x.blurb}</span></span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {tab === 'text' && (
            <section className="flex flex-col gap-4" aria-labelledby="h-text">
              <div><h2 className="text-xl font-semibold">Titles and text</h2><p className="text-sm text-fg-muted">Words that appear on the picture. Template: <b>{tpl.name}</b>.</p></div>
              <label className="flex flex-col gap-1 text-sm font-semibold">Title<input className={field} value={ov.title} maxLength={46} onChange={(e) => ov.patch({ title: e.target.value })} placeholder="Night shift at the bakery" data-testid="template-title" /></label>
              <label className="flex flex-col gap-1 text-sm font-semibold">Line under the title<input className={field} value={ov.subtitle} maxLength={60} onChange={(e) => ov.patch({ subtitle: e.target.value })} placeholder="Lyon, 4:30 am" /></label>
              <label className="flex flex-col gap-1 text-sm font-semibold">Ticker{!tpl.ticker && <span className="text-xs font-normal text-fg-muted">This template has no ticker line.</span>}<input className={field} value={ov.ticker} maxLength={120} disabled={!tpl.ticker} onChange={(e) => ov.patch({ ticker: e.target.value })} placeholder="Ask me anything in the chat" /></label>
              <label className="flex flex-col gap-1 text-sm font-semibold">Your name on the picture<input className={field} value={ov.watermark} maxLength={24} onChange={(e) => ov.patch({ watermark: e.target.value })} placeholder="@yourname" /></label>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" aria-pressed={caps} onClick={() => { setCaps((v) => !v); if (caps) ov.patch({ caption: '' }) }} className={chip(caps)}>Live captions</button>
                {caps && !capOk && <span className="text-xs text-fg-muted">This browser has no speech recognition. Try Chrome or Safari.</span>}
              </div>
            </section>
          )}

          {tab === 'create' && (
            <section className="flex flex-col gap-4" aria-labelledby="h-create">
              <div><h2 className="text-xl font-semibold">New template</h2><p className="text-sm text-fg-muted">Build your own and keep it. Up to 8.</p></div>
              <Creator studio={studio} />
            </section>
          )}

          {tab === 'looks' && (
            <section className="flex flex-col gap-3" aria-labelledby="h-looks">
              <div><h2 className="text-xl font-semibold">Saved looks</h2><p className="text-sm text-fg-muted">Save your filter, colour, frame, quality and template as one look. Switch with one tap, or keys 1 to 6.</p></div>
              <div className="flex flex-wrap gap-2">
                <input className={`${field} flex-1`} value={lookName} maxLength={20} onChange={(e) => setLookName(e.target.value)} placeholder="Look name, for example Market" aria-label="Look name" data-testid="look-name" />
                <button type="button" disabled={!lookName.trim() || ov.looks.length >= MAX_LOOKS} onClick={() => { ov.saveLook(lookName); setLookName('') }} data-testid="look-save" className="flex items-center gap-1.5 rounded-pill bg-sun px-4 py-2 text-sm font-bold text-ink-950 disabled:bg-ink-700 disabled:text-fg-muted"><Plus size={14} weight="bold" aria-hidden="true" />Save</button>
              </div>
              {ov.looks.length === 0 ? <p className="text-sm text-fg-muted">No saved looks yet. Set up a template, then save it here.</p> : (
                <ul className="flex flex-col gap-2" data-testid="look-list">
                  {ov.looks.map((l, i) => (
                    <li key={l.id} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                      <button type="button" onClick={() => ov.applyLook(l.id)} className="flex min-w-0 items-center gap-2 text-left text-sm font-semibold hover:text-sun"><kbd className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-line text-xs">{i + 1}</kbd><span className="truncate">{l.name}</span></button>
                      <button type="button" onClick={() => ov.removeLook(l.id)} aria-label={`Delete look ${l.name}`} className="text-fg-muted hover:text-[#e5484d]"><Trash size={15} weight="bold" aria-hidden="true" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {tab === 'clip' && (
            <section className="flex flex-col gap-3" aria-labelledby="h-clip">
              <div><h2 className="text-xl font-semibold">Clip</h2><p className="text-sm text-fg-muted">Clips the preview with your edits. Cut, add a title, then download. Nothing is uploaded.</p></div>
              <ClipTool stream={studio.outStream} />
            </section>
          )}

          {tab === 'checks' && (
            <section className="flex flex-col gap-4" aria-labelledby="h-checks">
              <div><h2 className="text-xl font-semibold">Before you go live</h2><p className="text-sm text-fg-muted">In order of what matters most. Fix the first group first.</p></div>
              <div data-testid="checks" className="flex flex-col gap-4">
                {LEVELS.map(([lv, title, sub]) => (
                  <div key={lv} className="flex flex-col gap-2">
                    <div><h3 className="text-sm font-semibold">{title}</h3><p className="text-xs text-fg-muted">{sub}</p></div>
                    <ul className="stagger flex flex-col gap-2">
                      {checks.filter((c) => c.level === lv).map((c, i) => (
                        <li key={i} className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition-colors ${!c.ok && lv === 'must' ? 'border-[#e5484d]/60 bg-[#e5484d]/10' : !c.ok && lv === 'should' ? 'border-sun/50 bg-sun/5' : 'border-line'}`}>
                          {c.ok ? <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[#30a46c]" aria-label="Ready" /> : lv === 'tip' ? <Info size={18} weight="bold" className="mt-0.5 shrink-0 text-sky" aria-label="Good to know" /> : <WarningCircle size={18} weight="fill" className={`mt-0.5 shrink-0 ${lv === 'must' ? 'text-[#e5484d]' : 'text-sun'}`} aria-label="Needs attention" />}
                          <span className="min-w-0 flex-1">{c.text}</span>
                          {!c.ok && c.fix && <button type="button" onClick={() => setTab(c.fix!)} className="shrink-0 rounded-pill border border-line px-2.5 py-0.5 text-xs font-semibold transition-all hover:border-sky active:scale-95">Fix</button>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

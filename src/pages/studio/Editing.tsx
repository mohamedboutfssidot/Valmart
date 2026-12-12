import { useEffect, useRef, useState } from 'react'
import { Lock, UserCircle, Eye, CheckCircle, WarningCircle, Info, Trash, Plus } from '@phosphor-icons/react'
import { useDemo } from '../../store'
import { HostGate } from './Gates'
import { Head } from '../../features/kit'
import { type Category } from '../../data/mock'
import { FAMILIES } from '../../data/taxonomy'
import { MODE_INFO, delayFloor, delayReason, fmtDelay, recommendedDelay, useDelay, modeOf, type DelayMode } from '../../live/delay'
import { DelayDial } from '../../live/DelayUI'
import { OverlayView } from '../../live/overlay/OverlayView'
import { useCaptions } from '../../live/overlay/TemplatePanel'
import { SLATES, allTemplates, useOverlay, MAX_LOOKS, type Look, type Pos, type Lower, type Slate, type Template, type ZoneKind } from '../../live/overlay/templates'
import { ClipTool } from '../../live/clip/ClipTool'
import { useStudio } from '../../live/preview/useStudio'
import { FILTERS, SUGGESTED, estimate, isDefaultColor, isDefaultFrame, useEdit } from '../../live/edit/adjust'
import { ColourPanel, FiltersPanel, FramePanel, PacksPanel, QualityPanel, ShortcutsPanel } from './editing/EditPanels'
import { StudioView, useStudioKeys, type Studio } from '../../live/preview/StudioView'

const ACCENTS = ['#24b1f4', '#fa8f1c', '#e5484d', '#30a46c', '#8e4ec6', '#f5f5f5']
const field = 'w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px] placeholder:text-fg-muted focus:border-sky focus:outline-none'
const card = 'rounded-card border border-line bg-ink-800 p-5'
const chip = (on: boolean) => `rounded-pill border px-3.5 py-1.5 text-sm font-semibold ${on ? 'border-sun bg-sun/15' : 'border-line text-fg-muted hover:border-sky'}`
const SAMPLE = { title: 'Night shift at the bakery', subtitle: 'Lyon · 4:30 am', ticker: 'Ask me anything in the chat' }

/** The one live of the app, with a template drawn over it: every preview shares the same picture. */
function Mini({ tpl, studio }: { tpl: Template; studio: Studio }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const color = useEdit((e) => e.edit.color)
  useEffect(() => {
    const draw = () => { if (ref.current) studio.thumb(ref.current, color) }
    draw(); const t = window.setInterval(draw, 600)
    return () => window.clearInterval(t)
  }, [studio, color])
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
      <div className="grid gap-4 md:grid-cols-[minmax(0,320px)_1fr] min-[1280px]:!grid-cols-1">
        <div className="flex flex-col gap-2"><Mini tpl={draft} studio={studio} /><p className="text-xs text-fg-muted">Preview with a sample title. You write your own when you go live.</p></div>
        <div className="flex flex-col gap-3">
          <input className={field} value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Template name, for example Market day" aria-label="Template name" data-testid="creator-name" />
          {group('Title', lower, setLower, [['none', 'None'], ['bar', 'Bar'], ['tag', 'Place tag']])}
          {group('Position', pos, setPos, [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']])}
          {group('Style', look, setLook, [['solid', 'Solid'], ['glass', 'Glass'], ['outline', 'Outline']])}
          <div className="grid gap-2 sm:grid-cols-3 min-[1280px]:!grid-cols-1">{toggle('Ticker line', ticker, setTicker)}{toggle('Live badge', badge, setBadge)}{toggle('Frame', frame, setFrame)}</div>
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

type TabId = 'packs' | 'modes' | 'quality' | 'filters' | 'colour' | 'frame' | 'look' | 'protect' | 'cards' | 'looks' | 'clip' | 'checks' | 'keys'
/** Every editing tool, in one navigation. */
const NAV: { group: string; items: { id: TabId; label: string }[] }[] = [
  { group: 'Start here', items: [{ id: 'packs', label: 'Recommended set-ups' }] },
  { group: 'Delivery', items: [{ id: 'modes', label: 'Modes and delay' }, { id: 'quality', label: 'Quality and data' }] },
  { group: 'Picture', items: [{ id: 'filters', label: 'Filters' }, { id: 'colour', label: 'Colour' }, { id: 'frame', label: 'Frame and size' }] },
  { group: 'Graphics', items: [{ id: 'look', label: 'Templates and text' }] },
  { group: 'Protect', items: [{ id: 'protect', label: 'Blur and cover' }, { id: 'cards', label: 'Cards for viewers' }] },
  { group: 'Workflow', items: [{ id: 'looks', label: 'Saved looks' }, { id: 'clip', label: 'Clip' }, { id: 'checks', label: 'Before you go live' }, { id: 'keys', label: 'Shortcuts' }] },
]
const KIND_LABEL: Record<ZoneKind, string> = { blur: 'Blur', cover: 'Cover', oval: 'Oval blur' }

export default function Editing() {
  const user = useDemo((s) => s.user)
  if (!user?.isHost) return <HostGate what="Editing" />
  return <EditingStudio />
}

function EditingStudio() {
  const [cat, setCat] = useState<Category>('Discovery')
  const [tab, setTab] = useState<TabId>('packs')
  const [tool, setTool] = useState<ZoneKind | null>(null)
  const { seconds, panic } = useDelay()
  const ov = useOverlay()
  const edit = useEdit((e) => e.edit)
  const studio = useStudio()
  const floor = delayFloor(cat)
  const value = Math.max(seconds, floor)
  const mode = modeOf(value)
  const first = useRef(true)
  const { setTarget } = studio
  useEffect(() => { setTarget(value, first.current); first.current = false }, [value, setTarget])
  useStudioKeys(tool, setTool)
  const [caps, setCaps] = useState(false)
  const capOk = useCaptions(caps, (t) => ov.patch({ caption: t }))
  const [lookName, setLookName] = useState('')
  const tpl = allTemplates(ov.custom).find((t) => t.id === ov.templateId) ?? allTemplates(ov.custom)[0]

  const modeCard = (m: DelayMode, best: string) => (
    <div key={m} className={`rounded-xl border p-3 ${mode === m ? 'border-sun bg-sun/10' : 'border-line'}`}>
      <p className="flex items-baseline justify-between gap-2"><span className="font-semibold">{MODE_INFO[m].label}</span><span className="text-sm tabular-nums text-fg-muted">{MODE_INFO[m].range}</span></p>
      <p className="text-sm text-fg-muted">{MODE_INFO[m].allows}</p>
      <p className="mt-1 text-xs text-fg-muted">Best for: {best}</p>
    </div>
  )
  const fname = edit.filter === 'custom' ? 'Custom' : FILTERS.find((f) => f.id === edit.filter)?.name ?? 'Natural'
  const summary: { tab: TabId; label: string; value: string }[] = [
    { tab: 'modes', label: 'Mode', value: `${MODE_INFO[mode].label}${value ? ` · ${fmtDelay(value)}` : ''}` },
    { tab: 'filters', label: 'Filter', value: fname },
    { tab: 'frame', label: 'Shape', value: `${edit.frame.aspect} · ${edit.quality.height}p` },
    { tab: 'look', label: 'Template', value: ov.on ? tpl.name : 'Off' },
    { tab: 'protect', label: 'Hidden', value: ov.zones.length ? `${ov.zones.length} area${ov.zones.length > 1 ? 's' : ''}` : 'None' },
  ]
  const checks: { ok: boolean | 'info'; text: string }[] = [
    { ok: value >= floor, text: floor ? `Delay respects the ${fmtDelay(floor)} minimum for ${cat}.` : `${cat} has no minimum delay. You are on ${fmtDelay(value)}.` },
    { ok: !ov.on || !!ov.title, text: ov.on ? (ov.title ? 'Template is on and has a title.' : 'Template is on but has no title. Add one in Look.') : 'Template is off. Turn it on with T if you want graphics.' },
    { ok: ov.zones.length > 0 ? true : 'info', text: ov.zones.length ? `${ov.zones.length} area${ov.zones.length > 1 ? 's' : ''} hidden from viewers.` : 'Nothing is hidden yet. Check that no plate, screen or address shows.' },
    { ok: studio.source === 'camera' ? !!studio.stream : 'info', text: studio.source === 'camera' ? (studio.stream ? 'Camera is working.' : 'Camera is starting.') : 'You are on the demo scene. Switch to My camera to test with your own picture.' },
    { ok: !panic, text: panic ? 'Panic blur is on: viewers see nothing. Press P to show the picture.' : 'Panic blur is ready. Press P at any time.' },
    { ok: !!(window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition || !!(window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition ? true : 'info', text: 'Live captions need Chrome, Edge or Safari.' },
    { ok: 'info', text: `You will send ${edit.quality.height}p at ${edit.quality.fps} fps, about ${estimate(edit.quality).mbps} Mbps of upload. Test your connection first.` },
    { ok: 'info', text: `Picture shape: ${edit.frame.aspect}${isDefaultFrame(edit.frame) ? '' : ', with framing changes'}. Colour: ${isDefaultColor(edit.color) ? 'unchanged' : edit.filter === 'custom' ? 'custom' : edit.filter}.` },
    { ok: 'info', text: value > 0 ? `Viewers join the picture ${fmtDelay(value)} after you start. Start a little early.` : 'Live has no delay: nothing can be hidden before viewers see it.' },
  ]

  return (
    <div className="flex flex-col gap-6" data-testid="editing-page">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Head title="Editing" sub="Choose how your live reaches viewers, dress it, hide what should stay private, and see the result as viewers will." />
        <label className="flex items-center gap-2 text-sm font-semibold">Your live is about
          <select value={cat} onChange={(e) => setCat(e.target.value as Category)} className={`${field} w-auto`} data-testid="editing-category">
            {FAMILIES.map((f) => <optgroup key={f.id} label={f.title}>{f.items.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>)}
          </select></label>
      </div>

      <section className="flex flex-wrap items-center gap-2 rounded-card border border-line bg-ink-800 p-2" aria-label="Your set-up" data-testid="summary">
        <span className="px-2 text-sm font-semibold">Your set-up</span>
        {summary.map((c) => (
          <button key={c.tab} type="button" onClick={() => setTab(c.tab)} data-testid={`sum-${c.tab}`} className={`flex items-center gap-2 rounded-pill border px-3 py-1.5 text-sm ${tab === c.tab || (c.tab === 'frame' && tab === 'quality') ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
            <span className="text-fg-muted">{c.label}</span><b className="font-semibold">{c.value}</b>
          </button>
        ))}
        <button type="button" onClick={() => { useEdit.getState().resetAll(); ov.clearZones(); ov.patch({ on: false, slate: null }) }} data-testid="reset-all" className="ml-auto rounded-pill border border-line px-3 py-1.5 text-sm font-semibold text-fg-muted hover:border-[#e5484d] hover:text-fg">Reset all edits</button>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 min-[1280px]:grid-cols-[minmax(0,1fr)_440px]">
      <div className="min-[1280px]:sticky min-[1280px]:top-[72px] min-[1280px]:max-h-[calc(100vh-88px)] min-[1280px]:overflow-y-auto">
        <StudioView studio={studio} delay={value} tool={tool} setTool={setTool} />
      </div>
      <div className="flex min-w-0 flex-col gap-4 rounded-card border border-line bg-ink-900 p-3 md:p-4" data-testid="inspector">
        <nav aria-label="Editing tools" className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tool groups">
            {NAV.map((g) => { const key = g.group.split(' ')[0].toLowerCase(); const on = g.items.some((i) => i.id === tab); return (
              <button key={g.group} type="button" aria-pressed={on} data-testid={`group-${key}`} onClick={() => { if (!on) setTab(g.items[0].id) }} className={`rounded-pill px-3.5 py-1.5 text-sm font-semibold ${on ? 'bg-sun text-ink-950' : 'border border-line text-fg-muted hover:border-sky hover:text-fg'}`}>{g.group}</button>
            ) })}
          </div>
          {NAV.filter((g) => g.items.length > 1 && g.items.some((i) => i.id === tab)).map((g) => (
            <div key={g.group} role="tablist" aria-label={g.group} className="flex flex-wrap gap-1 border-b border-line pb-2">
              {g.items.map((t) => <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} onClick={() => setTab(t.id)} data-testid={`tab-${t.id}`} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${tab === t.id ? 'bg-ink-700 text-fg' : 'text-fg-muted hover:bg-ink-800 hover:text-fg'}`}>{t.label}</button>)}
            </div>
          ))}
        </nav>
      <div className="flex min-w-0 flex-col gap-5">
      {tab === 'packs' && <PacksPanel studio={studio} cat={cat} />}
      {tab === 'filters' && <FiltersPanel studio={studio} suggested={SUGGESTED[cat]} />}
      {tab === 'colour' && <ColourPanel studio={studio} />}
      {tab === 'frame' && <FramePanel />}
      {tab === 'quality' && <QualityPanel />}
      {tab === 'keys' && <ShortcutsPanel />}
      {tab === 'modes' && (
        <section role="tabpanel" id="panel-modes" aria-labelledby="tab-modes" className="flex flex-col gap-4">
          <div><h2 className="text-xl font-semibold">Modes</h2><p className="text-sm text-fg-muted">Live, safe live or studio delay. The host decides.</p></div>
          <section className="grid gap-3 rounded-card border border-line bg-ink-800 p-4 md:grid-cols-3 min-[1280px]:!grid-cols-1" aria-label="Who decides">
        <div className="flex gap-3"><UserCircle size={24} weight="bold" className="mt-0.5 shrink-0 text-sun" aria-hidden="true" /><div><h3 className="font-semibold">You decide the mode</h3><p className="text-sm text-fg-muted">The host sets the delay, before or during a live. Viewers cannot change it or skip ahead.</p></div></div>
        <div className="flex gap-3"><Eye size={24} weight="bold" className="mt-0.5 shrink-0 text-sky" aria-hidden="true" /><div><h3 className="font-semibold">Viewers see a badge</h3><p className="text-sm text-fg-muted">For example “Safe live · 20 s behind”. They still act at once and you see it at once.</p></div></div>
        <div className="flex gap-3"><Lock size={24} weight="bold" className="mt-0.5 shrink-0 text-sun" aria-hidden="true" /><div><h3 className="font-semibold">Valmart sets minimums</h3><p className="text-sm text-fg-muted">Emergency & Rescue: 30 s. Living Alone: 10 s. You can go higher, never lower.</p></div></div>
          </section>

          <div className={`${card} flex flex-wrap items-center justify-between gap-3`}>
            <p className="text-sm"><b>Suggested for {cat}:</b> {fmtDelay(recommendedDelay(cat))} delay{SUGGESTED[cat] ? `, ${SUGGESTED[cat]} colour` : ''}.</p>
            <button type="button" data-testid="apply-suggested" onClick={() => { useDelay.getState().set(recommendedDelay(cat)); if (SUGGESTED[cat]) useEdit.getState().applyFilter(SUGGESTED[cat]) }} className="rounded-pill bg-sun px-4 py-2 text-sm font-bold text-ink-950">Apply suggested set-up</button>
          </div>
          <div className="grid gap-4">
            <DelayDial category={cat} />
            <div className="flex flex-col gap-3">
              <div className="grid gap-3 md:grid-cols-3 min-[1280px]:!grid-cols-1">{modeCard('live', 'travel, events, anything fast')}{modeCard('safe', 'jobs, challenges, city life')}{modeCard('studio', 'private places, rescue, long edits')}</div>
              <div className={`${card} flex flex-col gap-2 text-sm`}>
                <h3 className="font-semibold">How edits reach viewers</h3>
                <p className="flex gap-2"><Info size={16} weight="bold" className="mt-0.5 shrink-0 text-sky" aria-hidden="true" /><span><b>Safety is instant.</b> Blur, covers, cards and panic apply at once to everything still on its way, even footage you already shot.</span></p>
                <p className="flex gap-2"><Info size={16} weight="bold" className="mt-0.5 shrink-0 text-sky" aria-hidden="true" /><span><b>Style follows the picture.</b> Titles, tickers and templates appear with the scene you wrote them over, so nothing looks early.</span></p>
                <p className="flex gap-2"><Info size={16} weight="bold" className="mt-0.5 shrink-0 text-sky" aria-hidden="true" /><span><b>Changing the delay is smooth.</b> Viewers speed up or slow down slightly. The picture never jumps.</span></p>
              </div>
              <div className={`${card} flex flex-col gap-2`} data-testid="family-defaults">
                <h3 className="text-sm font-semibold">Suggested delay by family</h3>
                {FAMILIES.map((f) => { const d = Math.min(...f.items.map(recommendedDelay)); return <p key={f.id} className="flex justify-between gap-2 text-sm"><span>{f.title}</span><span className="tabular-nums text-fg-muted">{fmtDelay(d)}</span></p> })}
                <p className="text-xs text-fg-muted">For {cat}: suggested {fmtDelay(recommendedDelay(cat))}{floor ? `, minimum ${fmtDelay(floor)}` : ''}. Now set to {fmtDelay(value)}.{delayReason(cat) ? ` ${delayReason(cat)}` : ''}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {tab === 'look' && (
        <section role="tabpanel" id="panel-look" aria-labelledby="tab-look" className="flex flex-col gap-5">
          <div><h2 className="text-xl font-semibold">Look</h2><p className="text-sm text-fg-muted">Pick a template, write your lines, and watch the studio above. It changes at once.</p></div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6 min-[1280px]:!grid-cols-2" role="radiogroup" aria-label="Template">
            {allTemplates(ov.custom).map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={ov.templateId === x.id} onClick={() => ov.patch({ templateId: x.id, on: x.id === 'safe' ? ov.on : true })} data-testid={`template-${x.id}`}
                className={`flex flex-col gap-2 rounded-xl border p-2 text-left ${ov.templateId === x.id ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
                <Mini tpl={x} studio={studio} /><span className="px-1 pb-1"><span className="block text-sm font-semibold">{x.name}</span><span className="block text-xs text-fg-muted">{x.blurb}</span></span>
              </button>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-2 min-[1280px]:!grid-cols-1">
            <label className="flex flex-col gap-1 text-sm font-semibold">Title<input className={field} value={ov.title} maxLength={46} onChange={(e) => ov.patch({ title: e.target.value })} placeholder="Night shift at the bakery" data-testid="template-title" /></label>
            <label className="flex flex-col gap-1 text-sm font-semibold">Line under the title<input className={field} value={ov.subtitle} maxLength={60} onChange={(e) => ov.patch({ subtitle: e.target.value })} placeholder="Lyon, 4:30 am" /></label>
            <label className="flex flex-col gap-1 text-sm font-semibold">Ticker{!tpl.ticker && <span className="text-xs font-normal text-fg-muted">This template has no ticker line.</span>}<input className={field} value={ov.ticker} maxLength={120} disabled={!tpl.ticker} onChange={(e) => ov.patch({ ticker: e.target.value })} placeholder="Ask me anything in the chat" /></label>
            <label className="flex flex-col gap-1 text-sm font-semibold">Your name on the picture<input className={field} value={ov.watermark} maxLength={24} onChange={(e) => ov.patch({ watermark: e.target.value })} placeholder="@yourname" /></label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" aria-pressed={caps} onClick={() => { setCaps((v) => !v); if (caps) ov.patch({ caption: '' }) }} className={chip(caps)}>Live captions</button>
            {caps && !capOk && <span className="text-xs text-fg-muted">This browser has no speech recognition. Try Chrome or Safari.</span>}
          </div>
          <details className={card}><summary className="cursor-pointer text-lg font-semibold">Create your own template</summary><div className="mt-4"><Creator studio={studio} /></div></details>
        </section>
      )}

      {tab === 'protect' && (
        <section role="tabpanel" id="panel-protect" aria-labelledby="tab-protect" className="flex flex-col gap-4">
          <div><h2 className="text-xl font-semibold">Protect</h2><p className="text-sm text-fg-muted">Choose Blur, Cover or Oval under the studio, then drag on your picture. Zones stay where you put them. Viewers never see what is under them.</p></div>
          {ov.zones.length === 0 ? <p className={`${card} text-sm text-fg-muted`}>No hidden areas yet. Press B, then drag over a plate, a screen or a face.</p> : (
            <ul className="flex flex-col gap-2" data-testid="zone-list">
              {ov.zones.map((z, i) => (
                <li key={z.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                  <span className="text-sm font-semibold">Area {i + 1} · {KIND_LABEL[z.kind]} · {Math.round(z.w)}% × {Math.round(z.h)}%</span>
                  <span className="flex items-center gap-2">
                    {(['blur', 'cover', 'oval'] as ZoneKind[]).map((k) => <button key={k} type="button" aria-pressed={z.kind === k} onClick={() => ov.updateZone(z.id, { kind: k })} className={chip(z.kind === k)}>{KIND_LABEL[k]}</button>)}
                    <button type="button" onClick={() => ov.removeZone(z.id)} aria-label={`Remove area ${i + 1}`} className="grid h-8 w-8 place-items-center rounded-full border border-line hover:border-[#e5484d]"><Trash size={15} weight="bold" aria-hidden="true" /></button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-fg-muted">Keys: P panic, T template, B blur, C cover, V oval, Z undo, 1 to 6 looks, Esc clears the card.</p>
          <p className="text-xs text-fg-muted">Up to 8 areas. Blur, cover and panic work in every mode, including Live. In Live there is no time to react, so draw them before you start.</p>
        </section>
      )}

      {tab === 'looks' && (
        <section role="tabpanel" id="panel-looks" aria-labelledby="tab-looks" className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div><h2 className="text-xl font-semibold">Saved looks</h2><p className="text-sm text-fg-muted">Save your filter, colour, frame, template, text and hidden areas as one look. Switch with one tap, or keys 1 to 6.</p></div>
            <div className="flex flex-wrap gap-2">
              <input className={`${field} max-w-xs`} value={lookName} maxLength={20} onChange={(e) => setLookName(e.target.value)} placeholder="Look name, for example Market" aria-label="Look name" data-testid="look-name" />
              <button type="button" disabled={!lookName.trim() || ov.looks.length >= MAX_LOOKS} onClick={() => { ov.saveLook(lookName); setLookName('') }} data-testid="look-save" className="flex items-center gap-1.5 rounded-pill bg-sun px-4 py-2 text-sm font-bold text-ink-950 disabled:bg-ink-700 disabled:text-fg-muted"><Plus size={14} weight="bold" aria-hidden="true" />Save current look</button>
            </div>
            {ov.looks.length === 0 ? <p className="text-sm text-fg-muted">No saved looks yet. Set up a template, then save it here.</p> : (
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 min-[1280px]:!grid-cols-1" data-testid="look-list">
                {ov.looks.map((l, i) => (
                  <li key={l.id} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                    <button type="button" onClick={() => ov.applyLook(l.id)} className="flex min-w-0 items-center gap-2 text-left text-sm font-semibold hover:text-sun"><kbd className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-line text-xs">{i + 1}</kbd><span className="truncate">{l.name}</span></button>
                    <button type="button" onClick={() => ov.removeLook(l.id)} aria-label={`Delete look ${l.name}`} className="text-fg-muted hover:text-[#e5484d]"><Trash size={15} weight="bold" aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {tab === 'cards' && (
        <section role="tabpanel" id="panel-cards" aria-labelledby="tab-cards" className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div><h2 className="text-xl font-semibold">Cards for viewers</h2><p className="text-sm text-fg-muted">Cover the whole picture with a message while you fix something. It shows at once, in every mode.</p></div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 min-[1280px]:!grid-cols-2">
              {(Object.keys(SLATES) as Slate[]).map((k) => (
                <button key={k} type="button" aria-pressed={ov.slate === k} onClick={() => ov.patch({ slate: ov.slate === k ? null : k })} data-testid={`slate-${k}`} className={`rounded-xl border p-3 text-left ${ov.slate === k ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
                  <span className="mb-2 block h-1 w-10 rounded-full" style={{ background: SLATES[k].tone }} /><span className="block text-sm font-semibold">{SLATES[k].title}</span><span className="block text-xs text-fg-muted">{ov.slate === k ? 'Showing. Tap to remove.' : SLATES[k].line}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {tab === 'clip' && (
        <section role="tabpanel" id="panel-clip" aria-labelledby="tab-clip" className="flex flex-col gap-3">
          <div><h2 className="text-xl font-semibold">Clip</h2><p className="text-sm text-fg-muted">Clips the studio picture with your edits. Cut, add a title or blur, then download. Nothing is uploaded.</p></div>
          <div className="max-w-xl"><ClipTool stream={studio.outStream} /></div>
        </section>
      )}

      {tab === 'checks' && (
        <section role="tabpanel" id="panel-checks" aria-labelledby="tab-checks" className="flex flex-col gap-3">
          <div><h2 className="text-xl font-semibold">Before you go live</h2><p className="text-sm text-fg-muted">A quick look at what could surprise you or your viewers.</p></div>
          <ul className="flex flex-col gap-2" data-testid="checks">
            {checks.map((c, i) => (
              <li key={i} className="flex items-start gap-2.5 rounded-xl border border-line px-3 py-2.5 text-sm">
                {c.ok === true ? <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[#30a46c]" aria-label="Ready" /> : c.ok === 'info' ? <Info size={18} weight="bold" className="mt-0.5 shrink-0 text-sky" aria-label="Good to know" /> : <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-sun" aria-label="Needs attention" />}
                <span>{c.text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>
      </div>
      </div>
    </div>
  )
}

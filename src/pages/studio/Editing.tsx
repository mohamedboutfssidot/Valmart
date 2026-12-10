import { useState } from 'react'
import { Lock, UserCircle, Eye } from '@phosphor-icons/react'
import { useDemo } from '../../store'
import { HostGate } from './Gates'
import { Head } from '../../features/kit'
import { CATEGORIES, type Category } from '../../data/mock'
import { FAMILIES } from '../../data/taxonomy'
import { MODE_INFO, delayFloor, fmtDelay, recommendedDelay, useDelay, modeOf, type DelayMode } from '../../live/delay'
import { DelayDial } from '../../live/DelayUI'
import { TemplatePanel } from '../../live/overlay/TemplatePanel'
import { OverlayView } from '../../live/overlay/OverlayView'
import { allTemplates, useOverlay, type Lower, type Template } from '../../live/overlay/templates'
import { ClipTool } from '../../live/clip/ClipTool'

const ACCENTS = ['#24b1f4', '#fa8f1c', '#e5484d', '#30a46c', '#8e4ec6', '#f5f5f5']
const field = 'w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px] placeholder:text-fg-muted focus:border-sky focus:outline-none'
const card = 'rounded-card border border-line bg-ink-800 p-5'

/** A sample picture to judge a template on. */
function Sample({ tpl, label }: { tpl?: Template; label: string }) {
  const { title, on, ticker } = useOverlay()
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-line" style={{ background: 'linear-gradient(180deg,#31465c 0%,#a58a86 58%,#d9a46c 100%)' }} role="img" aria-label={label}>
      <svg viewBox="0 0 160 90" className="absolute inset-0 h-full w-full" aria-hidden="true"><g fill="#4b5668" opacity=".85">{[6, 22, 38, 58, 74, 96, 116, 134].map((x, i) => <rect key={x} x={x} y={46 - (i % 3) * 8} width="14" height={44 + (i % 3) * 8} />)}</g></svg>
      <OverlayView tpl={tpl} />
      {!tpl && !on && <span className="absolute inset-0 grid place-items-center bg-ink-950/40 text-sm font-semibold text-white">Template is off</span>}
      {!tpl && on && !title && !ticker && <span className="absolute right-3 top-3 rounded-pill bg-ink-950/70 px-2.5 py-1 text-xs text-white">Write a title to see it here</span>}
    </div>
  )
}

function Creator() {
  const { saveCustom, custom, removeCustom, templateId, patch } = useOverlay()
  const [name, setName] = useState('')
  const [lower, setLower] = useState<Lower>('bar')
  const [ticker, setTicker] = useState(false)
  const [badge, setBadge] = useState(true)
  const [frame, setFrame] = useState(false)
  const [accent, setAccent] = useState(ACCENTS[0])
  const draft: Template = { id: 'draft', name: name || 'My template', blurb: '', lower, ticker, badge, frame, accent }
  const toggle = (label: string, v: boolean, set: (b: boolean) => void) => (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 text-sm font-semibold">{label}
      <input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} className="h-4 w-4 accent-[var(--sun)]" /></label>
  )
  return (
    <section className={`${card} flex flex-col gap-4`} aria-label="Create a template" data-testid="template-creator">
      <div><h2 className="text-lg font-semibold">Create your own template</h2><p className="text-sm text-fg-muted">Pick the parts, see it on a sample picture, then save it. You write the title and ticker when you go live.</p></div>
      <Sample tpl={{ ...draft }} label="Preview of your template" />
      <input className={field} value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Template name, for example Market day" aria-label="Template name" data-testid="creator-name" />
      <div role="radiogroup" aria-label="Title style" className="flex flex-wrap gap-2">
        {([['none', 'No title'], ['bar', 'Title bar'], ['tag', 'Place tag']] as [Lower, string][]).map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={lower === k} onClick={() => setLower(k)} className={`rounded-pill border px-3.5 py-1.5 text-sm font-semibold ${lower === k ? 'border-sun bg-sun/15' : 'border-line text-fg-muted hover:border-sky'}`}>{l}</button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-3">{toggle('Ticker line', ticker, setTicker)}{toggle('Live badge', badge, setBadge)}{toggle('Frame', frame, setFrame)}</div>
      <div role="radiogroup" aria-label="Accent colour" className="flex items-center gap-2"><span className="text-sm font-semibold">Colour</span>
        {ACCENTS.map((c) => <button key={c} type="button" role="radio" aria-checked={accent === c} aria-label={c} onClick={() => setAccent(c)} className={`h-7 w-7 rounded-full border-2 ${accent === c ? 'border-white' : 'border-transparent'}`} style={{ background: c }} />)}
      </div>
      <button type="button" disabled={!name.trim()} onClick={() => { saveCustom({ name: name.trim(), blurb: 'Your template.', lower, ticker, badge, frame, accent }); setName('') }} data-testid="creator-save"
        className="self-start rounded-pill bg-sun px-5 py-2.5 font-display text-sm font-bold text-ink-950 active:scale-95 disabled:bg-ink-700 disabled:text-fg-muted">Save and use</button>
      {custom.length > 0 && (
        <div className="flex flex-col gap-2"><h3 className="text-sm font-semibold">Your templates</h3>
          {custom.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2" data-testid="my-template">
              <span className="flex items-center gap-2 text-sm font-semibold"><span className="h-3 w-3 rounded-full" style={{ background: t.accent }} />{t.name}{templateId === t.id && <span className="text-xs text-sun-soft">in use</span>}</span>
              <span className="flex gap-3 text-sm font-semibold"><button type="button" onClick={() => patch({ templateId: t.id, on: true })} className="text-sky-deep hover:underline">Use</button><button type="button" onClick={() => removeCustom(t.id)} className="text-fg-muted hover:underline">Delete</button></span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default function Editing() {
  const user = useDemo((s) => s.user)
  const [cat, setCat] = useState<Category>('Discovery')
  const { seconds } = useDelay()
  const { templateId, custom } = useOverlay()
  if (!user?.isHost) return <HostGate what="Editing" />
  const floor = delayFloor(cat)
  const value = Math.max(seconds, floor)
  const mode = modeOf(value)
  const modeCard = (m: DelayMode) => (
    <div key={m} className={`rounded-xl border p-3 ${mode === m ? 'border-sun bg-sun/10' : 'border-line'}`}>
      <p className="flex items-baseline justify-between gap-2"><span className="font-semibold">{MODE_INFO[m].label}</span><span className="text-sm tabular-nums text-fg-muted">{MODE_INFO[m].range}</span></p>
      <p className="text-sm text-fg-muted">{MODE_INFO[m].allows}</p>
    </div>
  )
  return (
    <div className="flex flex-col gap-8" data-testid="editing-page">
      <Head title="Editing" sub="Choose how your live reaches viewers, dress it with a template, hide what should stay private, and clip a moment." />

      <section className={`${card} grid gap-4 md:grid-cols-2`} aria-label="Who decides">
        <div className="flex gap-3"><UserCircle size={28} weight="bold" className="mt-0.5 shrink-0 text-sun" aria-hidden="true" /><div><h2 className="text-lg font-semibold">You decide the mode</h2><p className="text-sm text-fg-muted">The host picks the delay, before or during a live. Viewers cannot change it or skip ahead. That keeps your edits, blur and captions in place for everyone.</p></div></div>
        <div className="flex gap-3"><Eye size={28} weight="bold" className="mt-0.5 shrink-0 text-sky" aria-hidden="true" /><div><h2 className="text-lg font-semibold">Viewers see a badge</h2><p className="text-sm text-fg-muted">They see for example “Safe live · 20 s behind”. They still act at once, and you see it at once. Your reply reaches them with the picture.</p></div></div>
        <div className="flex gap-3 md:col-span-2"><Lock size={28} weight="bold" className="mt-0.5 shrink-0 text-sun" aria-hidden="true" /><div><h2 className="text-lg font-semibold">Some minimums are set by Valmart</h2><p className="text-sm text-fg-muted">Emergency & Rescue lives always run at least 30 s behind, and Living Alone at least 10 s. You can go higher, never lower.</p></div></div>
      </section>

      <section className="flex flex-col gap-4" aria-label="Modes">
        <div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-xl font-semibold">Modes</h2>
          <label className="flex items-center gap-2 text-sm font-semibold">Category
            <select value={cat} onChange={(e) => setCat(e.target.value as Category)} className={`${field} w-auto`} data-testid="editing-category">
              {FAMILIES.map((f) => <optgroup key={f.id} label={f.title}>{f.items.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>)}
            </select></label>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,360px)_1fr]">
          <DelayDial category={cat} />
          <div className="flex flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-3">{(['live', 'safe', 'studio'] as DelayMode[]).map(modeCard)}</div>
            <div className={`${card} flex flex-col gap-2`} data-testid="family-defaults">
              <h3 className="text-sm font-semibold">Suggested delay by family</h3>
              {FAMILIES.map((f) => { const d = Math.min(...f.items.map(recommendedDelay)); return <p key={f.id} className="flex justify-between gap-2 text-sm"><span>{f.title}</span><span className="tabular-nums text-fg-muted">{fmtDelay(d)}</span></p> })}
              <p className="text-xs text-fg-muted">For {cat}: suggested {fmtDelay(recommendedDelay(cat))}{floor ? `, minimum ${fmtDelay(floor)}` : ''}. Now set to {fmtDelay(value)}.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4" aria-label="Templates">
        <h2 className="text-xl font-semibold">Templates</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <div className={`${card} flex flex-col gap-3`}>
              <h3 className="text-sm font-semibold">What viewers see now</h3>
              <Sample label="Preview of your live with the current template" />
              <p className="text-xs text-fg-muted">Template in use: {allTemplates(custom).find((t) => t.id === templateId)?.name ?? 'Clean'}.</p>
            </div>
            <Creator />
          </div>
          <TemplatePanel />
        </div>
      </section>

      <section className="flex flex-col gap-4" aria-label="Clips">
        <h2 className="text-xl font-semibold">Clips</h2>
        <div className="max-w-xl"><ClipTool /></div>
      </section>
    </div>
  )
}

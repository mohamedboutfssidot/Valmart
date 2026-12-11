import { useEffect, useRef, useState } from 'react'
import { Eraser, EyeSlash, Subtitles } from '@phosphor-icons/react'
import { useEdit, isDefaultEdit } from '../edit/adjust'
import { SLATES, allTemplates, templateOf, useOverlay, type Slate, type ZoneKind } from './templates'
import { useDelay } from '../delay'

/** Live captions from the host's microphone, where the browser offers speech recognition. */
export function useCaptions(on: boolean, push: (t: string) => void) {
  const [ok, setOk] = useState(true)
  useEffect(() => {
    if (!on) return
    const SR = (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }) // eslint-disable-line @typescript-eslint/no-explicit-any
    const C = SR.SpeechRecognition ?? SR.webkitSpeechRecognition
    if (!C) { setOk(false); return }
    const r = new C(); r.continuous = true; r.interimResults = true
    r.onresult = (e: any) => push(Array.from(e.results as ArrayLike<any>).slice(-1).map((x) => x[0].transcript).join(' ').trim()) // eslint-disable-line @typescript-eslint/no-explicit-any
    r.onend = () => { try { r.start() } catch { /* already running */ } }
    try { r.start() } catch { /* not allowed yet */ }
    return () => { r.onend = null; try { r.stop() } catch { /* stopped */ } }
  }, [on, push])
  return ok
}

const input = 'w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px] placeholder:text-fg-muted focus:border-sky focus:outline-none'

/** Host tool: pick a template, write your lines, add blur zones, use the panic blur. Everything applies while live. */
export function TemplatePanel({ onApply, className = '' }: { onApply?: (on: boolean) => void; className?: string }) {
  const st = useOverlay()
  const { panic, setPanic } = useDelay()
  const [caps, setCaps] = useState(false)
  const [kind, setKind] = useState<ZoneKind>('blur')
  const capOk = useCaptions(caps, (t) => st.patch({ caption: t }))
  const box = useRef<HTMLButtonElement>(null)
  const t = templateOf(st.templateId)
  // the picture is drawn only when something needs drawing
  const edit = useEdit((e) => e.edit)
  const needs = st.on || st.zones.length > 0 || panic || !!st.slate || !isDefaultEdit(edit)
  useEffect(() => { onApply?.(needs) }, [needs, onApply])
  const addZone = (ev: React.MouseEvent<HTMLButtonElement>) => {
    const r = ev.currentTarget.getBoundingClientRect()
    const cx = ((ev.clientX - r.left) / r.width) * 100, cy = ((ev.clientY - r.top) / r.height) * 100
    st.addZone({ x: Math.max(0, Math.min(76, cx - 12)), y: Math.max(0, Math.min(70, cy - 15)), w: 24, h: 30, kind })
  }
  return (
    <section className={`flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-4 ${className}`} aria-label="Templates and blur" data-testid="template-panel">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Template</h2>
        <button type="button" role="switch" aria-checked={st.on} onClick={() => st.patch({ on: !st.on })} data-testid="template-on" className={`rounded-pill px-3.5 py-1 text-sm font-bold ${st.on ? 'bg-sun text-ink-950' : 'border border-line text-fg-muted'}`}>{st.on ? 'On air' : 'Off'}</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {allTemplates(st.custom).map((x) => (
          <button key={x.id} type="button" aria-pressed={st.templateId === x.id} onClick={() => st.patch({ templateId: x.id, on: x.id === 'safe' ? st.on : true })} data-testid={`template-${x.id}`}
            className={`rounded-xl border px-3 py-2 text-left ${st.templateId === x.id ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
            <span className="block text-sm font-semibold">{x.name}</span><span className="block text-xs text-fg-muted">{x.blurb}</span>
          </button>
        ))}
      </div>
      {t.lower !== 'none' && (
        <div className="flex flex-col gap-2">
          <input className={input} value={st.title} maxLength={46} onChange={(e) => st.patch({ title: e.target.value })} placeholder="Title, for example Night shift at the bakery" aria-label="Title" data-testid="template-title" />
          <input className={input} value={st.subtitle} maxLength={60} onChange={(e) => st.patch({ subtitle: e.target.value })} placeholder="Line under the title" aria-label="Line under the title" />
          {t.ticker && <input className={input} value={st.ticker} maxLength={120} onChange={(e) => st.patch({ ticker: e.target.value })} placeholder="Ticker, for example Ask me in the chat" aria-label="Ticker line" />}
        </div>
      )}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Hide areas</h3>
          <span role="radiogroup" aria-label="Kind of area" className="flex gap-1">{(['blur', 'cover', 'oval'] as ZoneKind[]).map((k) => <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`rounded-pill border px-2.5 py-0.5 text-xs font-semibold ${kind === k ? 'border-sun bg-sun/15' : 'border-line text-fg-muted'}`}>{k === 'blur' ? 'Blur' : k === 'cover' ? 'Cover' : 'Oval'}</button>)}</span>
          {st.canUndo && <button type="button" onClick={st.undoZones} className="text-xs font-semibold text-sky-deep hover:underline">Undo</button>}{st.zones.length > 0 && <button type="button" onClick={st.clearZones} className="flex items-center gap-1 text-xs font-semibold text-sky-deep hover:underline"><Eraser size={14} aria-hidden="true" />Clear all</button>}</div>
        <button ref={box} type="button" onClick={addZone} aria-label="Tap the preview to blur that area" data-testid="zone-pad" className="relative aspect-video w-full overflow-hidden rounded-xl border border-dashed border-line bg-ink-900 text-xs text-fg-muted">
          <span className="absolute inset-0 grid place-items-center">Tap to blur an area</span>
          {st.zones.map((z) => <span key={z.id} role="button" tabIndex={0} aria-label="Remove this blur zone" onClick={(e) => { e.stopPropagation(); st.removeZone(z.id) }} onKeyDown={(e) => { if (e.key === 'Enter') st.removeZone(z.id) }} className="absolute rounded-md border border-sky bg-sky/25" style={{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.w}%`, height: `${z.h}%` }} />)}
        </button>
      </div>
      {st.looks.length > 0 && (
        <div className="flex flex-col gap-1.5"><h3 className="text-sm font-semibold">Looks</h3>
          <div className="flex flex-wrap gap-1.5">{st.looks.map((l) => <button key={l.id} type="button" onClick={() => st.applyLook(l.id)} className="rounded-pill border border-line px-3 py-1 text-sm font-semibold hover:border-sky">{l.name}</button>)}</div></div>
      )}
      <div className="flex flex-col gap-1.5"><h3 className="text-sm font-semibold">Card for viewers</h3>
        <div className="flex flex-wrap gap-1.5">{(Object.keys(SLATES) as Slate[]).map((k) => <button key={k} type="button" aria-pressed={st.slate === k} onClick={() => st.patch({ slate: st.slate === k ? null : k })} className={`rounded-pill border px-3 py-1 text-sm font-semibold ${st.slate === k ? 'border-sun bg-sun/15' : 'border-line hover:border-sky'}`}>{SLATES[k].title}</button>)}</div></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={panic} onClick={() => setPanic(!panic)} data-testid="panic" className={`flex items-center gap-1.5 rounded-pill px-4 py-2 text-sm font-bold ${panic ? 'bg-sun text-ink-950' : 'border border-line hover:border-sun'}`}><EyeSlash size={16} weight="bold" aria-hidden="true" />{panic ? 'Show the picture again' : 'Panic blur'}</button>
        <button type="button" aria-pressed={caps} onClick={() => { setCaps((v) => !v); if (caps) st.patch({ caption: '' }) }} className={`flex items-center gap-1.5 rounded-pill px-4 py-2 text-sm font-semibold ${caps ? 'border border-sun bg-sun/10' : 'border border-line hover:border-sky'}`}><Subtitles size={16} weight="bold" aria-hidden="true" />Live captions</button>
      </div>
      {caps && !capOk && <p className="text-xs text-fg-muted">This browser has no speech recognition. Try Chrome or Safari.</p>}
      <p className="text-xs text-fg-muted">Drawn on your own device while you stream. Changes show on the picture at once.</p>
    </section>
  )
}

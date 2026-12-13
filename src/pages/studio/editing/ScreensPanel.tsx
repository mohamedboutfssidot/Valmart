import { useEffect, useRef } from 'react'
import { Eye, EyeSlash, ArrowCounterClockwise } from '@phosphor-icons/react'
import { OverlayView } from '../../../live/overlay/OverlayView'
import { ETAS, SLATES, SLATE_STYLES, slateInfo, useOverlay, type Slate, type SlateStyle } from '../../../live/overlay/templates'
import { useEdit } from '../../../live/edit/adjust'
import type { Studio } from '../../../live/preview/useStudio'

const ORDER: Slate[] = ['soon', 'brb', 'net', 'tech', 'privacy', 'quiet', 'end']
const WHEN: Record<Slate, string> = {
  soon: 'Before you start', brb: 'A short pause', net: 'When the internet drops', tech: 'When something breaks',
  privacy: 'A private moment', quiet: 'A calm moment', end: 'When you finish',
}
const field = 'w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px] focus:border-sky focus:outline-none'

function Preview({ studio, slate, style }: { studio: Studio; slate: Slate; style: SlateStyle }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const color = useEdit((e) => e.edit.color)
  useEffect(() => { if (ref.current) studio.thumb(ref.current, color) }, [studio.thumb, studio.sampleN, color]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-ink-950 text-[6px]" aria-hidden="true">
      <canvas ref={ref} width={320} height={180} className={`absolute inset-0 h-full w-full ${style === 'glass' ? 'blur-[2px]' : ''}`} />
      <OverlayView sample={{ title: '', subtitle: '', ticker: '', slate, slateStyle: style }} />
    </div>
  )
}

/** Full-picture screens the host can put up at any moment, in three looks. */
export function ScreensPanel({ studio }: { studio: Studio }) {
  const ov = useOverlay()
  const sel = ov.slate
  const edit = (k: Slate, p: Partial<{ title: string; line: string }>) => ov.patch({ slateTexts: { ...ov.slateTexts, [k]: { ...slateInfo(k, ov.slateTexts), ...p } } })
  const reset = (k: Slate) => { const t = { ...ov.slateTexts }; delete t[k]; ov.patch({ slateTexts: t }) }
  return (
    <section className="flex flex-col gap-5" aria-labelledby="h-screens" data-testid="screens">
      <div><h2 id="h-screens" className="text-xl font-semibold">Screens</h2><p className="text-sm text-fg-muted">A message that covers or sits over your picture. Put one up when you need a moment. Viewers see it at once.</p></div>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">Look</h3>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Screen look">
          {(Object.keys(SLATE_STYLES) as SlateStyle[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={ov.slateStyle === k} onClick={() => ov.patch({ slateStyle: k })} data-testid={`slate-style-${k}`}
              className={`flex flex-col gap-1.5 rounded-xl border p-2 text-left transition-all duration-200 active:scale-[.97] ${ov.slateStyle === k ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
              <Preview studio={studio} slate="net" style={k} />
              <span className="text-sm font-bold">{SLATE_STYLES[k].name}</span>
              <span className="text-[11px] leading-snug text-fg-muted">{SLATE_STYLES[k].note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">How long will it take?</h3>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Waiting time">
          {ETAS.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={ov.slateEta === m} onClick={() => ov.patch({ slateEta: m })} data-testid={`eta-${m}`}
              className={`rounded-pill border px-3.5 py-1.5 text-sm font-semibold transition-all duration-150 active:scale-95 ${ov.slateEta === m ? 'border-sun bg-sun/15' : 'border-line text-fg-muted hover:border-sky'}`}>{m ? `About ${m} min` : 'Do not say'}</button>
          ))}
        </div>
        <p className="text-xs text-fg-muted">Viewers see “Back in about {ov.slateEta || 5} min” on pauses and breaks. It never counts down, so you are not held to a time.</p>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line px-3.5 py-3 text-sm transition-colors hover:border-sky">
        <input type="checkbox" checked={ov.autoNet} onChange={(e) => ov.patch({ autoNet: e.target.checked })} data-testid="auto-net" className="mt-0.5 h-4 w-4 accent-[var(--sun)]" />
        <span><b>Show “Waiting for the connection” by itself</b><span className="block text-xs text-fg-muted">When your internet drops, viewers see this screen instead of a frozen picture. It leaves when you are back.</span></span>
      </label>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">Your screens</h3>
        <ul className="stagger grid grid-cols-2 gap-2.5">
          {ORDER.map((k) => {
            const info = slateInfo(k, ov.slateTexts)
            const on = sel === k
            const changed = !!ov.slateTexts[k]
            return (
              <li key={k} className={`flex flex-col gap-2 rounded-xl border p-2 transition-colors duration-200 ${on ? 'border-sun bg-sun/10' : 'border-line'}`} data-testid={`screen-${k}`}>
                <Preview studio={studio} slate={k} style={ov.slateStyle} />
                <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1"><p className="text-[13px] font-bold leading-tight">{info.title}</p><p className="text-[11px] text-fg-muted">{WHEN[k]}</p></div>
                  <button type="button" aria-pressed={on} onClick={() => ov.patch({ slate: on ? null : k })} data-testid={`screen-show-${k}`}
                    className={`flex shrink-0 items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-bold transition-all duration-150 active:scale-95 ${on ? 'bg-sun text-ink-950' : 'border border-line hover:border-sky'}`}>
                    {on ? <EyeSlash size={13} weight="bold" aria-hidden="true" /> : <Eye size={13} weight="bold" aria-hidden="true" />}{on ? 'Take down' : 'Show'}
                  </button>
                </div>
                <details className="group text-sm">
                  <summary className="cursor-pointer list-none text-xs font-semibold text-fg-muted transition-colors hover:text-fg">Change the words{changed && <span className="ml-1.5 rounded-pill bg-sky/20 px-1.5 text-[10px] text-sky">edited</span>}</summary>
                  <div className="mt-2 flex flex-col gap-1.5">
                    <input value={info.title} maxLength={40} onChange={(e) => edit(k, { title: e.target.value })} aria-label={`${SLATES[k].title} title`} className={field} data-testid={`screen-title-${k}`} />
                    <input value={info.line} maxLength={90} onChange={(e) => edit(k, { line: e.target.value })} aria-label={`${SLATES[k].title} line`} className={field} />
                    {changed && <button type="button" onClick={() => reset(k)} className="flex items-center gap-1 self-start text-xs font-semibold text-fg-muted hover:text-fg"><ArrowCounterClockwise size={12} aria-hidden="true" />Back to the original words</button>}
                  </div>
                </details>
                </div>
              </li>
            )
          })}
        </ul>
        <p className="text-xs text-fg-muted">Press Esc to take the screen down. A screen shows on your picture here too, so you can see what viewers see.</p>
      </div>
    </section>
  )
}

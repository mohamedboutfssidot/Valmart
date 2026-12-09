import { Clock, Lock } from '@phosphor-icons/react'
import { MODE_INFO, STOPS, delayFloor, delayReason, fmtDelay, modeOf, recommendedDelay, useDelay } from './delay'
import type { Category } from '../data/mock'
import type { ToolEngine } from './useToolEngine'

/** Host side: how far behind the picture is for viewers. One dial, three named zones. */
export function DelayDial({ category, className = '' }: { category: Category; className?: string }) {
  const { seconds, set } = useDelay()
  const floor = delayFloor(category)
  const rec = recommendedDelay(category)
  const value = Math.max(seconds, floor)
  const mode = modeOf(value)
  const why = delayReason(category)
  return (
    <section className={`flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-4 ${className}`} aria-label="Delay" data-testid="delay-dial">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Clock size={18} weight="bold" aria-hidden="true" />Delay</h2>
        <span className="rounded-pill bg-sun px-3 py-0.5 text-sm font-bold tabular-nums text-ink-950" data-testid="delay-value">{MODE_INFO[mode].label}{value ? ` · ${fmtDelay(value)}` : ''}</span>
      </div>
      <div role="radiogroup" aria-label="Delay in seconds" className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {STOPS.map((n) => {
          const locked = n < floor
          return (
            <button key={n} type="button" role="radio" aria-checked={value === n} disabled={locked} onClick={() => set(n)} data-testid={`delay-${n}`}
              className={`shrink-0 rounded-pill border px-3 py-1.5 text-sm font-semibold tabular-nums ${value === n ? 'border-sun bg-sun/15 text-fg' : 'border-line text-fg-muted'} ${locked ? 'opacity-40' : 'hover:border-sky'}`}>
              {fmtDelay(n)}
            </button>
          )
        })}
      </div>
      <p className="text-sm text-fg-muted">{MODE_INFO[mode].allows}</p>
      {floor > 0 && why && <p className="flex items-start gap-1.5 text-xs text-fg-muted"><Lock size={13} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />{why}</p>}
      {value !== rec && floor === 0 && <button type="button" onClick={() => set(rec)} className="self-start text-sm font-semibold text-sky-deep hover:underline">Use the suggested delay for {category}: {fmtDelay(rec)}</button>}
      {value > 0 && <p className="text-xs text-fg-muted">Viewers act now and you see it at once. Your reply reaches their screen {fmtDelay(value)} later, with the picture. Tool windows stay open {fmtDelay(value)} longer.</p>}
    </section>
  )
}

/** Viewer side: a small badge on the video when the picture runs behind the host. */
export function DelayBadge({ e }: { e: ToolEngine }) {
  if (!e.behind) return null
  const m = MODE_INFO[modeOf(e.behind)]
  return (
    <span className="pointer-events-none absolute left-3 top-3 z-[8] flex items-center gap-1.5 rounded-pill bg-ink-950/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur" data-testid="delay-badge" title="Your taps reach the host now. The host's reply shows with the picture.">
      <Clock size={12} weight="bold" aria-hidden="true" />{m.label} · {fmtDelay(e.behind)} behind
    </span>
  )
}

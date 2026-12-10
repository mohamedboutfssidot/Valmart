import { templateOf, useOverlay, type Template } from './templates'

/** The template drawn in the page, over a video. Same look as compose.ts, for previews and for the simulated viewers. */
/** `tpl` previews a template that is not saved yet. */
export function OverlayView({ tpl }: { tpl?: Template } = {}) {
  const stored = useOverlay()
  const st = tpl ? { ...stored, on: true } : stored
  const t = tpl ?? templateOf(st.templateId)
  const showTicker = st.on && t.ticker && !!st.ticker
  return (
    <div className="pointer-events-none absolute inset-0 z-[5]" aria-hidden="true" data-testid="overlay-view">
      {st.zones.map((z) => <span key={z.id} className="absolute backdrop-blur-xl bg-ink-950/20" style={{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.w}%`, height: `${z.h}%` }} />)}
      {st.on && t.frame && <span className="absolute inset-0 border-2" style={{ borderColor: t.accent }} />}
      {st.on && t.badge && <span className="absolute left-[3%] top-[4%] rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: t.accent }}>LIVE</span>}
      {st.on && t.lower !== 'none' && (st.title || st.subtitle) && (
        <div className="absolute left-[3%] flex max-w-[70%] overflow-hidden rounded-md bg-ink-950/85 text-white" style={{ bottom: showTicker ? '14%' : '6%' }}>
          <span className="w-1 shrink-0" style={{ background: t.accent }} />
          <div className="min-w-0 px-2.5 py-1.5"><p className="truncate text-[13px] font-bold leading-tight">{st.title}</p>{st.subtitle && <p className="truncate text-[11px] text-white/75">{st.subtitle}</p>}</div>
        </div>
      )}
      {showTicker && <div className="absolute inset-x-0 bottom-0 truncate px-[3%] py-1 text-[12px] font-semibold text-white" style={{ background: t.accent }}>{st.ticker}</div>}
      {st.on && st.caption && <span className="absolute left-1/2 -translate-x-1/2 rounded-md bg-black/70 px-2.5 py-1 text-[12px] font-semibold text-white" style={{ bottom: showTicker ? '22%' : '14%' }}>{st.caption}</span>}
    </div>
  )
}

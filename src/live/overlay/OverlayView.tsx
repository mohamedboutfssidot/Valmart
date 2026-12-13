import { SLATE_KICKER, slateEtaText, slateInfo, templateOf, useOverlay, type Template, type Slate, type SlateStyle } from './templates'

/** The template drawn in the page, over a video. Same look as compose.ts, for previews and for the simulated viewers. */
/** `tpl` previews a template that is not saved yet. */
export function OverlayView({ tpl, sample }: { tpl?: Template; sample?: { title: string; subtitle: string; ticker: string; slate?: Slate | null; slateStyle?: SlateStyle } } = {}) {
  const stored = useOverlay()
  const st = tpl || sample ? { ...stored, on: true, slate: null, zones: [], caption: '', ...(sample ?? {}) } : stored
  const t = tpl ?? templateOf(st.templateId, st.custom)
  const showTicker = st.on && t.ticker && !!st.ticker
  const pos = t.pos === 'center' ? 'left-1/2 -translate-x-1/2' : t.pos === 'right' ? 'right-[3%]' : 'left-[3%]'
  const look = t.look === 'glass' ? 'bg-white/15 backdrop-blur-md ring-1 ring-white/30' : t.look === 'outline' ? 'bg-ink-950/35 ring-2' : 'bg-ink-950/85'
  const slate = st.slate ? slateInfo(st.slate, st.slateTexts) : null
  return (
    <div className="pointer-events-none absolute inset-0 z-[5]" aria-hidden="true" data-testid="overlay-view">
      {st.zones.map((z) => (
        <span key={z.id} className={`absolute ${z.kind === 'cover' ? 'bg-[#0b0f18]' : 'backdrop-blur-xl bg-ink-950/20'} ${z.kind === 'oval' ? 'rounded-[50%]' : z.kind === 'cover' ? 'rounded-md' : ''}`} style={{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.w}%`, height: `${z.h}%` }} />
      ))}
      {st.on && t.frame && <span className="absolute inset-0 border-2" style={{ borderColor: t.accent }} />}
      {st.on && t.badge && <span className="absolute left-[3%] top-[4%] rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: t.accent }}>LIVE</span>}
      {st.on && st.watermark && <span className="absolute right-[3%] top-[4%] text-[11px] font-bold text-white/75">{st.watermark}</span>}
      {st.on && t.lower !== 'none' && (st.title || st.subtitle) && (
        <div className={`absolute flex max-w-[70%] overflow-hidden rounded-md text-white ${pos} ${look}`} style={{ bottom: showTicker ? '14%' : '6%', ...(t.look === 'outline' ? { ['--tw-ring-color' as string]: t.accent } : {}) }}>
          {t.look !== 'outline' && <span className="w-1 shrink-0" style={{ background: t.accent }} />}
          <div className="min-w-0 px-2.5 py-1.5"><p className="truncate text-[13px] font-bold leading-tight">{st.title}</p>{st.subtitle && <p className="truncate text-[11px] text-white/75">{st.subtitle}</p>}</div>
        </div>
      )}
      {showTicker && <div className="absolute inset-x-0 bottom-0 truncate px-[3%] py-1 text-[12px] font-semibold text-white" style={{ background: t.accent }}>{st.ticker}</div>}
      {st.on && st.caption && <span className="absolute left-1/2 -translate-x-1/2 rounded-md bg-black/70 px-2.5 py-1 text-[12px] font-semibold text-white" style={{ bottom: showTicker ? '22%' : '14%' }}>{st.caption}</span>}
      {slate && (st.slateStyle === 'strip' ? (
        <div className="pop-in absolute inset-x-[4%] bottom-[5%] flex items-stretch gap-3 rounded-xl bg-ink-950/90 px-3 py-2 text-left text-white backdrop-blur"><span className="w-1 shrink-0 rounded-full" style={{ background: slate.tone }} /><div className="min-w-0"><p className="truncate text-[0.95em] font-extrabold">{slate.title}</p><p className="truncate text-[0.75em] text-white/80">{slate.line}</p></div></div>
      ) : (
        <div className={`fade-in absolute inset-0 grid place-items-center px-[6%] text-center text-white ${st.slateStyle === 'dark' ? 'bg-ink-950/97' : 'bg-ink-950/45 backdrop-blur-xl'}`}>
          <div className={`pop-in flex w-full max-w-[34em] flex-col items-center gap-[0.6em] rounded-[1.4em] px-[1.6em] py-[1.4em] ${st.slateStyle === 'dark' ? '' : 'border border-white/25 bg-white/10 shadow-2xl backdrop-blur-md'}`}>
            <span className="flex items-center gap-[0.5em] rounded-full px-[0.9em] py-[0.25em] text-[0.7em] font-bold uppercase tracking-wider text-ink-950" style={{ background: slate.tone }}><span className="h-[0.6em] w-[0.6em] animate-pulse rounded-full bg-ink-950/70" aria-hidden="true" />{SLATE_KICKER[st.slate!]}</span>
            <p className="text-[1.5em] font-extrabold leading-tight tracking-tight">{slate.title}</p>
            <p className="max-w-[28em] text-[0.82em] leading-snug text-white/80">{slate.line}</p>
            {slateEtaText(st.slate!, st.slateEta) && <span className="rounded-full bg-white/15 px-[1em] py-[0.3em] text-[0.75em] font-bold tabular-nums">{slateEtaText(st.slate!, st.slateEta)}</span>}
          </div>
        </div>
      ))}
    </div>
  )
}

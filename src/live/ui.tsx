import { useState } from 'react'
import { ToolIcon } from './ToolIcon'
import { Gesture, GiftArt } from './theme'
import { GIFTS } from '../data/live'
import { describe, type ToolEngine } from './useToolEngine'
import { kitLabel, MODES, MODE_NOTE, type Mode } from './tools'
import { fmtDelay } from './delay'
import { DelayBadge } from './DelayUI'
import { useDelay } from './delay'
import { OverlayView } from './overlay/OverlayView'

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

/* ---------- pace chips: Stay here / Move on ---------- */
export function PaceChips({ e, compact = false, onVideo = false, iconOnly = false }: { e: ToolEngine; compact?: boolean; onVideo?: boolean; iconOnly?: boolean }) {
  const stay = Math.round(e.stay)
  const chip = (which: 'stay' | 'move', label: string, pct: number) => (
    <button
      type="button"
      onClick={() => e.setPace(which)}
      aria-pressed={e.mineStay === which}
      aria-label={label}
      title={which === 'stay' ? 'Vote to stay here a little longer' : 'Vote to move on to the next spot'}
      className={`lt-btn tabular-nums ${compact ? (iconOnly ? '!h-10 !min-w-0 !gap-1 !rounded-full !px-2.5 !py-0 !text-[11px] !leading-none' : '!px-2.5 !py-1.5 !text-[11px]') : ''} ${onVideo ? '!border-white/30 !bg-black/75 !text-white backdrop-blur-md' : ''}`}
    >
      <span className="lt-fill" style={{ width: `${pct}%` }} />
      <Gesture name={which} size={iconOnly ? 17 : compact ? 14 : 16} />
      {!iconOnly && <span>{label}</span>}<b className="font-bold opacity-80">{pct}%</b>
    </button>
  )
  return <div className={`${iconOnly ? 'contents' : 'flex gap-2'} max-sm:col-span-2 ${iconOnly ? '' : 'max-sm:[&>*]:flex-1'}`}>{chip('stay', 'Stay here', stay)}{chip('move', 'Move on', 100 - stay)}</div>
}

/* ---------- pins ("Look here") laid over the video ---------- */
export function PinLayer({ e, armed, onDone }: { e: ToolEngine; armed: boolean; onDone?: () => void }) {
  const place = (ev: React.MouseEvent<HTMLDivElement>) => {
    if (!armed) return
    const r = ev.currentTarget.getBoundingClientRect()
    const rot = !!ev.currentTarget.closest('[data-rot="1"]')  // full screen turned sideways on a phone held upright
    if (rot) e.addPin(((ev.clientY - r.top) / r.height) * 100, ((r.right - ev.clientX) / r.width) * 100)
    else e.addPin(((ev.clientX - r.left) / r.width) * 100, ((ev.clientY - r.top) / r.height) * 100)
    onDone?.()
  }
  return (
    <div
      onClick={place}
      className={`absolute inset-0 z-[7] ${armed ? 'cursor-crosshair' : 'pointer-events-none'}`}
      role={armed ? 'button' : undefined}
      aria-label={armed ? 'Tap the image to place a Look here pin' : undefined}
    >
      {armed && <span className="fade-in pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 lt-btn is-on !px-3 !py-1.5 !text-xs">Tap the image to place your pin</span>}
      {e.pins.map((p) => (
        <span key={p.id} className="lt-pinlife pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <span className="lt-pin" style={{ color: p.mine ? 'rgb(var(--sun-rgb))' : 'rgb(var(--sky-rgb))', transform: `scale(${1 + Math.min(p.n, 30) * 0.02})` }}>
            <i /><i /><i />
            <span className="absolute inset-[6px] rounded-full bg-current shadow-[0_0_0_3px_rgba(255,255,255,.85)]" />
          </span>
          {(p.n >= 3 || p.mine || !!p.age) && <span className="whitespace-nowrap rounded-pill bg-ink-950/85 px-1.5 py-0.5 text-[10px] font-bold text-fg">{p.mine ? 'You' : `×${p.n}`}{p.age ? ` · −${p.age}s` : ''}</span>}
        </span>
      ))}
    </div>
  )
}

/* ---------- effects drawn inside the video frame ---------- */
export function VideoEffects({ e }: { e: ToolEngine }) {
  const a = e.active
  const sound = a && !a.closed && a.def.sound
  const panic = useDelay((x) => x.panic)
  return (
    <>
      <DelayBadge e={e} />
      {e.mode !== 'remote' && <OverlayView />}
      {panic && <div className="fade-in pointer-events-none absolute inset-0 z-[9] flex items-center justify-center bg-ink-950/30 backdrop-blur-2xl" data-testid="panic-blur"><span className="rounded-pill bg-ink-950/90 px-4 py-2 text-sm font-semibold">The host paused the picture for a moment</span></div>}
      <div className="pointer-events-none absolute inset-0 z-[6] bg-black transition-opacity duration-700" style={{ opacity: e.dim > 0 ? 0.74 : 0 }} />
      {e.dim > 0 && <span className="fade-in pointer-events-none absolute left-1/2 top-1/2 z-[6] -translate-x-1/2 -translate-y-1/2 rounded-pill bg-ink-950/80 px-4 py-2 text-sm font-semibold">The light is off · {e.dim}s</span>}
      {e.blur > 0 && (
        <div className="fade-in pointer-events-none absolute inset-0 z-[6] flex items-start justify-center bg-ink-950/20 pt-14 backdrop-blur-[3px]">
          <span className="rounded-pill bg-ink-950/90 px-3.5 py-1.5 text-xs font-semibold">Exact location hidden to protect this place · {e.blur}s</span>
        </div>
      )}
      {sound && (
        <span className="fade-in pointer-events-none absolute bottom-28 left-3 z-[6] flex items-center gap-2 rounded-pill bg-ink-950/80 px-3 py-1.5 text-xs font-semibold backdrop-blur sm:bottom-20">
          <span className="flex h-3.5 items-end gap-0.5" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className="eq-bar block w-0.5 rounded-full bg-sun" style={{ animationDelay: `${i * 0.13}s` }} />)}</span>
          Sound: {sound}
        </span>
      )}
      {e.rewind > 0 && (
        <button type="button" onClick={e.backToLive} className="absolute left-1/2 top-14 z-10 -translate-x-1/2 rounded-pill bg-sun px-3.5 py-1.5 text-xs font-bold text-ink-950 shadow">
          {e.rewind} s behind live · Back to live
        </button>
      )}
      {e.notice && <span className="pop-in pointer-events-none absolute left-1/2 top-24 z-10 -translate-x-1/2 rounded-pill bg-ink-950/90 px-4 py-2 text-xs font-semibold backdrop-blur">{e.notice}</span>}
    </>
  )
}

/* ---------- the tool card (one at a time) ----------
   Design B, "glass on the video": a dark frosted panel, the tool name small above a clear question,
   a round countdown, pill answers with their share inline. One accent (orange), no borders, no ornaments. */
function SliderBody({ e, locked }: { e: ToolEngine; locked: boolean }) {
  const a = e.active!
  const d = a.def
  const [v, setV] = useState(Math.round(((d.min ?? 0) + (d.max ?? 10)) / 2))
  const min = d.min ?? 0
  const max = d.max ?? 10
  const fmt = (x: number) => (d.unit === '$' ? `$${x.toFixed(1)}` : x.toFixed(1))
  const shown = locked || a.mine !== null || a.closed
  if (shown) {
    return (
      <div className="tg-slide">
        <div className="tg-track"><span style={{ width: `${(a.avg / max) * 100}%` }} /></div>
        <div className="tg-slide-row"><span>Room average</span><b key={Math.round(a.avg * 10)}>{fmt(a.avg)}</b></div>
        {a.mine !== null && <span className="tg-note">Your answer: {d.unit === '$' ? `$${a.mine}` : a.mine}</span>}
      </div>
    )
  }
  return (
    <div className="tg-slide tg-slide-in">
      <input type="range" min={min} max={max} value={v} onChange={(ev) => setV(Number(ev.target.value))} aria-label={d.prompt} className="tg-range" style={{ ['--v' as string]: `${((v - min) / (max - min || 1)) * 100}%` }} />
      <b className="tg-val" key={v}>{d.unit === '$' ? `$${v}` : v}</b>
      <button type="button" onClick={() => e.answer(v)} className="tg-send">Send</button>
    </div>
  )
}

const KIND_LABEL: Record<string, string> = { choice: 'Vote', question: 'Question', slider: 'Scale', pin: 'Pin', mission: 'Mission', lock: 'Quiet' }

export function ToolCard({ e, variant = 'viewer', className = '', compact = false }: { e: ToolEngine; variant?: 'viewer' | 'host'; className?: string; compact?: boolean }) {
  const a = e.active
  const host = variant === 'host'
  if (!a) {
    return (
      <section className={`tg tg-idle ${compact ? 'tg-compact' : ''} ${className}`} aria-label="Host tool">
        <span className="tg-name"><span className="tg-wait" aria-hidden="true"><i /><i /><i /></span>{kitLabel(e.kit)} kit</span>
        <p className="tg-q">{host ? 'Nothing on air' : 'No tool right now'}</p>
        <p className="tg-note">{host ? 'Launch a tool from the list. One at a time, the next waits in the queue.' : e.mode === 'remote' ? 'The host launches tools live. They appear here.' : `The host launches one now and then. Next in about ${Math.max(1, e.autoIn)} s.`}</p>
      </section>
    )
  }
  const d = a.def
  const total = a.counts.reduce((x, y) => x + y, 0) || 1
  const res = a.closed ? describe(a) : null
  const locked = host || a.closed
  const urgent = !a.closed && a.left <= 5
  const frac = a.closed ? 0 : a.left / a.total
  const rows = (d.kind === 'choice' || d.kind === 'question') && (d.options!.length > 2 || d.options!.some((o) => o.length > 16))
  const lead = a.counts.indexOf(Math.max(...a.counts))
  return (
    <section key={`${d.id}-${e.done}`} className={`tg ${compact ? 'tg-compact' : ''} ${a.closed ? 'is-closed' : ''} ${a.mine !== null ? 'is-answered' : ''} ${className}`} data-kind={d.kind} aria-label={d.name} data-counts={a.counts.join(',')} data-n={a.n} style={{ ['--p' as string]: frac }}>
      {!a.closed && <span className="tg-time" aria-hidden="true" />}
      <div className="tg-head">
        <span className="tg-tile" aria-hidden="true"><ToolIcon def={d} size={20} /></span>
        <div className="tg-title">
          <span className="tg-name">{KIND_LABEL[d.kind] ?? 'Tool'} · {d.name}{host && <span className="tg-air"><i aria-hidden="true" />On air</span>}</span>
          <h3 className="tg-q">{d.prompt}</h3>
        </div>
        <span className={`tg-ring ${urgent ? 'is-urgent' : ''}`}>
          <svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true"><circle cx="17" cy="17" r="14" className="tg-ring-bg" /><circle cx="17" cy="17" r="14" className="tg-ring-fg" strokeDasharray="88" style={{ strokeDashoffset: 88 * (1 - frac) }} transform="rotate(-90 17 17)" /></svg>
          <i aria-hidden="true">{a.closed ? '' : a.left}</i>
          <span className="sr-only">{a.closed ? 'Closed' : `${a.left}s`}</span>
        </span>
      </div>

      {(d.kind === 'choice' || d.kind === 'question') && (
        <div className={rows ? 'tg-rows' : 'tg-chips'}>
          {d.options!.map((o, i) => {
            const pct = Math.round((a.counts[i] / total) * 100)
            const won = res?.win === i
            const shown = a.mine !== null || a.closed
            return (
              <button key={o} type="button" disabled={locked || a.mine !== null} onClick={() => e.answer(i)} style={{ ['--i' as string]: i }} className={`tg-chip ${rows ? 'tg-row' : ''} ${a.mine === i ? 'is-mine' : ''} ${won ? 'is-won' : ''} ${shown ? 'is-shown' : ''}`}>
                <span className="tg-fill" style={{ width: `${shown ? pct : 0}%` }} aria-hidden="true" />
                <span className="tg-chip-t">{rows && <em className="tg-key" aria-hidden="true">{String.fromCharCode(65 + i)}</em>}<span className="tg-lab">{o}</span><b className="tabular-nums">{shown || host ? `${pct}%` : ''}</b></span>
              </button>
            )
          })}
        </div>
      )}
      {(d.kind === 'choice' || d.kind === 'question') && (
        <p className="tg-meta"><span><b className="tabular-nums">{a.n}</b> {a.n === 1 ? 'answer' : 'answers'}</span>{(host || a.mine !== null || a.closed) && a.n > 0 && <span className="tg-lead">Leading: <b>{d.options![lead]}</b></span>}{!host && !a.closed && a.mine === null && <span className="tg-hint">Tap one to answer</span>}</p>
      )}
      {d.kind === 'slider' && <SliderBody e={e} locked={locked} />}
      {d.kind === 'pin' && <p className="tg-line">{a.mine !== null ? 'Pin placed.' : host ? 'Viewers are tapping the image.' : 'Tap the video to place your pin.'} <b className="tabular-nums">{a.n}</b> pins so far</p>}
      {d.kind === 'mission' && (
        host || a.closed ? <p className="tg-line"><b className="tabular-nums">{a.n}</b> viewers took part</p>
          : <div className="tg-act"><button type="button" disabled={a.mine !== null} onClick={() => e.answer(1)} className={`tg-done ${a.mine !== null ? 'is-done' : ''}`}>{a.mine !== null ? 'Thanks' : d.save ? 'Save to my journal' : 'Done'}</button><span className="tg-note">{a.n} took part</span></div>
      )}
      {d.kind === 'lock' && <p className="tg-line">{a.closed ? 'The chat is open again.' : `Chat is paused for ${a.left} s so the scene keeps its tension.`}</p>}

      {res && (
        <div className="tg-res">
          <p className="tg-res-h">{res.headline}</p>
          {res.detail && <p className="tg-res-d">{res.detail}</p>}
        </div>
      )}
      {host && !a.closed && <button type="button" onClick={e.skip} className="tg-ghost">Close now</button>}
      {!host && e.behind > 0 && a.mine !== null && (
        <p className="tg-note" data-testid="sent-note">{a.closed ? 'The host has replied.' : a.left > 0 ? `Sent. The host sees it now. Their reply reaches you in about ${fmtDelay(e.behind)}.` : 'Sent. Waiting for the host’s reply on the picture.'}</p>
      )}
      {host && e.hostLag > 0 && !a.closed && <p className="tg-note">Viewers see this {fmtDelay(e.hostLag)} after you, so the window stays open {fmtDelay(e.hostLag)} longer.</p>}
      {!compact && !host && e.queue.length > 0 && <p className="tg-note">Next in queue: {e.queue.map((q) => q.name).join(', ')}</p>}
    </section>
  )
}

/* ---------- display mode ---------- */
export function ModeSwitch({ mode, onChange, className = '' }: { mode: Mode; onChange: (m: Mode) => void; className?: string }) {
  const i = MODES.indexOf(mode)
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="relative grid rounded-pill border border-line p-1" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }} role="tablist" aria-label="Interaction mode">
        <span className="absolute bottom-1 left-1 top-1 rounded-pill bg-sun transition-transform duration-300 [transition-timing-function:cubic-bezier(.3,1.2,.5,1)]" style={{ width: 'calc((100% - 8px) / 3)', transform: `translateX(${i * 100}%)` }} />
        {MODES.map((m) => (
          <button key={m} type="button" role="tab" aria-selected={m === mode} onClick={() => onChange(m)} className={`relative z-10 rounded-pill py-1.5 text-[13px] font-bold transition-colors duration-300 ${m === mode ? 'text-ink-950' : 'text-fg-muted'}`}>{m}</button>
        ))}
      </div>
      <p className="px-1 text-xs text-fg-muted">{MODE_NOTE[mode]}</p>
    </div>
  )
}

/* ---------- live map: route + where viewers look ---------- */
export function LiveMap({ e, className = '' }: { e: ToolEngine; className?: string }) {
  return (
    <section className={`rounded-card border border-line bg-ink-800 p-3 ${className}`} aria-label="Live map">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-fg-muted">Live map · where the room looks</p>
      <svg viewBox="0 0 330 110" width="100%" role="img" aria-label="Walking route with viewer heat" className="rounded-xl bg-ink-900">
        <path d="M10 92 C60 92 70 42 120 52 S190 86 232 56" fill="none" stroke="var(--sky)" strokeWidth="3" strokeLinecap="round" />
        <path d="M232 56 S292 32 320 26" fill="none" stroke="var(--line)" strokeWidth="3" strokeDasharray="5 5" strokeLinecap="round" />
        <circle cx="232" cy="56" r="14" fill="var(--sun)" opacity=".22" /><circle cx="232" cy="56" r="6" fill="var(--sun)" />
        {e.pins.map((p) => <circle key={p.id} cx={150 + p.x * 1.6} cy={20 + p.y * 0.8} r={4 + Math.min(p.n, 20) * 0.35} fill={p.mine ? 'var(--sun)' : 'var(--sky)'} opacity=".55" />)}
      </svg>
    </section>
  )
}

/** A small line at the top of the video when someone sends a gift. The gift itself lives in the chat. */
export function GiftToast({ bursts }: { bursts: { id: number; emoji: string; who: string; name: string }[] }) {
  // only gifts of 200 coins and more are shown on the video; every gift appears in the chat
  const list = bursts.filter((b) => (GIFTS.find((g) => g.emoji === b.emoji)?.cost ?? 0) >= 200).slice(-3)
  if (!list.length) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 top-12 z-10 flex flex-col items-center gap-1.5 px-3" aria-live="polite">
      {list.map((b, i) => {
        const big = (GIFTS.find((g) => g.emoji === b.emoji)?.cost ?? 0) >= 300
        return (
          <span key={b.id} style={{ opacity: i === list.length - 1 ? 1 : 0.7 }} data-testid="gift-toast" className={`gift-toast inline-flex max-w-full items-center gap-2 rounded-pill py-1 pl-1.5 pr-3.5 text-xs text-white backdrop-blur ${big ? 'is-big' : 'bg-ink-950/65'}`}>
            <span className="gt-ic inline-flex"><GiftArt emoji={b.emoji} size={big ? 26 : 22} /></span>
            <span className="truncate"><b className="font-semibold">{b.who}</b> sent {b.name}</span>
          </span>
        )
      })}
    </div>
  )
}
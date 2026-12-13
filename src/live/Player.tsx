// Play/pause and a seek line for the live video, as on YouTube.
// PlayerSync sits inside the video slot and drives its <video>; PlayButton and SeekBar read the shared state.
import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { Pause, Play } from '@phosphor-icons/react'

interface PlayerState { paused: boolean; t: number; dur: number; seekable: boolean; buffered: number }
export const usePlayer = create<PlayerState>(() => ({ paused: false, t: 0, dur: 0, seekable: false, buffered: 0 }))
const api = { seek: (_s: number) => undefined as void, toggle: () => undefined as void }
export const togglePlay = () => api.toggle()
export const seekTo = (s: number) => api.seek(s)

export const fmtTime = (s: number) => { const t = Math.max(0, Math.floor(s)); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60; return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(x).padStart(2, '0')}` }

/** Put this inside the video slot. It finds the slot's <video>, keeps the state up to date and listens to the keys. */
export function PlayerSync() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const slot = ref.current?.parentElement
    if (!slot) return
    const vids = () => Array.from(slot.querySelectorAll('video'))
    const main = () => vids().find((v) => v.currentSrc || v.srcObject) ?? vids()[0]
    let paused = false
    const apply = () => { slot.classList.toggle('vm-paused', paused); vids().forEach((v) => { if (paused) v.pause(); else void v.play?.().catch(() => undefined) }) }
    api.toggle = () => { paused = !paused; usePlayer.setState({ paused }); apply() }
    api.seek = (s) => { const v = main(); if (v && Number.isFinite(v.duration)) { v.currentTime = Math.min(Math.max(0, s), v.duration - 0.05); usePlayer.setState({ t: v.currentTime }) } }
    const read = () => {
      const v = main()
      if (!v) return
      const dur = v.duration, seekable = Number.isFinite(dur) && dur > 0 && !v.srcObject
      const b = v.buffered, end = b.length ? b.end(b.length - 1) : 0
      usePlayer.setState({ t: v.currentTime || 0, dur: seekable ? dur : 0, seekable, buffered: seekable ? end : 0 })
      if (paused && !v.paused) v.pause()
    }
    const id = window.setInterval(read, 250)
    const onKey = (ev: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null
      if (el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable)) return
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return
      const st = usePlayer.getState()
      if (ev.code === 'KeyK' || (ev.code === 'Space' && el === document.body)) { ev.preventDefault(); api.toggle() }
      else if (st.seekable && (ev.code === 'ArrowLeft' || ev.code === 'ArrowRight')) api.seek(st.t + (ev.code === 'ArrowLeft' ? -5 : 5))
      else if (st.seekable && (ev.code === 'KeyJ' || ev.code === 'KeyL')) api.seek(st.t + (ev.code === 'KeyJ' ? -10 : 10))
    }
    window.addEventListener('keydown', onKey)
    return () => { window.clearInterval(id); window.removeEventListener('keydown', onKey); slot.classList.remove('vm-paused'); api.toggle = () => undefined; api.seek = () => undefined; usePlayer.setState({ paused: false, t: 0, dur: 0, seekable: false, buffered: 0 }) }
  }, [])
  const paused = usePlayer((s) => s.paused)
  return <div ref={ref} className="pointer-events-none absolute inset-0 z-[5]">{paused && <span className="vm-ppill">Paused</span>}</div>
}

export function PlayButton({ className = '' }: { className?: string }) {
  const paused = usePlayer((s) => s.paused)
  return (
    <button type="button" onClick={togglePlay} aria-label={paused ? 'Play' : 'Pause'} title={paused ? 'Play (K)' : 'Pause (K)'} data-testid="play-btn" className={className}>
      {paused ? <Play size={20} weight="fill" aria-hidden="true" /> : <Pause size={20} weight="fill" aria-hidden="true" />}
    </button>
  )
}

/** The line under the video: click or drag to go back or forward. A real live feed cannot be rewound, so it shows a full red line. */
export function SeekBar({ className = '' }: { className?: string }) {
  const { t, dur, seekable, buffered } = usePlayer()
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef(false)
  const [hov, setHov] = useState<number | null>(null)
  const at = (x: number) => { const r = box.current!.getBoundingClientRect(); return Math.min(1, Math.max(0, (x - r.left) / r.width)) * dur }
  const pct = seekable ? (t / dur) * 100 : 100
  return (
    <div className={`group flex items-center gap-3 ${className}`} data-testid="seekbar">
      <span className="w-12 text-right text-xs tabular-nums text-fg-muted">{seekable ? fmtTime(t) : 'Live'}</span>
      <div ref={box} role="slider" tabIndex={seekable ? 0 : -1} aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Math.round(t)} aria-valuetext={seekable ? `${fmtTime(t)} of ${fmtTime(dur)}` : 'Live'} aria-disabled={!seekable}
        onPointerDown={(e) => { if (!seekable) return; drag.current = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); seekTo(at(e.clientX)) }}
        onPointerMove={(e) => { if (seekable) setHov(at(e.clientX) / dur); if (drag.current) seekTo(at(e.clientX)) }}
        onPointerLeave={() => setHov(null)}
        onPointerUp={() => { drag.current = false }}
        onKeyDown={(e) => { if (!seekable) return; if (e.key === 'ArrowLeft') { e.preventDefault(); seekTo(t - 5) } if (e.key === 'ArrowRight') { e.preventDefault(); seekTo(t + 5) } }}
        className={`relative flex h-7 flex-1 touch-none items-center ${seekable ? 'cursor-pointer' : 'cursor-default'}`}>
        <div className="relative h-1 w-full rounded-full bg-white/25 transition-all group-hover:h-1.5">
          <div className="absolute inset-y-0 left-0 rounded-full bg-white/35" style={{ width: `${seekable ? (buffered / dur) * 100 : 0}%` }} />
          <div className="absolute inset-y-0 left-0 rounded-full bg-[#e91916]" style={{ width: `${pct}%` }} />
          {seekable && hov !== null && <span className="pointer-events-none absolute -top-8 -translate-x-1/2 rounded-md bg-black/85 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white shadow-lg" style={{ left: `${hov * 100}%` }}>{fmtTime(hov * dur)}</span>}
          {seekable && <span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-[#e91916] transition-transform group-hover:scale-100 group-focus-within:scale-100" style={{ left: `${pct}%` }} />}
        </div>
      </div>
      <span className="w-12 text-xs tabular-nums text-fg-muted">{seekable ? fmtTime(dur) : ''}</span>
    </div>
  )
}

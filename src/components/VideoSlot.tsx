import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Stream } from '../data/mock'
import { useClip } from '../video/clips'
import { clipFor, useManifest } from '../video/manifest'
import { SoundToggle, useSound } from '../video/sound'
import { useLib } from '../video/library'
import { clearClock, setClock } from '../video/clock'

const posterOf = (clip: string) => (/\/video\.mp4$/.test(clip) ? clip.replace(/video\.mp4$/, 'poster.jpg') : undefined)
const warmed = new Set<string>()
/** Starts downloading a clip into the browser cache so it plays at once when opened. */
export function warm(clip?: string) {
  if (!clip || warmed.has(clip) || typeof fetch === 'undefined') return
  warmed.add(clip)
  fetch(clip, { cache: 'force-cache' }).catch(() => warmed.delete(clip))
}

function rng(seed: number) {
  let s = seed * 9301 + 49297
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280)
}

function Skyline({ seed, shade, base, count }: { seed: number; shade: string; base: number; count: number }) {
  const r = rng(seed)
  const w = 160 / count
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const h = 10 + r() * 30
        return <rect key={i} x={i * w} y={base - h} width={w + 0.4} height={h + 90} fill={shade} />
      })}
    </>
  )
}

/** A clip that plays with its sound (when the browser allows it). */
function ClipPlayer({ clip, onMissing, fit, id }: { id: string; clip: string; onMissing: () => void; fit: string }) {
  const on = useSound((s) => s.on)
  const tick = useSound((s) => s.tick)
  const volume = useSound((s) => s.volume)
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.muted = !on
    el.volume = volume
    const r = el.play()
    if (r) r.then(() => useSound.setState({ blocked: false })).catch(() => { el.muted = true; useSound.setState({ blocked: on }); void el.play().catch(() => undefined) })
  }, [clip, on, tick, volume])
  useEffect(() => () => clearClock(id), [id, clip])
  return <video ref={ref} onTimeUpdate={(e) => setClock(id, e.currentTarget.currentTime)} key={clip} className={`absolute inset-0 h-full w-full ${fit}`} src={clip} poster={posterOf(clip)} autoPlay loop playsInline muted preload="auto" onError={onMissing} />
}

/**
 * The 16:9 frame where a live video goes.
 * Sources, in order: a live `mediaStream` (a camera or a LiveKit track), `src`, the stream's own `video`,
 * the clip the user picked for testing, and finally a stylised city scene with a "Video placement" label.
 */
export function VideoSlot({ stream, src, mediaStream, sound = false, audio = false, soundButton = true, player = false, fit = 'cover', children, className = '', showLabel = true, label = 'Video placement', still }: {
  /** a picture to show instead of the demo scene (the latest still of a real live) */ still?: string | null
  stream: Stream; src?: string; mediaStream?: MediaStream | null; /** play the sound of a live feed (viewers). Off for your own preview. */ sound?: boolean; /** play the sound of a clip (live pages). Off on the home page and in lists. */ audio?: boolean; /** show the Sound button on the video (clips with audio) */ soundButton?: boolean; /** true where the video really plays (a live room). Cards and lists show a still frame. */ player?: boolean; children?: ReactNode; className?: string; showLabel?: boolean; label?: string; /** 'contain' shows the whole picture (no zoom), 'cover' fills the box */ fit?: 'cover' | 'contain'
}) {
  const { from, to, seed } = stream.art
  const picked = useClip((s) => s.url)
  const manifest = useManifest((st) => st.m)
  useLib((st) => st.n) // re-read the clip once the background check for clip files has finished
  const wanted = src ?? stream.video ?? (stream.id.startsWith('host-') ? undefined : picked ?? clipFor(manifest, stream.id))
  // a clip that cannot load (missing file) falls back to the placeholder
  const [missing, setMissing] = useState('')
  const clip = wanted && wanted !== missing ? wanted : undefined
  // cards and lists load their clip only when they come into view (a big file must not slow the whole page)
  const box = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = box.current
    if (player || seen || !el) return
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSeen(true); io.disconnect() } }, { rootMargin: '150px' })
    io.observe(el)
    return () => io.disconnect()
  }, [player, seen])
  useEffect(() => { if (seen && clip && !player) { const t = window.setTimeout(() => warm(clip), 600); return () => window.clearTimeout(t) } }, [seen, clip, player])
  // like YouTube: a card plays its clip while the mouse is over it; on touch screens, while it is mostly on screen
  const [hov, setHov] = useState(false)
  const [vis, setVis] = useState(false)
  useEffect(() => {
    const el = box.current
    if (player || !el || typeof IntersectionObserver === 'undefined' || !window.matchMedia?.('(hover: none)').matches) return
    const io = new IntersectionObserver(([e]) => setVis(!!e?.isIntersecting), { threshold: 0.75 })
    io.observe(el)
    return () => io.disconnect()
  }, [player])
  const run = !player && (hov || vis)
  const sndOn = useSound((x) => x.on && !x.blocked)
  const sndVol = useSound((x) => x.volume)
  const live = useRef<HTMLVideoElement>(null)
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    const el = live.current
    if (!el || !mediaStream) return
    el.srcObject = mediaStream
    el.muted = !(sound && sndOn)
    el.volume = sndVol
    setStuck(false)
    let on = true
    // browsers can refuse sound, or pause a video that has no picture yet: keep retrying, muted if needed
    const go = () => {
      if (!on) return
      el.play().then(() => on && setStuck(false)).catch(() => { el.muted = true; el.play().then(() => on && setStuck(false)).catch(() => on && setStuck(true)) })
    }
    go()
    const ev = ['loadedmetadata', 'canplay', 'pause', 'stalled'] as const
    ev.forEach((n) => el.addEventListener(n, go))
    mediaStream.addEventListener('addtrack', go)
    const vis = () => { if (!document.hidden) go() }
    document.addEventListener('visibilitychange', vis)
    const t = window.setInterval(() => { if (el.paused) go() }, 2000)
    return () => { on = false; ev.forEach((n) => el.removeEventListener(n, go)); mediaStream.removeEventListener('addtrack', go); document.removeEventListener('visibilitychange', vis); window.clearInterval(t); el.srcObject = null }
  }, [mediaStream, sound, sndOn, sndVol])
  const fitCls = fit === 'contain' ? 'object-contain bg-black' : 'object-cover'
  return (
    <div ref={box} onPointerEnter={(e) => { warm(clip); if (e.pointerType === 'mouse') setHov(true) }} onPointerLeave={() => setHov(false)} onTouchStart={() => warm(clip)} className={`dk relative isolate aspect-video w-full max-w-full overflow-hidden bg-ink-950 ${className}`}>
      {still && !mediaStream ? <img src={still} alt="" className="absolute inset-0 h-full w-full object-cover" aria-hidden="true" /> : mediaStream ? (
        <>
          <video ref={live} className="absolute inset-0 h-full w-full object-cover" autoPlay muted={!sound} playsInline />
          {stuck && <button type="button" data-testid="tap-play" onClick={() => { const v = live.current; if (v) { v.muted = !sound; void v.play().then(() => setStuck(false)).catch(() => undefined) } }} className="absolute inset-0 z-[5] grid place-items-center bg-black/40 text-sm font-semibold text-white">Tap to play</button>}
        </>
      ) : clip && (player || seen) ? (
        player
          ? (audio
            ? <ClipPlayer id={stream.id} clip={clip} fit={fitCls} onMissing={() => setMissing(clip)} />
            : <video key={clip} className={`absolute inset-0 h-full w-full ${fitCls}`} src={clip} poster={posterOf(clip)} autoPlay muted loop playsInline preload="auto" onError={() => setMissing(clip)} />)
          : run
            ? <video key={`run-${clip}`} className="absolute inset-0 h-full w-full object-cover" src={clip} poster={posterOf(clip)} autoPlay muted loop playsInline preload="auto" aria-hidden="true" onError={() => setMissing(clip)} />
            : (posterOf(clip)
              ? <img src={posterOf(clip)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" aria-hidden="true" onError={() => setMissing(clip)} />
              : <video key={clip} className="absolute inset-0 h-full w-full object-cover" src={`${clip}#t=0.1`} preload="metadata" muted playsInline aria-hidden="true" onError={() => setMissing(clip)} />)
      ) : (
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 160 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <defs>
            <linearGradient id={`sky-${stream.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={from} />
              <stop offset="1" stopColor={to} />
            </linearGradient>
          </defs>
          <rect width="160" height="90" fill={`url(#sky-${stream.id})`} />
          <rect width="160" height="90" fill="#fff" opacity=".16" />
          <circle cx={30 + (seed % 5) * 22} cy="48" r="9" fill="#fff" opacity=".22" />
          <Skyline seed={seed} shade="rgba(255,255,255,.26)" base={70} count={14} />
          <Skyline seed={seed + 40} shade="rgba(40,62,110,.5)" base={80} count={22} />
        </svg>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/40 via-transparent to-transparent" />
      {!clip && !mediaStream && showLabel && (
        <span className="absolute right-2.5 top-2.5 rounded-pill bg-ink-950/70 px-2.5 py-1 text-[11px] font-medium text-fg-muted backdrop-blur" style={{ display: 'var(--slot-label, inline)' }}>
          {label}
        </span>
      )}
      {player && audio && soundButton && clip && !mediaStream && <SoundToggle className="absolute bottom-3 right-3 z-[9]" />}
      {children}
    </div>
  )
}
import { useEffect, useMemo, useRef, useState } from 'react'
import { drawFrame } from '../overlay/compose'
import { useOverlay, type OverlayState, type Zone } from '../overlay/templates'
import { SEG } from './buffer'

const input = 'w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-[14px] placeholder:text-fg-muted focus:border-sky focus:outline-none'
type Phase = 'edit' | 'saving' | 'done'

/**
 * Quick editor for a clip taken during a live: cut the start and end, add a title, blur an area, save.
 * Saving plays the pieces through a canvas (title and blur drawn in) and records the result, so it takes the length of the clip.
 */
export function ClipEditor({ pieces, onClose }: { pieces: Blob[]; onClose: () => void }) {
  const urls = useMemo(() => pieces.map((b) => URL.createObjectURL(b)), [pieces])
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls])
  const total = pieces.length * SEG
  const [from, setFrom] = useState(0)
  const [to, setTo] = useState(total)
  const [title, setTitle] = useState('')
  const [zones, setZones] = useState<Zone[]>([])
  const [phase, setPhase] = useState<Phase>('edit')
  const [progress, setProgress] = useState(0)
  const [out, setOut] = useState<{ url: string; ext: string } | null>(null)
  const [at, setAt] = useState(0)
  const vid = useRef<HTMLVideoElement>(null)
  const base = useOverlay.getState()
  const state = (): OverlayState => ({ ...base, on: !!title, templateId: 'clean', title, subtitle: '', ticker: '', watermark: '', caption: '', slate: null, zones })

  // preview: play the pieces one after another, from the cut start
  const idx = Math.min(urls.length - 1, Math.floor(at / SEG))
  const play = (t: number) => { setAt(t); const v = vid.current; if (v) { v.currentTime = t % SEG; void v.play().catch(() => undefined) } }
  useEffect(() => { play(from) }, [from]) // eslint-disable-line react-hooks/exhaustive-deps
  const onEnded = () => { const nt = (idx + 1) * SEG; if (nt >= to || idx + 1 >= urls.length) play(from); else play(nt) }

  const save = async () => {
    setPhase('saving'); setProgress(0)
    const c = document.createElement('canvas'); c.width = 960; c.height = 540
    const ctx = c.getContext('2d')!, tmp = document.createElement('canvas')
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) ?? ''
    const rec = new MediaRecorder(c.captureStream(30), mime ? { mimeType: mime, videoBitsPerSecond: 2_000_000 } : undefined)
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    const done = new Promise<void>((res) => { rec.onstop = () => res() })
    rec.start()
    const v = document.createElement('video'); v.muted = true; v.playsInline = true
    const st = state()
    for (let i = Math.floor(from / SEG); i * SEG < to && i < urls.length; i++) {
      v.src = urls[i]
      await new Promise<void>((res) => { v.onloadedmetadata = () => res(); v.onerror = () => res() })
      const start = i * SEG < from ? from - i * SEG : 0
      const end = Math.min(SEG, to - i * SEG)
      try { v.currentTime = start } catch { /* start from 0 */ }
      await v.play().catch(() => undefined)
      await new Promise<void>((res) => {
        const tick = window.setInterval(() => {
          if (v.videoWidth) drawFrame(ctx, v, v.videoWidth, v.videoHeight, c.width, c.height, st, false, tmp)
          setProgress(Math.min(1, (i * SEG + v.currentTime - from) / Math.max(1, to - from)))
          if (v.ended || v.currentTime >= end) { window.clearInterval(tick); res() }
        }, 33)
      })
    }
    rec.stop(); await done
    const blob = new Blob(chunks, { type: mime || 'video/webm' })
    setOut({ url: URL.createObjectURL(blob), ext: 'webm' }); setPhase('done')
  }
  const addZone = (ev: React.MouseEvent<HTMLDivElement>) => {
    const r = ev.currentTarget.getBoundingClientRect()
    const cx = ((ev.clientX - r.left) / r.width) * 100, cy = ((ev.clientY - r.top) / r.height) * 100
    setZones((z) => [...z, { id: Date.now(), x: Math.max(0, Math.min(76, cx - 12)), y: Math.max(0, Math.min(70, cy - 15)), w: 24, h: 30, kind: 'blur' as const }].slice(-4))
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label="Edit clip" data-testid="clip-editor">
      <div className="flex max-h-full w-full max-w-[640px] flex-col gap-3 overflow-y-auto rounded-card border border-line bg-ink-800 p-4">
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Edit clip</h2><button type="button" onClick={onClose} className="text-sm font-semibold text-sky-deep hover:underline">Close</button></div>
        <div className="relative aspect-video overflow-hidden rounded-xl bg-black" onClick={phase === 'edit' ? addZone : undefined} data-testid="clip-preview">
          <video ref={vid} key={idx} src={urls[idx]} muted playsInline autoPlay onEnded={onEnded} className="absolute inset-0 h-full w-full object-cover" />
          {zones.map((z) => <span key={z.id} role="button" aria-label="Remove this blur zone" onClick={(e) => { e.stopPropagation(); setZones((a) => a.filter((q) => q.id !== z.id)) }} className="absolute rounded-md border border-sky bg-ink-950/20 backdrop-blur-xl" style={{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.w}%`, height: `${z.h}%` }} />)}
          {title && <span className="pointer-events-none absolute bottom-[6%] left-[3%] max-w-[70%] truncate rounded-md bg-ink-950/85 px-2.5 py-1.5 text-[13px] font-bold text-white">{title}</span>}
        </div>
        {phase === 'edit' && (
          <>
            <label className="flex flex-col gap-1 text-sm font-semibold">Start {from} s<input type="range" min={0} max={Math.max(0, to - 2)} step={1} value={from} onChange={(e) => setFrom(Number(e.target.value))} aria-label="Start" data-testid="clip-from" className="accent-[var(--sun)]" /></label>
            <label className="flex flex-col gap-1 text-sm font-semibold">End {to} s<input type="range" min={Math.min(total, from + 2)} max={total} step={1} value={to} onChange={(e) => setTo(Number(e.target.value))} aria-label="End" data-testid="clip-to" className="accent-[var(--sun)]" /></label>
            <input className={input} value={title} maxLength={46} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" aria-label="Title" data-testid="clip-title" />
            <p className="text-xs text-fg-muted">Tap the picture to blur an area. Tap a blur zone to remove it. Clip length: {to - from} s.</p>
            <button type="button" onClick={() => void save()} data-testid="clip-save" className="rounded-pill bg-sun px-4 py-2.5 font-display text-sm font-bold text-ink-950 active:scale-95">Save clip</button>
          </>
        )}
        {phase === 'saving' && <div className="flex flex-col gap-2"><div className="h-2 overflow-hidden rounded-full bg-ink-700"><div className="h-full rounded-full bg-sun" style={{ width: `${progress * 100}%` }} /></div><p className="text-sm text-fg-muted">Saving your clip. It takes about as long as the clip.</p></div>}
        {phase === 'done' && out && (
          <div className="flex flex-col gap-2" data-testid="clip-done">
            <p className="text-sm font-semibold">Clip saved.</p>
            <a href={out.url} download={`valmart-clip.${out.ext}`} className="rounded-pill bg-sun px-4 py-2.5 text-center font-display text-sm font-bold text-ink-950">Download clip</a>
          </div>
        )}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Scissors } from '@phosphor-icons/react'
import { SEG, useClipBuffer } from './buffer'
import { ClipEditor } from './ClipEditor'

const LENGTHS = [15, 30, 60]

/** Host tool: clip the last seconds of the live without stopping it. Uses the live picture, or the host's own camera when there is none. */
export function ClipTool({ stream, className = '' }: { stream?: MediaStream | null; className?: string }) {
  const [own, setOwn] = useState<MediaStream | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => () => own?.getTracks().forEach((t) => t.stop()), [own])
  const src = stream ?? own
  const { seconds, grab, supported } = useClipBuffer(src)
  const [len, setLen] = useState(30)
  const [pieces, setPieces] = useState<Blob[] | null>(null)
  const ready = seconds >= SEG
  const start = async () => {
    setErr('')
    try { setOwn(await navigator.mediaDevices.getUserMedia({ video: true, audio: true })) } catch { setErr('The camera did not start. Allow it in the address bar and try again.') }
  }
  return (
    <section className={`flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-4 ${className}`} aria-label="Clip" data-testid="clip-tool">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Scissors size={18} weight="bold" aria-hidden="true" />Clip</h2>
        <span className="rounded-pill border border-line px-2.5 py-0.5 text-xs font-semibold tabular-nums" data-testid="clip-buffer">{src ? `${seconds} s kept` : 'Not recording'}</span>
      </div>
      {!supported && <p className="text-sm text-fg-muted">This browser cannot keep a clip buffer. Try Chrome, Edge or Firefox.</p>}
      {supported && !src && (<><p className="text-sm text-fg-muted">Keeps the last 2 minutes on your device so you can clip a moment while you stream.</p><button type="button" onClick={() => void start()} data-testid="clip-start" className="self-start rounded-pill border border-line px-4 py-2 text-sm font-semibold hover:border-sky">Start the clip buffer</button></>)}
      {err && <p className="text-sm text-sun-soft">{err}</p>}
      {supported && src && (
        <>
          <div role="radiogroup" aria-label="Clip length" className="flex gap-1.5">
            {LENGTHS.map((n) => <button key={n} type="button" role="radio" aria-checked={len === n} onClick={() => setLen(n)} className={`rounded-pill border px-3 py-1.5 text-sm font-semibold tabular-nums ${len === n ? 'border-sun bg-sun/15' : 'border-line text-fg-muted hover:border-sky'}`}>Last {n} s</button>)}
          </div>
          <button type="button" disabled={!ready} onClick={() => setPieces(grab(len))} data-testid="clip-grab" className="rounded-pill bg-sun px-4 py-2.5 font-display text-sm font-bold text-ink-950 active:scale-95 disabled:bg-ink-700 disabled:text-fg-muted">{ready ? `Clip the last ${Math.min(len, seconds)} s` : 'Recording, one moment'}</button>
        </>
      )}
      <p className="text-xs text-fg-muted">Nothing is uploaded. Your live keeps going while you edit.</p>
      {pieces && <ClipEditor pieces={pieces} onClose={() => setPieces(null)} />}
    </section>
  )
}

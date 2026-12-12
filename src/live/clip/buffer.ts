// Keeps the last two minutes of the host's picture in memory, in short standalone pieces,
// so a host can clip "the last 30 seconds" without stopping the live. Nothing is uploaded.
import { useCallback, useEffect, useRef, useState } from 'react'

export const SEG = 5            // seconds per piece
export const KEEP = 24          // pieces kept: 2 minutes
const TYPES = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
const pick = () => (typeof MediaRecorder === 'undefined' ? '' : TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? '')

export function useClipBuffer(stream: MediaStream | null) {
  const segs = useRef<Blob[]>([])
  const [count, setCount] = useState(0)
  const mime = useRef(pick())
  useEffect(() => {
    segs.current = []; setCount(0)
    if (!stream || !stream.getTracks().length || !mime.current || typeof MediaRecorder === 'undefined') return
    let alive = true
    let rec: MediaRecorder | null = null
    let timer = 0
    const run = () => {
      if (!alive) return
      const chunks: Blob[] = []
      try { rec = new MediaRecorder(stream, { mimeType: mime.current, videoBitsPerSecond: 1_500_000 }) } catch { return }
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
      rec.onstop = () => {
        if (chunks.length) { segs.current = [...segs.current, new Blob(chunks, { type: mime.current })].slice(-KEEP); setCount(segs.current.length) }
        run()
      }
      rec.start()
      timer = window.setTimeout(() => { if (rec && rec.state === 'recording') rec.stop() }, SEG * 1000)
    }
    run()
    return () => { alive = false; window.clearTimeout(timer); if (rec) { rec.onstop = null; if (rec.state === 'recording') rec.stop() } }
  }, [stream])
  /** the newest `seconds` of picture, as pieces, oldest first */
  const grab = useCallback((seconds: number) => segs.current.slice(-Math.max(1, Math.ceil(seconds / SEG))), [])
  return { seconds: count * SEG, grab, supported: !!mime.current }
}

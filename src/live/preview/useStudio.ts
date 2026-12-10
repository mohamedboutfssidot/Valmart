// The editing studio: one picture, two screens.
//  - "You" shows what is happening now, with your graphics, and dashed guides where blur sits.
//  - "Viewers" shows the same picture `lag` seconds later, drawn exactly as a viewer would see it.
// Two rules decide what viewers see (the same rules a server delay would follow):
//  - Style (template, title, ticker) follows the picture's clock: a title you type now appears with the scene you typed it over.
//  - Safety (blur, cover, panic, slate) applies at once to everything still on its way, even footage recorded before you tapped.
// Frames are kept as small JPEGs on this device, so a 5 minute delay costs a few tens of MB.
import { useCallback, useEffect, useRef, useState } from 'react'
import { drawFrame } from '../overlay/compose'
import { styleOf, useOverlay, type Snapshot } from '../overlay/templates'
import { useDelay } from '../delay'

export type SourceKind = 'demo' | 'camera'
export const W = 640
export const H = 360
const RAMP = 0.5 // seconds of delay the viewers' clock gains or loses per second while the delay changes

interface Frame { t: number; blob: Blob }

/** A generated street scene. It always works (no file, no camera) and its clock makes the delay visible. */
function drawDemo(g: CanvasRenderingContext2D, now: number) {
  const t = now / 1000
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#31465c'); sky.addColorStop(0.55, '#a58a86'); sky.addColorStop(1, '#d9a46c')
  g.fillStyle = sky; g.fillRect(0, 0, W, H)
  g.fillStyle = '#4b5668'
  for (let i = 0; i < 12; i++) { const x = ((i * 70 - t * 18) % (W + 140) + W + 140) % (W + 140) - 70; const hh = 90 + (i % 4) * 28; g.fillRect(x, 240 - hh, 58, hh + 40) }
  g.fillStyle = '#39414f'; g.fillRect(0, 262, W, 98)
  g.fillStyle = '#e9d9a6'; for (let i = 0; i < 9; i++) g.fillRect(((i * 90 - t * 120) % (W + 90) + W + 90) % (W + 90) - 45, 308, 48, 5)
  // a car with a plate: the thing a host would want to hide
  const cx = ((t * 70) % (W + 260)) - 130
  g.fillStyle = '#c9423b'; g.beginPath(); g.roundRect(cx, 270, 120, 36, 8); g.fill(); g.fillStyle = '#9b2f2a'; g.beginPath(); g.roundRect(cx + 24, 246, 70, 30, 8); g.fill()
  g.fillStyle = '#111'; g.beginPath(); g.arc(cx + 26, 308, 11, 0, 7); g.arc(cx + 94, 308, 11, 0, 7); g.fill()
  g.fillStyle = '#f5f5f5'; g.fillRect(cx + 40, 288, 40, 14); g.fillStyle = '#222'; g.font = '700 10px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VM-2481', cx + 60, 295)
  // a person walking
  const px = 120 + Math.sin(t * 0.6) * 90
  g.fillStyle = '#26303c'; g.beginPath(); g.arc(px, 214, 9, 0, 7); g.fill(); g.fillRect(px - 7, 224, 14, 30); g.fillRect(px - 6, 254, 5, 18 + Math.sin(t * 7) * 3); g.fillRect(px + 1, 254, 5, 18 - Math.sin(t * 7) * 3)
  // the clock
  const d = new Date(now)
  const hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0'), ss = String(d.getSeconds()).padStart(2, '0')
  g.fillStyle = 'rgba(8,12,20,.6)'; g.beginPath(); g.roundRect(W / 2 - 78, 18, 156, 44, 10); g.fill()
  g.fillStyle = '#fff'; g.font = '800 30px system-ui'; g.fillText(`${hh}:${mm}:${ss}`, W / 2, 41)
  g.textAlign = 'left'
}

export function useStudio() {
  const hostRef = useRef<HTMLCanvasElement>(null)
  const viewerRef = useRef<HTMLCanvasElement>(null)
  const [source, setSource] = useState<SourceKind>('demo')
  const [camError, setCamError] = useState('')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [outStream, setOutStream] = useState<MediaStream | null>(null)
  const [clock, setClock] = useState(true)
  const [stats, setStats] = useState({ buffered: 0, lag: 0, filling: false, adjusting: false })
  const target = useRef(0)
  const clockRef = useRef(true)
  clockRef.current = clock
  const video = useRef<HTMLVideoElement | null>(null)

  // the caller sets the delay, so the minimum of a category is always respected
  const snap = useRef(false)
  const setTarget = useCallback((sec: number, instant = false) => { target.current = Math.max(0, sec); if (instant) snap.current = true }, [])

  // camera
  useEffect(() => {
    if (source !== 'camera') { setStream(null); return }
    let dead = false
    let s: MediaStream | null = null
    setCamError('')
    navigator.mediaDevices?.getUserMedia({ video: { width: 1280, height: 720 }, audio: false }).then((m) => {
      if (dead) { m.getTracks().forEach((t) => t.stop()); return }
      s = m; setStream(m)
    }).catch(() => { if (!dead) { setCamError('The camera did not start. Allow it in the address bar, or use the demo scene.'); setSource('demo') } })
    if (!navigator.mediaDevices?.getUserMedia) { setCamError('This browser cannot use a camera here. Use the demo scene.'); setSource('demo') }
    return () => { dead = true; s?.getTracks().forEach((t) => t.stop()); setStream(null) }
  }, [source])

  useEffect(() => {
    if (!stream) { video.current = null; return }
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = stream
    void v.play().catch(() => undefined)
    video.current = v
    return () => { v.srcObject = null; video.current = null }
  }, [stream])

  // the loop
  useEffect(() => {
    const raw = document.createElement('canvas'); raw.width = W; raw.height = H
    const rg = raw.getContext('2d', { willReadFrequently: false })!
    const out = document.createElement('canvas'); out.width = W; out.height = H
    const og = out.getContext('2d')!
    const tmp = document.createElement('canvas')
    const tmp2 = document.createElement('canvas')
    try { setOutStream(out.captureStream(30)) } catch { setOutStream(null) }
    const frames: Frame[] = []
    const styles: { t: number; s: Snapshot }[] = [{ t: Date.now(), s: styleOf(useOverlay.getState()) }]
    const unsub = useOverlay.subscribe((st, prev) => {
      const a = styleOf(st), b = styleOf(prev)
      if (JSON.stringify(a) !== JSON.stringify(b)) styles.push({ t: Date.now(), s: a })
    })
    let eff = 0, last = performance.now(), lastEnc = 0, encoding = false
    let bmp: ImageBitmap | null = null, bmpFor = -1, decoding = false, lastStat = 0
    const styleAt = (tv: number) => { let r = styles[0].s; for (const x of styles) { if (x.t <= tv) r = x.s; else break } return r }

    const tick = () => {
      const nowT = Date.now(), perf = performance.now(), dt = Math.min(0.25, (perf - last) / 1000); last = perf
      const v = video.current
      // 1. the raw picture
      if (v && v.videoWidth) {
        const k = Math.max(W / v.videoWidth, H / v.videoHeight), dw = v.videoWidth * k, dh = v.videoHeight * k
        rg.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh)
        if (clockRef.current) { const d = new Date(nowT); rg.fillStyle = 'rgba(8,12,20,.6)'; rg.fillRect(W / 2 - 60, 12, 120, 30); rg.fillStyle = '#fff'; rg.font = '800 20px system-ui'; rg.textAlign = 'center'; rg.textBaseline = 'middle'; rg.fillText(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`, W / 2, 28); rg.textAlign = 'left' }
      } else drawDemo(rg, nowT)

      const st = useOverlay.getState(), pn = useDelay.getState().panic
      // 2. what goes out: the full edit, for clips
      drawFrame(og, raw, W, H, W, H, st, pn, tmp, styleOf(st))
      // 3. your screen: everything visible, blur shown as dashed guides
      const hc = hostRef.current
      if (hc) {
        const hg = hc.getContext('2d')!
        drawFrame(hg, raw, W, H, hc.width, hc.height, { ...st, zones: [], slate: null }, false, tmp2, styleOf(st))
        hg.save(); hg.setLineDash([6, 4]); hg.lineWidth = 2; hg.strokeStyle = '#24b1f4'; hg.fillStyle = 'rgba(36,177,244,.14)'
        for (const z of st.zones) {
          const x = z.x / 100 * hc.width, y = z.y / 100 * hc.height, w = z.w / 100 * hc.width, h = z.h / 100 * hc.height
          hg.beginPath(); if (z.kind === 'oval') hg.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); else hg.rect(x, y, w, h); hg.fill(); hg.stroke()
        }
        hg.restore()
      }
      // 4. keep the raw picture for the delay
      const want = Math.max(target.current, eff)
      const fps = want <= 30 ? 6 : want <= 120 ? 4 : 3
      if (want > 0.05 && !encoding && perf - lastEnc > 1000 / fps) {
        lastEnc = perf; encoding = true; const t = nowT
        raw.toBlob((b) => { encoding = false; if (b) frames.push({ t, blob: b }) }, 'image/jpeg', 0.62)
      }
      const keepFrom = nowT - (want + 8) * 1000
      while (frames.length && frames[0].t < keepFrom) frames.shift()
      while (styles.length > 1 && styles[1].t < keepFrom) styles.shift()
      // 5. the viewers' clock moves toward the delay, never jumps
      if (snap.current) { eff = target.current; snap.current = false }
      const diff = target.current - eff
      eff += Math.abs(diff) <= RAMP * dt ? diff : Math.sign(diff) * RAMP * dt
      // 6. the viewers' screen
      const vc = viewerRef.current
      let filling = false
      if (vc) {
        const vg = vc.getContext('2d')!
        if (eff < 0.05) drawFrame(vg, raw, W, H, vc.width, vc.height, st, pn, tmp, styleOf(st))
        else {
          const tv = nowT - eff * 1000
          if (!frames.length || frames[0].t > tv) {
            filling = true
            vg.fillStyle = '#0b1018'; vg.fillRect(0, 0, vc.width, vc.height)
            const have = frames.length ? (nowT - frames[0].t) / 1000 : 0, p = Math.min(1, have / Math.max(1, eff))
            vg.fillStyle = '#fff'; vg.textAlign = 'center'; vg.textBaseline = 'middle'; vg.font = `700 ${vc.height * 0.065}px system-ui`
            vg.fillText('Viewers join the picture soon', vc.width / 2, vc.height * 0.44)
            vg.fillStyle = 'rgba(255,255,255,.2)'; vg.fillRect(vc.width * 0.3, vc.height * 0.54, vc.width * 0.4, 6); vg.fillStyle = '#fa8f1c'; vg.fillRect(vc.width * 0.3, vc.height * 0.54, vc.width * 0.4 * p, 6); vg.textAlign = 'left'
            if (st.slate || pn) drawFrame(vg, raw, W, H, vc.width, vc.height, st, pn, tmp, styleAt(tv)) // safety still shows
          } else {
            let lo = 0, hi = frames.length - 1
            while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (frames[mid].t <= tv) lo = mid; else hi = mid - 1 }
            const f = frames[lo]
            if (bmpFor !== f.t && !decoding) { decoding = true; const ft = f.t; createImageBitmap(f.blob).then((b) => { bmp?.close(); bmp = b; bmpFor = ft; decoding = false }).catch(() => { decoding = false }) }
            if (bmp) drawFrame(vg, bmp, bmp.width, bmp.height, vc.width, vc.height, st, pn, tmp, styleAt(tv))
          }
        }
      }
      if (perf - lastStat > 400) { lastStat = perf; setStats({ buffered: frames.length ? Math.round((nowT - frames[0].t) / 1000) : 0, lag: Math.round(eff * 10) / 10, filling, adjusting: Math.abs(target.current - eff) > 0.3 }) }
    }
    const timer = window.setInterval(tick, 33)
    return () => { window.clearInterval(timer); unsub(); bmp?.close(); setOutStream(null) }
  }, [])

  return { hostRef, viewerRef, source, setSource, camError, stream, outStream, clock, setClock, stats, setTarget, W, H }
}

// The editing studio: one picture, two screens.
//  - "You" shows what is happening now, with your edits and graphics, and dashed guides where blur sits.
//  - "Viewers" shows the same picture `lag` seconds later, drawn exactly as a viewer would get it.
// Two rules decide what viewers see (the same rules a server delay would follow):
//  - Style (colour, frame, template, title, ticker) follows the picture's clock: a change you make now appears with the scene you made it over.
//  - Safety (blur, cover, panic, slate) applies at once to everything still on its way, even footage recorded before you tapped.
// The picture can come from a live of the app, your camera, or a generated scene.
// Frames are kept as small JPEGs on this device, so a 5 minute delay costs a few tens of MB.
import { useCallback, useEffect, useRef, useState } from 'react'
import { STREAMS } from '../../data/mock'
import { useLib } from '../../video/library'
import { useDelay } from '../delay'
import { DEFAULT_EDIT, useEdit, type Color, type Edit } from '../edit/adjust'
import { autoFix, gradeColor, histogram, makeStage, present, renderStage, sizeFor } from '../edit/pipeline'
import { styleOf, useOverlay, type Snapshot } from '../overlay/templates'

export const W = 640
export const H = 360
const RAMP = 0.5 // seconds of delay the viewers' clock gains or loses per second while the delay changes
const LIVE = 'live:'

interface Frame { t: number; blob: Blob }
interface Look { t: number; s: Snapshot; e: Edit }

/** Lives of the app that have a clip: the pictures the host can practise on. */
export const clipLives = () => STREAMS.filter((s) => !!s.video && !s.id.startsWith('host-'))

/** A generated street scene. It always works (no file, no camera). */
function drawDemo(g: CanvasRenderingContext2D, now: number) {
  const t = now / 1000
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#31465c'); sky.addColorStop(0.55, '#a58a86'); sky.addColorStop(1, '#d9a46c')
  g.fillStyle = sky; g.fillRect(0, 0, W, H)
  g.fillStyle = '#4b5668'
  for (let i = 0; i < 12; i++) { const x = ((i * 70 - t * 18) % (W + 140) + W + 140) % (W + 140) - 70; const hh = 90 + (i % 4) * 28; g.fillRect(x, 240 - hh, 58, hh + 40) }
  g.fillStyle = '#39414f'; g.fillRect(0, 262, W, 98)
  g.fillStyle = '#e9d9a6'; for (let i = 0; i < 9; i++) g.fillRect(((i * 90 - t * 120) % (W + 90) + W + 90) % (W + 90) - 45, 308, 48, 5)
  const cx = ((t * 70) % (W + 260)) - 130
  g.fillStyle = '#c9423b'; g.beginPath(); g.roundRect(cx, 270, 120, 36, 8); g.fill(); g.fillStyle = '#9b2f2a'; g.beginPath(); g.roundRect(cx + 24, 246, 70, 30, 8); g.fill()
  g.fillStyle = '#111'; g.beginPath(); g.arc(cx + 26, 308, 11, 0, 7); g.arc(cx + 94, 308, 11, 0, 7); g.fill()
  g.fillStyle = '#f5f5f5'; g.fillRect(cx + 40, 288, 40, 14); g.fillStyle = '#222'; g.font = '700 10px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VM-2481', cx + 60, 295)
  const px = 120 + Math.sin(t * 0.6) * 90
  g.fillStyle = '#26303c'; g.beginPath(); g.arc(px, 214, 9, 0, 7); g.fill(); g.fillRect(px - 7, 224, 14, 30); g.fillRect(px - 6, 254, 5, 18 + Math.sin(t * 7) * 3); g.fillRect(px + 1, 254, 5, 18 - Math.sin(t * 7) * 3)
  g.textAlign = 'left'
}

const clockChip = (g: CanvasRenderingContext2D, now: number) => {
  const d = new Date(now), p = (n: number) => String(n).padStart(2, '0')
  g.fillStyle = 'rgba(8,12,20,.6)'; g.beginPath(); g.roundRect(W / 2 - 62, 10, 124, 30, 8); g.fill()
  g.fillStyle = '#fff'; g.font = '800 20px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`, W / 2, 26); g.textAlign = 'left'
}

export function useStudio() {
  const hostRef = useRef<HTMLCanvasElement>(null)
  const viewerRef = useRef<HTMLCanvasElement>(null)
  useLib((s) => s.n) // clips are found in the background: read them again when the search ends
  const [source, setSourceState] = useState<string>('demo')
  const chosen = useRef(false)
  const [camError, setCamError] = useState('')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [outStream, setOutStream] = useState<MediaStream | null>(null)
  const [clock, setClock] = useState(true)
  const [compare, setCompareState] = useState(false)
  const compareRef = useRef(false)
  const [stats, setStats] = useState({ buffered: 0, lag: 0, filling: false, adjusting: false, hist: [] as number[] })
  const target = useRef(0)
  const clockRef = useRef(true)
  clockRef.current = clock
  const video = useRef<HTMLVideoElement | null>(null)
  const raw = useRef<HTMLCanvasElement | null>(null)

  const setSource = useCallback((s: string) => { chosen.current = true; setSourceState(s) }, [])
  const setCompare = useCallback((v: boolean) => { compareRef.current = v; setCompareState(v) }, [])
  // until the host chooses, practise on a live of the app: the Paris one first
  const lives = clipLives()
  const firstLive = (lives.find((s) => s.cityId === 'paris') ?? lives[0])?.id
  useEffect(() => { if (!chosen.current && firstLive && source === 'demo') setSourceState(LIVE + firstLive) }, [firstLive, source])

  const snap = useRef(false)
  const setTarget = useCallback((sec: number, instant = false) => { target.current = Math.max(0, sec); if (instant) snap.current = true }, [])

  // camera
  useEffect(() => {
    if (source !== 'camera') { setStream(null); return }
    let dead = false
    let s: MediaStream | null = null
    setCamError('')
    if (!navigator.mediaDevices?.getUserMedia) { setCamError('This browser cannot use a camera here. Pick a live of the app instead.'); setSourceState('demo'); return }
    navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: false }).then((m) => {
      if (dead) { m.getTracks().forEach((t) => t.stop()); return }
      s = m; setStream(m)
    }).catch(() => { if (!dead) { setCamError('The camera did not start. Allow it in the address bar, or pick a live of the app.'); setSourceState('demo') } })
    return () => { dead = true; s?.getTracks().forEach((t) => t.stop()); setStream(null) }
  }, [source])

  // the video element: a camera stream or a clip of the app
  useEffect(() => {
    const id = source.startsWith(LIVE) ? source.slice(LIVE.length) : ''
    const url = id ? STREAMS.find((s) => s.id === id)?.video : undefined
    if (!stream && !url) { video.current = null; return }
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.loop = true
    if (stream) v.srcObject = stream; else v.src = url!
    v.onerror = () => { setCamError('This clip cannot play in this browser. Using the generated scene.'); setSourceState('demo') }
    void v.play().catch(() => undefined)
    video.current = v
    return () => { v.pause(); v.removeAttribute('src'); v.srcObject = null; v.load(); video.current = null }
  }, [source, stream])

  // the loop
  useEffect(() => {
    const rc = document.createElement('canvas'); rc.width = W; rc.height = H; raw.current = rc
    const rg = rc.getContext('2d')!
    const out = document.createElement('canvas'); out.width = W; out.height = H
    const og = out.getContext('2d')!
    const stOut = makeStage(), stHost = makeStage(), stView = makeStage(), tmpA = document.createElement('canvas'), tmpB = document.createElement('canvas')
    try { setOutStream(out.captureStream(30)) } catch { setOutStream(null) }
    const frames: Frame[] = []
    const looks: Look[] = [{ t: Date.now(), s: styleOf(useOverlay.getState()), e: useEdit.getState().edit }]
    const unsubA = useOverlay.subscribe((st, prev) => { const a = styleOf(st), b = styleOf(prev); if (JSON.stringify(a) !== JSON.stringify(b)) looks.push({ t: Date.now(), s: a, e: useEdit.getState().edit }) })
    const unsubB = useEdit.subscribe((st, prev) => { if (st.edit !== prev.edit) looks.push({ t: Date.now(), s: styleOf(useOverlay.getState()), e: st.edit }) })
    let eff = 0, last = performance.now(), lastEnc = 0, encoding = false, lastOut = 0, lastView = 0
    let bmp: ImageBitmap | null = null, bmpFor = -1, decoding = false, lastStat = 0
    const lookAt = (tv: number) => { let r = looks[0]; for (const x of looks) { if (x.t <= tv) r = x; else break } return r }

    const tick = () => {
      const nowT = Date.now(), perf = performance.now(), dt = Math.min(0.25, (perf - last) / 1000); last = perf
      const v = video.current
      // 1. the raw picture
      if (v && v.videoWidth) {
        const k = Math.max(W / v.videoWidth, H / v.videoHeight), dw = v.videoWidth * k, dh = v.videoHeight * k
        rg.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh)
        if (clockRef.current) clockChip(rg, nowT)
      } else { drawDemo(rg, nowT); if (clockRef.current) clockChip(rg, nowT) }

      const st = useOverlay.getState(), pn = useDelay.getState().panic, edit = useEdit.getState().edit, styleNow = styleOf(st)
      const { w: pw, h: ph } = sizeFor(edit.frame.aspect, H)
      // 2. your screen: everything visible, blur shown as dashed guides
      const hc = hostRef.current
      if (hc) {
        const hg = hc.getContext('2d')!
        const cmp = compareRef.current
        const he: Edit = cmp ? { ...DEFAULT_EDIT, quality: edit.quality } : edit
        const hs = sizeFor(he.frame.aspect, H)
        const hq = renderStage(stHost, rc, W, H, hs.w, hs.h, he, cmp ? { ...st, on: false } : st, false, styleNow, { zones: false })
        present(hg, hc.width, hc.height, hq, he.frame.bg, tmpA)
      }
      // 3. what goes out, for clips: the full edit, at the chosen frame rate
      let outPic: HTMLCanvasElement | null = null
      const gap = 1000 / edit.quality.fps - 3
      if (perf - lastOut >= gap) {
        lastOut = perf
        outPic = renderStage(stOut, rc, W, H, pw, ph, edit, st, pn, styleNow, { degrade: true })
        const og2 = fitOut(out, pw, ph, og)
        og2.drawImage(outPic, 0, 0)
      }
      // 4. keep the raw picture for the delay
      const want = Math.max(target.current, eff)
      const fps = want <= 30 ? 6 : want <= 120 ? 4 : 3
      if (want > 0.05 && !encoding && perf - lastEnc > 1000 / fps) {
        lastEnc = perf; encoding = true; const t = nowT
        rc.toBlob((b) => { encoding = false; if (b) frames.push({ t, blob: b }) }, 'image/jpeg', 0.62)
      }
      const keepFrom = nowT - (want + 8) * 1000
      while (frames.length && frames[0].t < keepFrom) frames.shift()
      while (looks.length > 1 && looks[1].t < keepFrom) looks.shift()
      // 5. the viewers' clock moves toward the delay, never jumps
      if (snap.current) { eff = target.current; snap.current = false }
      const diff = target.current - eff
      eff += Math.abs(diff) <= RAMP * dt ? diff : Math.sign(diff) * RAMP * dt
      // 6. the viewers' screen
      const vc = viewerRef.current
      let filling = false
      if (vc && perf - lastView >= gap) {
        const vg = vc.getContext('2d')!
        if (eff < 0.05) { lastView = perf; if (outPic) present(vg, vc.width, vc.height, outPic, edit.frame.bg, tmpB) }
        else {
          lastView = perf
          const tv = nowT - eff * 1000, lk = lookAt(tv)
          if (!frames.length || frames[0].t > tv) {
            filling = true
            vg.fillStyle = '#0b1018'; vg.fillRect(0, 0, vc.width, vc.height)
            const have = frames.length ? (nowT - frames[0].t) / 1000 : 0, p = Math.min(1, have / Math.max(1, eff))
            vg.fillStyle = '#fff'; vg.textAlign = 'center'; vg.textBaseline = 'middle'; vg.font = `700 ${vc.height * 0.065}px system-ui`
            vg.fillText('Viewers join the picture soon', vc.width / 2, vc.height * 0.44)
            vg.fillStyle = 'rgba(255,255,255,.2)'; vg.fillRect(vc.width * 0.3, vc.height * 0.54, vc.width * 0.4, 6); vg.fillStyle = '#fa8f1c'; vg.fillRect(vc.width * 0.3, vc.height * 0.54, vc.width * 0.4 * p, 6); vg.textAlign = 'left'
            if (st.slate || pn) { const q = renderStage(stView, rc, W, H, pw, ph, lk.e, st, pn, lk.s, { degrade: true }); present(vg, vc.width, vc.height, q, lk.e.frame.bg, tmpB) }
          } else {
            let lo = 0, hi = frames.length - 1
            while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (frames[mid].t <= tv) lo = mid; else hi = mid - 1 }
            const f = frames[lo]
            if (bmpFor !== f.t && !decoding) { decoding = true; const ft = f.t; createImageBitmap(f.blob).then((b) => { bmp?.close(); bmp = b; bmpFor = ft; decoding = false }).catch(() => { decoding = false }) }
            if (bmp) { const s2 = sizeFor(lk.e.frame.aspect, H); const q = renderStage(stView, bmp, bmp.width, bmp.height, s2.w, s2.h, lk.e, st, pn, lk.s, { degrade: true }); present(vg, vc.width, vc.height, q, lk.e.frame.bg, tmpB) }
          }
        }
      }
      if (perf - lastStat > 400) {
        lastStat = perf
        const hist = outPic ? histogram(stOut.P, tmpA) : undefined
        setStats((s) => ({ buffered: frames.length ? Math.round((nowT - frames[0].t) / 1000) : 0, lag: Math.round(eff * 10) / 10, filling, adjusting: Math.abs(target.current - eff) > 0.3, hist: hist ?? s.hist }))
      }
    }
    const timer = window.setInterval(tick, 33)
    return () => { window.clearInterval(timer); unsubA(); unsubB(); bmp?.close(); setOutStream(null) }
  }, [])

  /** Looks at the picture now and returns suggested colour values. */
  const analyse = useCallback(() => { const c = raw.current; if (!c) return null; return autoFix(c, document.createElement('canvas')) }, [])

  // One still picture for every thumbnail: only the big preview plays. It is a frame taken from the chosen source.
  const sample = useRef<HTMLCanvasElement | null>(null)
  const [sampleN, setSampleN] = useState(0)
  const grab = useCallback(() => {
    const r = raw.current; if (!r) return false
    const c = sample.current ?? (sample.current = document.createElement('canvas')); c.width = 320; c.height = 180
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.drawImage(r, 0, 0, 320, 180)
    const px = g.getImageData(0, 0, 320, 180).data; let sum = 0
    for (let i = 0; i < px.length; i += 400) sum += px[i] + px[i + 1] + px[i + 2]
    if (sum / (px.length / 400) < 24) return false // still black: the clip has not started
    setSampleN((n) => n + 1); return true
  }, [])
  useEffect(() => {
    let n = 0
    const t = window.setInterval(() => { if (grab() || ++n > 20) window.clearInterval(t) }, 500)
    return () => window.clearInterval(t)
  }, [source, grab])

  /** Draws the still sample, with a colour look, into a small canvas: used for the filter and template thumbnails. */
  const thumb = useCallback((c: HTMLCanvasElement, color: Color) => {
    const r = sample.current; if (!r) return
    const g = c.getContext('2d', { willReadFrequently: true })!
    g.drawImage(r, 0, 0, c.width, c.height); gradeColor(g, c.width, c.height, color)
  }, [])

  return { thumb, sampleN, newSample: grab, hostRef, viewerRef, source, setSource, camError, stream, outStream, clock, setClock, compare, setCompare, stats, setTarget, analyse, lives, W, H }
}

function fitOut(c: HTMLCanvasElement, w: number, h: number, g: CanvasRenderingContext2D) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h } return g }

export type Studio = ReturnType<typeof useStudio>

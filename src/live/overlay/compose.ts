// Draws the template (and blur) onto a camera picture, about 30 times a second, on the host's own device.
// No server and no extra delay: the result is the picture that gets published.
import { templateOf, useOverlay, type OverlayState } from './templates'
import { useDelay } from '../delay'

/** Blur without `ctx.filter` (Safari lacks it): draw the area tiny, then stretch it back. */
function blurArea(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, tmp: HTMLCanvasElement) {
  const k = 14
  tmp.width = Math.max(2, Math.round(dw / k)); tmp.height = Math.max(2, Math.round(dh / k))
  const t = tmp.getContext('2d')!
  t.imageSmoothingEnabled = true
  t.drawImage(src, sx, sy, sw, sh, 0, 0, tmp.width, tmp.height)
  ctx.save(); ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip(); ctx.imageSmoothingEnabled = true
  ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, dx, dy, dw, dh)
  ctx.fillStyle = 'rgba(10,14,24,.18)'; ctx.fillRect(dx, dy, dw, dh); ctx.restore()
}

const round = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h) }

/** One frame: the picture, blur zones, panic blur, then the graphics. `w` and `h` are the output size. */
export function drawFrame(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, w: number, h: number, st: OverlayState, panic: boolean, tmp: HTMLCanvasElement) {
  ctx.drawImage(src, 0, 0, sw, sh, 0, 0, w, h)
  for (const z of st.zones) blurArea(ctx, src, z.x / 100 * sw, z.y / 100 * sh, z.w / 100 * sw, z.h / 100 * sh, z.x / 100 * w, z.y / 100 * h, z.w / 100 * w, z.h / 100 * h, tmp)
  if (panic) { blurArea(ctx, src, 0, 0, sw, sh, 0, 0, w, h, tmp); return }
  if (!st.on) return
  const t = templateOf(st.templateId)
  const u = h / 100
  if (t.frame) { ctx.strokeStyle = t.accent; ctx.lineWidth = Math.max(2, u * 0.6); ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth) }
  if (t.badge) { ctx.fillStyle = t.accent; round(ctx, u * 3, u * 3, u * 15, u * 6, u * 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 ${u * 3.2}px system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.fillText('LIVE', u * 5.2, u * 6) }
  const bottom = st.ticker && t.ticker ? 86 : 94
  if (t.lower !== 'none' && (st.title || st.subtitle)) {
    const bw = Math.min(w * 0.7, u * 70), bx = u * 3, by = u * (bottom - 15), bh = u * 14
    ctx.fillStyle = 'rgba(10,14,24,.82)'; round(ctx, bx, by, bw, bh, u * 1.6); ctx.fill()
    ctx.fillStyle = t.accent; ctx.fillRect(bx, by, u * 1.1, bh)
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic'
    ctx.font = `700 ${u * 4.6}px system-ui, sans-serif`; ctx.fillText(st.title.slice(0, 46), bx + u * 3, by + u * 6.2, bw - u * 5)
    ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.font = `500 ${u * 3.4}px system-ui, sans-serif`; ctx.fillText(st.subtitle.slice(0, 60), bx + u * 3, by + u * 11.2, bw - u * 5)
  }
  if (st.ticker && t.ticker) {
    ctx.fillStyle = t.accent; ctx.fillRect(0, h - u * 8, w, u * 8)
    ctx.fillStyle = '#fff'; ctx.font = `600 ${u * 3.6}px system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.fillText(st.ticker.slice(0, 120), u * 3, h - u * 4, w - u * 6)
  }
  if (st.caption) {
    ctx.font = `600 ${u * 4}px system-ui, sans-serif`; ctx.textBaseline = 'middle'
    const tw = Math.min(w * 0.9, ctx.measureText(st.caption).width + u * 5), cx = (w - tw) / 2, cy = h - u * (st.ticker && t.ticker ? 24 : 18)
    ctx.fillStyle = 'rgba(0,0,0,.7)'; round(ctx, cx, cy - u * 3.5, tw, u * 7, u * 1.4); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(st.caption.slice(-90), w / 2, cy, tw - u * 3); ctx.textAlign = 'left'
  }
}

/**
 * A LiveKit track processor: it takes the camera track, draws each frame with the template, and hands back the new track.
 * It reads the template state at every frame, so changes show at once with no restart.
 */
export function createOverlayProcessor() {
  let video: HTMLVideoElement | null = null
  let canvas: HTMLCanvasElement | null = null
  let timer = 0
  const tmp = document.createElement('canvas')
  const proc = {
    name: 'valmart-overlay',
    processedTrack: undefined as MediaStreamTrack | undefined,
    async init(opts: { track: MediaStreamTrack }) {
      video = document.createElement('video'); video.muted = true; video.playsInline = true
      video.srcObject = new MediaStream([opts.track])
      await video.play().catch(() => undefined)
      const s = opts.track.getSettings()
      canvas = document.createElement('canvas'); canvas.width = s.width ?? 960; canvas.height = s.height ?? 540
      const ctx = canvas.getContext('2d')!
      const out = canvas.captureStream(30)
      proc.processedTrack = out.getVideoTracks()[0]
      // a timer, not requestAnimationFrame: a live must keep going when the tab is in the background
      timer = window.setInterval(() => {
        if (!video || !canvas || !video.videoWidth) return
        drawFrame(ctx, video, video.videoWidth, video.videoHeight, canvas.width, canvas.height, useOverlay.getState(), useDelay.getState().panic, tmp)
      }, 33)
    },
    async restart(opts: { track: MediaStreamTrack }) { await proc.destroy(); await proc.init(opts) },
    async destroy() { window.clearInterval(timer); if (video) { video.srcObject = null; video = null }; canvas = null; proc.processedTrack = undefined },
  }
  return proc
}

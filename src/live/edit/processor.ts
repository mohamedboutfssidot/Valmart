// A LiveKit track processor: it takes the camera track, applies frame, colour, blur and the template, and hands back the new track.
// It reads the state at every frame, so changes show at once with no restart. Quality (size and frame rate) sets the size of what is published.
import { useDelay } from '../delay'
import { useOverlay, styleOf } from '../overlay/templates'
import { useEdit } from './adjust'
import { makeStage, renderStage, sizeFor } from './pipeline'

export function createOverlayProcessor() {
  let video: HTMLVideoElement | null = null
  let canvas: HTMLCanvasElement | null = null
  let timer = 0
  const stage = makeStage()
  let last = 0
  const proc = {
    name: 'valmart-overlay',
    processedTrack: undefined as MediaStreamTrack | undefined,
    async init(opts: { track: MediaStreamTrack }) {
      video = document.createElement('video'); video.muted = true; video.playsInline = true
      video.srcObject = new MediaStream([opts.track])
      await video.play().catch(() => undefined)
      canvas = document.createElement('canvas'); canvas.width = 960; canvas.height = 540
      const ctx = canvas.getContext('2d')!
      proc.processedTrack = canvas.captureStream(60).getVideoTracks()[0]
      // a timer, not requestAnimationFrame: a live must keep going when the tab is in the background
      timer = window.setInterval(() => {
        if (!video || !canvas || !video.videoWidth) return
        const edit = useEdit.getState().edit, now = performance.now()
        if (now - last < 1000 / edit.quality.fps - 3) return
        last = now
        // never publish more than the camera gives
        const h = Math.min(edit.quality.height, edit.frame.rotate % 180 ? video.videoWidth : video.videoHeight)
        const { w, h: hh } = sizeFor(edit.frame.aspect, h)
        const st = useOverlay.getState()
        const q = renderStage(stage, video, video.videoWidth, video.videoHeight, w, hh, edit, st, useDelay.getState().panic, styleOf(st))
        if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh }
        ctx.drawImage(q, 0, 0)
      }, 16)
    },
    async restart(opts: { track: MediaStreamTrack }) { await proc.destroy(); await proc.init(opts) },
    async destroy() { window.clearInterval(timer); if (video) { video.srcObject = null; video = null }; canvas = null; proc.processedTrack = undefined },
  }
  return proc
}

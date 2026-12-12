// The picture pipeline, the same for the studio preview and for what is published:
//   source -> frame (crop, zoom, turn, flip) -> colour -> blur/cover/graphics (drawFrame) -> quality
// Colour is done on the pixels, not with `ctx.filter`, because Safari does not have it.
import { drawFrame } from '../overlay/compose'
import type { OverlayState, Snapshot } from '../overlay/templates'
import { isDefaultColor, ratioOf, type Color, type Edit, type Frame } from './adjust'

export const sizeFor = (aspect: Frame['aspect'], h: number) => ({ w: Math.max(2, Math.round((h * ratioOf(aspect)) / 2) * 2), h })

/** Resizes a canvas only when it has to: resizing clears it. */
export function fit(c: HTMLCanvasElement, w: number, h: number) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h } return c.getContext('2d', { willReadFrequently: true })! }

/** Draws the source so it covers the whole canvas, with zoom, pan, quarter turns, tilt and flips. */
export function framePicture(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, w: number, h: number, f: Frame) {
  const quarter = f.rotate === 90 || f.rotate === 270
  const rw = quarter ? sh : sw, rh = quarter ? sw : sh
  const a = (Math.abs(f.tilt) * Math.PI) / 180
  let k = Math.max(w / rw, h / rh)
  if (a) k *= Math.cos(a) + Math.sin(a) * Math.max(w / h, h / w) // a tilted picture must still fill the corners
  k *= f.zoom / 100
  ctx.save()
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h)
  ctx.translate(w / 2 + (f.panX / 100) * w * 0.5, h / 2 + (f.panY / 100) * h * 0.5)
  ctx.rotate(((f.rotate + f.tilt) * Math.PI) / 180)
  ctx.scale(f.flipH ? -k : k, f.flipV ? -k : k)
  ctx.drawImage(src, -sw / 2, -sh / 2, sw, sh)
  ctx.restore()
}

let noise: HTMLCanvasElement | null = null
const grainTile = () => {
  if (noise) return noise
  noise = document.createElement('canvas'); noise.width = noise.height = 128
  const g = noise.getContext('2d')!, im = g.createImageData(128, 128)
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255 }
  g.putImageData(im, 0, 0)
  return noise
}

const lut = (fn: (v: number) => number) => { const t = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) t[i] = Math.round(fn(i / 255) * 255); return t }

/** Exposure, contrast, saturation, temperature, tint, sharpen, vignette and grain, on the pixels already drawn. */
let bloomTile: HTMLCanvasElement | null = null
export function gradeColor(ctx: CanvasRenderingContext2D, w: number, h: number, c: Color) {
  if (isDefaultColor(c)) return
  if (c.exposure || c.contrast || c.saturation || c.temperature || c.tint || c.sharpen || c.highlights || c.shadows || c.fade || c.vibrance || c.hue || c.shadowTone || c.highlightTone) {
    const im = ctx.getImageData(0, 0, w, h), d = im.data
    const gain = Math.pow(2, c.exposure / 100), k = 1 + c.contrast / 100
    const rg = 1 + (c.temperature / 100) * 0.28, bg = 1 - (c.temperature / 100) * 0.28, gg = 1 - (c.tint / 100) * 0.18
    const curve = (v: number, g: number) => { const x = ((v * gain * g - 0.5) * k + 0.5); return x < 0 ? 0 : x > 1 ? 1 : x }
    const lr = lut((v) => curve(v, rg)), lg = lut((v) => curve(v, gg)), lb = lut((v) => curve(v, bg))
    const s = 1 + c.saturation / 100
    const hi = c.highlights / 100 * 70, sh = c.shadows / 100 * 70, fa = c.fade / 100, vb = c.vibrance / 100
    const st = c.shadowTone / 100 * 42, ht = c.highlightTone / 100 * 42
    const ang = (c.hue * Math.PI) / 180, cs = Math.cos(ang), sn = Math.sin(ang)
    // standard hue rotation matrix
    const m = [0.213 + cs * 0.787 - sn * 0.213, 0.715 - cs * 0.715 - sn * 0.715, 0.072 - cs * 0.072 + sn * 0.928, 0.213 - cs * 0.213 + sn * 0.143, 0.715 + cs * 0.285 + sn * 0.14, 0.072 - cs * 0.072 - sn * 0.283, 0.213 - cs * 0.213 - sn * 0.787, 0.715 - cs * 0.715 + sn * 0.715, 0.072 + cs * 0.928 + sn * 0.072]
    const any = hi || sh || st || ht
    for (let i = 0; i < d.length; i += 4) {
      let r = lr[d[i]], g = lg[d[i + 1]], b = lb[d[i + 2]]
      if (any) {
        const t = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, sw = (1 - t) * (1 - t), hw = t * t
        const add = sh * sw + hi * hw
        const tone = st * sw + ht * hw
        r += add + tone; g += add - Math.abs(tone) * 0.12 + (tone < 0 ? -tone * 0.3 : 0); b += add - tone
      }
      if (s !== 1) { const l = 0.2126 * r + 0.7152 * g + 0.0722 * b; r = l + (r - l) * s; g = l + (g - l) * s; b = l + (b - l) * s }
      if (vb) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), low = 1 - (mx - mn) / 255, v = 1 + vb * low; const l = 0.2126 * r + 0.7152 * g + 0.0722 * b; r = l + (r - l) * v; g = l + (g - l) * v; b = l + (b - l) * v }
      if (c.hue) { const r0 = r, g0 = g, b0 = b; r = m[0] * r0 + m[1] * g0 + m[2] * b0; g = m[3] * r0 + m[4] * g0 + m[5] * b0; b = m[6] * r0 + m[7] * g0 + m[8] * b0 }
      if (fa) { r = fa * 38 + r * (1 - fa * 0.15); g = fa * 38 + g * (1 - fa * 0.15); b = fa * 38 + b * (1 - fa * 0.15) }
      d[i] = r; d[i + 1] = g; d[i + 2] = b
    }
    if (c.sharpen > 0) {
      const a = (c.sharpen / 100) * 0.8, src = new Uint8ClampedArray(d), row = w * 4
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * row + x * 4; for (let ch = 0; ch < 3; ch++) d[i + ch] = src[i + ch] * (1 + 4 * a) - a * (src[i + ch - 4] + src[i + ch + 4] + src[i + ch - row] + src[i + ch + row]) }
    }
    ctx.putImageData(im, 0, 0)
  }
  if (c.glow > 0) {
    // soft bloom: a small copy, scaled back up (blurred), added on top
    const bt = bloomTile ?? (bloomTile = document.createElement('canvas'))
    bt.width = Math.max(2, Math.round(w / 10)); bt.height = Math.max(2, Math.round(h / 10))
    const bg2 = bt.getContext('2d')!; bg2.imageSmoothingEnabled = true; bg2.clearRect(0, 0, bt.width, bt.height); bg2.drawImage(ctx.canvas, 0, 0, w, h, 0, 0, bt.width, bt.height)
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = (c.glow / 100) * 0.55; ctx.imageSmoothingEnabled = true; ctx.drawImage(bt, 0, 0, bt.width, bt.height, 0, 0, w, h); ctx.restore()
  }
  if (c.vignette > 0) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) / 2)
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${(c.vignette / 100) * 0.85})`)
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
  }
  if (c.grain > 0) {
    ctx.save(); ctx.globalAlpha = (c.grain / 100) * 0.3; ctx.globalCompositeOperation = 'overlay'
    ctx.fillStyle = ctx.createPattern(grainTile(), 'repeat')!
    ctx.translate(-Math.random() * 128, -Math.random() * 128); ctx.fillRect(0, 0, w + 128, h + 128); ctx.restore()
  }
}

/** Makes the picture look like a lower quality when asked, so the host sees what a small stream costs. */
export function degrade(c: HTMLCanvasElement, height: number, profile: Edit['quality']['profile'], tmp: HTMLCanvasElement) {
  const scale = Math.min(1, height / 720) * (profile === 'saver' ? 0.8 : 1)
  if (scale >= 0.98) return
  const w = Math.max(2, Math.round(c.width * scale)), h = Math.max(2, Math.round(c.height * scale))
  tmp.width = w; tmp.height = h
  tmp.getContext('2d')!.drawImage(c, 0, 0, w, h)
  const g = c.getContext('2d')!; g.imageSmoothingEnabled = true; g.drawImage(tmp, 0, 0, w, h, 0, 0, c.width, c.height)
}

/** One output: frame + colour into `P`, then blur, covers and graphics into `Q` (same size), then quality. */
export interface Stage { P: HTMLCanvasElement; Q: HTMLCanvasElement; tmp: HTMLCanvasElement; tmp2: HTMLCanvasElement }
export const makeStage = (): Stage => ({ P: document.createElement('canvas'), Q: document.createElement('canvas'), tmp: document.createElement('canvas'), tmp2: document.createElement('canvas') })

export function renderStage(s: Stage, src: CanvasImageSource, sw: number, sh: number, w: number, h: number, edit: Edit, st: OverlayState, panic: boolean, style: Snapshot, opts: { zones?: boolean; degrade?: boolean } = {}) {
  const pg = fit(s.P, w, h)
  framePicture(pg, src, sw, sh, w, h, edit.frame)
  gradeColor(pg, w, h, edit.color)
  const qg = fit(s.Q, w, h)
  drawFrame(qg, s.P, w, h, w, h, opts.zones === false ? { ...st, zones: [], slate: null } : st, opts.zones === false ? false : panic, s.tmp, style)
  if (opts.degrade) degrade(s.Q, edit.quality.height, edit.quality.profile, s.tmp2)
  return s.Q
}

/** Draws a framed picture centred in a pane. Returns where it landed, so guides can be drawn on it. */
export function present(ctx: CanvasRenderingContext2D, cw: number, ch: number, pic: HTMLCanvasElement, bg: Frame['bg'], tmp: HTMLCanvasElement) {
  if (Math.abs(pic.width / pic.height - cw / ch) < 0.01) { ctx.drawImage(pic, 0, 0, cw, ch); return { x: 0, y: 0, w: cw, h: ch } }
  if (bg === 'blur') {
    tmp.width = 16; tmp.height = Math.max(2, Math.round((16 * ch) / cw))
    const t = tmp.getContext('2d')!; t.drawImage(pic, 0, 0, tmp.width, tmp.height)
    ctx.imageSmoothingEnabled = true; ctx.drawImage(tmp, 0, 0, cw, ch); ctx.fillStyle = 'rgba(8,12,20,.55)'; ctx.fillRect(0, 0, cw, ch)
  } else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch) }
  const k = Math.min(cw / pic.width, ch / pic.height), w = pic.width * k, h = pic.height * k, x = (cw - w) / 2, y = (ch - h) / 2
  ctx.drawImage(pic, x, y, w, h)
  return { x, y, w, h }
}

/** Luma histogram, 32 bins, from a tiny copy of the picture. */
export function histogram(pic: HTMLCanvasElement, tmp: HTMLCanvasElement): number[] {
  tmp.width = 64; tmp.height = 36
  const g = tmp.getContext('2d', { willReadFrequently: true })!
  g.drawImage(pic, 0, 0, 64, 36)
  const d = g.getImageData(0, 0, 64, 36).data, bins = new Array<number>(32).fill(0)
  for (let i = 0; i < d.length; i += 4) bins[Math.min(31, ((0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 256) * 32 | 0)]++
  const max = Math.max(...bins) || 1
  return bins.map((b) => b / max)
}

/** "Auto fix": looks at the picture and proposes exposure, contrast and temperature. Only a starting point. */
export function autoFix(pic: HTMLCanvasElement, tmp: HTMLCanvasElement): Partial<Color> {
  tmp.width = 64; tmp.height = 36
  const g = tmp.getContext('2d', { willReadFrequently: true })!
  g.drawImage(pic, 0, 0, 64, 36)
  const d = g.getImageData(0, 0, 64, 36).data
  let l = 0, r = 0, b = 0, n = 0
  const lums: number[] = []
  for (let i = 0; i < d.length; i += 4) { const y = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; lums.push(y); l += y; r += d[i]; b += d[i + 2]; n++ }
  const mean = l / n
  const sd = Math.sqrt(lums.reduce((a, y) => a + (y - mean) ** 2, 0) / n)
  const clampv = (v: number, m: number) => Math.round(Math.max(-m, Math.min(m, v)))
  return { exposure: clampv(Math.log2(0.45 / Math.max(0.05, mean)) * 100 * 0.8, 60), contrast: clampv((0.22 - sd) * 220, 35), temperature: clampv(((b - r) / n / 255) * 120, 25), saturation: 8 }
}

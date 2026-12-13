// Draws the template (and blur) onto a camera picture, about 30 times a second, on the host's own device.
// No server and no extra delay: the result is the picture that gets published.
import { SLATE_KICKER, slateEtaText, slateInfo, templateOf, useOverlay, type OverlayState, type Snapshot } from './templates'

/** Blur without `ctx.filter` (Safari lacks it): draw the area tiny, then stretch it back. `oval` clips to an ellipse. */
function blurArea(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, tmp: HTMLCanvasElement, oval = false) {
  const k = 14
  tmp.width = Math.max(2, Math.round(dw / k)); tmp.height = Math.max(2, Math.round(dh / k))
  const t = tmp.getContext('2d')!
  t.imageSmoothingEnabled = true
  t.drawImage(src, sx, sy, sw, sh, 0, 0, tmp.width, tmp.height)
  ctx.save(); ctx.beginPath()
  if (oval) ctx.ellipse(dx + dw / 2, dy + dh / 2, dw / 2, dh / 2, 0, 0, Math.PI * 2); else ctx.rect(dx, dy, dw, dh)
  ctx.clip(); ctx.imageSmoothingEnabled = true
  ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, dx, dy, dw, dh)
  ctx.fillStyle = 'rgba(10,14,24,.18)'; ctx.fillRect(dx, dy, dw, dh); ctx.restore()
}

const round = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h) }

/**
 * One frame: the picture, blur and cover zones, panic blur, slate, then the graphics. `w` and `h` are the output size.
 * `style` is the part that follows the picture's clock (template, title, ticker). When it is left out, `st` is used.
 * Zones, panic and the slate always come from `st`: safety applies to everyone at once.
 */
export function drawFrame(ctx: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, w: number, h: number, st: OverlayState, panic: boolean, tmp: HTMLCanvasElement, style: Snapshot = st) {
  ctx.drawImage(src, 0, 0, sw, sh, 0, 0, w, h)
  for (const z of st.zones) {
    const dx = z.x / 100 * w, dy = z.y / 100 * h, dw = z.w / 100 * w, dh = z.h / 100 * h
    if (z.kind === 'cover') { ctx.fillStyle = '#0b0f18'; round(ctx, dx, dy, dw, dh, h * 0.012); ctx.fill() }
    else blurArea(ctx, src, z.x / 100 * sw, z.y / 100 * sh, z.w / 100 * sw, z.h / 100 * sh, dx, dy, dw, dh, tmp, z.kind === 'oval')
  }
  if (panic || (st.slate && st.slateStyle === 'glass')) blurArea(ctx, src, 0, 0, sw, sh, 0, 0, w, h, tmp)
  const u = h / 100
  if (st.slate) {
    const sl = slateInfo(st.slate, st.slateTexts)
    if (st.slateStyle === 'strip') {
      const bh = u * 20, by = h - bh - u * 4
      ctx.fillStyle = 'rgba(8,12,20,.88)'; round(ctx, u * 4, by, w - u * 8, bh, u * 3); ctx.fill()
      ctx.fillStyle = sl.tone; ctx.fillRect(u * 4, by + u * 3, u * 1.1, bh - u * 6)
      ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
      ctx.font = `800 ${u * 5.6}px system-ui, sans-serif`; ctx.fillText(sl.title, u * 8, by + u * 9, w - u * 16)
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = `500 ${u * 3.4}px system-ui, sans-serif`; ctx.fillText(sl.line, u * 8, by + u * 15.5, w - u * 16)
      return
    }
    const glass = st.slateStyle !== 'dark'
    ctx.fillStyle = glass ? 'rgba(8,12,20,.55)' : 'rgba(8,12,20,.97)'; ctx.fillRect(0, 0, w, h)
    const eta = slateEtaText(st.slate, st.slateEta)
    const cw = Math.min(w * 0.84, u * 150), ch = u * (eta ? 50 : 42), cx = (w - cw) / 2, cy = (h - ch) / 2
    if (glass) { ctx.fillStyle = 'rgba(255,255,255,.10)'; round(ctx, cx, cy, cw, ch, u * 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.24)'; ctx.lineWidth = Math.max(1, u * 0.3); round(ctx, cx, cy, cw, ch, u * 4); ctx.stroke() }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
    const kick = SLATE_KICKER[st.slate].toUpperCase()
    ctx.font = `700 ${u * 3}px system-ui, sans-serif`
    const kw = ctx.measureText(kick).width + u * 8
    ctx.fillStyle = sl.tone; round(ctx, w / 2 - kw / 2, cy + u * 5, kw, u * 5.6, u * 2.8); ctx.fill()
    ctx.fillStyle = '#10141c'; ctx.fillText(kick, w / 2 + u * 1, cy + u * 9, cw)
    ctx.fillStyle = '#fff'; ctx.font = `800 ${u * 7.4}px system-ui, sans-serif`; ctx.fillText(sl.title, w / 2, cy + u * 22, cw * 0.92)
    ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.font = `500 ${u * 3.6}px system-ui, sans-serif`; ctx.fillText(sl.line, w / 2, cy + u * 30, cw * 0.9)
    if (eta) {
      ctx.font = `700 ${u * 3.2}px system-ui, sans-serif`
      const ew = ctx.measureText(eta).width + u * 8
      ctx.fillStyle = 'rgba(255,255,255,.16)'; round(ctx, w / 2 - ew / 2, cy + u * 36, ew, u * 6.4, u * 3.2); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.fillText(eta, w / 2, cy + u * 40.6, cw)
    }
    ctx.textAlign = 'left'
    return
  }
  if (panic) return
  if (!style.on) return
  const t = templateOf(style.templateId, st.custom)
  if (t.frame) { ctx.strokeStyle = t.accent; ctx.lineWidth = Math.max(2, u * 0.6); ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth) }
  if (t.badge) { ctx.fillStyle = t.accent; round(ctx, u * 3, u * 3, u * 15, u * 6, u * 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 ${u * 3.2}px system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.fillText('LIVE', u * 5.2, u * 6) }
  if (style.watermark) { ctx.font = `700 ${u * 3.4}px system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.fillText(style.watermark.slice(0, 24), w - u * 3, u * 6); ctx.textAlign = 'left' }
  const hasTicker = !!style.ticker && t.ticker
  const bottom = hasTicker ? 86 : 94
  if (t.lower !== 'none' && (style.title || style.subtitle)) {
    const bw = Math.min(w * 0.7, u * 70), bh = u * 14, by = u * (bottom - 15)
    const bx = t.pos === 'center' ? (w - bw) / 2 : t.pos === 'right' ? w - bw - u * 3 : u * 3
    if (t.look === 'glass') { blurArea(ctx, src, bx / w * sw, by / h * sh, bw / w * sw, bh / h * sh, bx, by, bw, bh, tmp); ctx.fillStyle = 'rgba(255,255,255,.16)'; round(ctx, bx, by, bw, bh, u * 1.6); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke() }
    else if (t.look === 'outline') { ctx.fillStyle = 'rgba(10,14,24,.35)'; round(ctx, bx, by, bw, bh, u * 1.6); ctx.fill(); ctx.strokeStyle = t.accent; ctx.lineWidth = Math.max(2, u * 0.5); ctx.stroke() }
    else { ctx.fillStyle = 'rgba(10,14,24,.82)'; round(ctx, bx, by, bw, bh, u * 1.6); ctx.fill() }
    if (t.look !== 'outline') { ctx.fillStyle = t.accent; ctx.fillRect(bx, by, u * 1.1, bh) }
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic'
    ctx.font = `700 ${u * 4.6}px system-ui, sans-serif`; ctx.fillText(style.title.slice(0, 46), bx + u * 3, by + u * 6.2, bw - u * 5)
    ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.font = `500 ${u * 3.4}px system-ui, sans-serif`; ctx.fillText(style.subtitle.slice(0, 60), bx + u * 3, by + u * 11.2, bw - u * 5)
  }
  if (hasTicker) {
    ctx.fillStyle = t.accent; ctx.fillRect(0, h - u * 8, w, u * 8)
    ctx.fillStyle = '#fff'; ctx.font = `600 ${u * 3.6}px system-ui, sans-serif`; ctx.textBaseline = 'middle'; ctx.fillText(style.ticker.slice(0, 120), u * 3, h - u * 4, w - u * 6)
  }
  if (st.caption) {
    ctx.font = `600 ${u * 4}px system-ui, sans-serif`; ctx.textBaseline = 'middle'
    const tw = Math.min(w * 0.9, ctx.measureText(st.caption).width + u * 5), cx = (w - tw) / 2, cy = h - u * (hasTicker ? 24 : 18)
    ctx.fillStyle = 'rgba(0,0,0,.7)'; round(ctx, cx, cy - u * 3.5, tw, u * 7, u * 1.4); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(st.caption.slice(-90), w / 2, cy, tw - u * 3); ctx.textAlign = 'left'
  }
}

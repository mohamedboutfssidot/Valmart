// Short sound effects made with the browser (no files). Used for tools starting, running out of time and ending, and for paid messages.
let ctx: AudioContext | null = null
const ac = () => {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch { return null }
}
function tone(c: AudioContext, f: number, at: number, dur: number, vol = 0.14, type: OscillatorType = 'sine') {
  const o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.value = f
  g.gain.setValueAtTime(0.0001, c.currentTime + at)
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + at + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur)
  o.connect(g).connect(c.destination); o.start(c.currentTime + at); o.stop(c.currentTime + at + dur + 0.05)
}
export type Sfx = 'start' | 'tick' | 'end' | 'message'
export function playSfx(k: Sfx) {
  const c = ac(); if (!c) return
  if (k === 'start') { tone(c, 660, 0, 0.16); tone(c, 880, 0.12, 0.22) }
  else if (k === 'tick') { tone(c, 1000, 0, 0.06, 0.1, 'triangle'); tone(c, 1000, 0.18, 0.06, 0.1, 'triangle') }
  else if (k === 'end') { tone(c, 784, 0, 0.18); tone(c, 988, 0.14, 0.18); tone(c, 1318, 0.28, 0.45) }
  else { tone(c, 988, 0, 0.12, 0.12, 'triangle'); tone(c, 1318, 0.1, 0.3, 0.12, 'triangle') }
}

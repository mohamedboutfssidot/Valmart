// Paid messages: a viewer pays at least $0.50 (50 demo coins) and the message is read aloud and shown as a block on the live,
// for the host and for everyone watching. It travels in the normal chat, with a small marker in front of the text.
import { useEffect, useRef, useState } from 'react'
import { SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react'
import type { Msg } from '../hooks/useLiveSim'
import { speak, stopSpeaking } from './tts'
import { playSfx } from './sfx'

export const COINS_PER_USD = 100
export const MIN_PAID_COINS = 50
export const PAID_TIERS = [50, 100, 250, 500, 1000] as const
const MARK = '\u2063$'
export const usd = (coins: number) => `$${(coins / COINS_PER_USD).toFixed(2)}`
export const encodePaid = (coins: number, text: string) => `${MARK}${coins}\u2063${text.trim().slice(0, 140)}`
export function parsePaid(t: string): { coins: number; text: string } | null {
  if (!t.startsWith(MARK)) return null
  const i = t.indexOf('\u2063', MARK.length)
  const coins = Number(t.slice(MARK.length, i))
  if (i < 0 || !Number.isFinite(coins) || coins < MIN_PAID_COINS) return null
  return { coins, text: t.slice(i + 1) }
}
export const paidTotal = (msgs: Msg[]) => msgs.reduce((n, m) => n + (parsePaid(m.text)?.coins ?? 0), 0)
export const paidCount = (msgs: Msg[]) => msgs.filter((m) => parsePaid(m.text)).length

const MUTE = 'valmart-tts-mute'
const spoken = new Set<number | string>()
const tone = (c: number) => (c >= 500 ? 'pm-gold' : c >= 100 ? 'pm-hot' : 'pm-base')

/** The block on the video. It shows each paid message for a few seconds, one after the other, and reads it aloud. */
export function PaidToast({ msgs, className = '' }: { msgs: Msg[]; className?: string }) {
  const seen = useRef<Set<number | string>>(new Set(msgs.map((m) => m.id)))
  const [queue, setQueue] = useState<{ id: number | string; user: string; coins: number; text: string }[]>([])
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem(MUTE) === '1' } catch { return false } })
  const cur = queue[0]
  useEffect(() => {
    const fresh = msgs.filter((m) => !seen.current.has(m.id))
    if (!fresh.length) return
    const add: typeof queue = []
    for (const m of fresh) { seen.current.add(m.id); const p = parsePaid(m.text); if (p) add.push({ id: m.id, user: m.user, ...p }) }
    if (add.length) setQueue((q) => [...q, ...add])
  }, [msgs])
  useEffect(() => {
    if (!cur) return
    playSfx('message')
    const key = `${cur.user}-${cur.id}`
    if (!muted && !spoken.has(key)) { spoken.add(key); window.setTimeout(() => speak(`${cur.user} says: ${cur.text}`, 'en-US', { queue: true, badge: false }), 450) }
    const t = window.setTimeout(() => setQueue((q) => q.slice(1)), Math.min(15000, Math.max(6000, 3500 + cur.text.length * 85)))
    return () => window.clearTimeout(t)
  }, [cur?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!cur) return null
  return (
    <div key={cur.id} className={`pm-card ${tone(cur.coins)} pointer-events-auto absolute inset-x-3 top-14 z-20 mx-auto max-w-[460px] ${className}`} role="status" aria-live="polite" data-testid="paid-toast">
      <div className="pm-head">
        <span className="pm-avatar" aria-hidden="true">{cur.user.slice(0, 1).toUpperCase()}</span>
        <b className="min-w-0 flex-1 truncate">{cur.user}</b>
        <span className="pm-amt tabular-nums">{usd(cur.coins)}</span>
        <button type="button" aria-label={muted ? 'Turn the voice on' : 'Turn the voice off'} aria-pressed={!muted} onClick={() => { const m = !muted; setMuted(m); try { localStorage.setItem(MUTE, m ? '1' : '0') } catch { /* ignore */ } if (m) stopSpeaking() }} className="pm-mute">{muted ? <SpeakerSlash size={16} /> : <SpeakerHigh size={16} />}</button>
      </div>
      <p className="pm-text">{cur.text}</p>
      <span className="pm-bar" style={{ animationDuration: `${Math.min(15000, Math.max(6000, 3500 + cur.text.length * 85))}ms` }} aria-hidden="true" />
    </div>
  )
}

/** The tray under the chat where a viewer writes a paid message. */
export function PaidTray({ coins, onSend, onClose }: { coins: number; onSend: (encoded: string, cost: number) => string | null; onClose: () => void }) {
  const [amt, setAmt] = useState<number>(50)
  const [text, setText] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const ok = text.trim().length > 0 && coins >= amt
  return (
    <div className="fade-in border-t border-line px-3 pt-3" data-testid="paid-tray">
      <div className="mb-2 flex items-center justify-between text-xs text-fg-muted">
        <span><b className="text-fg">Paid message</b> · read aloud and shown on the live</span>
        <span className="flex items-center gap-3"><span className="tabular-nums">{coins} demo coins</span><button type="button" onClick={onClose} className="font-semibold text-fg hover:underline">Close</button></span>
      </div>
      <div className="mb-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Amount">
        {PAID_TIERS.map((c) => (
          <button key={c} type="button" role="radio" aria-checked={amt === c} onClick={() => setAmt(c)} className={`rounded-full border px-3 py-1.5 text-[13px] font-bold tabular-nums transition-colors active:scale-95 ${amt === c ? 'border-sun bg-sun text-ink-950' : 'border-line bg-ink-900 hover:border-sky'}`}>{usd(c)}</button>
        ))}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 140))} rows={2} placeholder="Your question or message for the host" aria-label="Paid message" data-testid="paid-text" className="w-full resize-none rounded-md border border-line bg-ink-900 px-3 py-2 text-[14px] placeholder:text-fg-muted focus:border-sky focus:outline-none" />
      <div className="flex items-center gap-2 pb-3 pt-2">
        <span className="text-xs text-fg-muted tabular-nums">{text.length}/140 · minimum $0.50</span>
        <button type="button" disabled={!ok} data-testid="paid-send" onClick={() => { const r = onSend(encodePaid(amt, text), amt); setNote(r); if (!r) { setText(''); onClose() } }} className="ml-auto rounded-full bg-sun px-4 py-2 text-sm font-bold text-ink-950 transition active:scale-95 disabled:opacity-40">Send for {usd(amt)}</button>
      </div>
      {(note || coins < amt) && <p className="-mt-1 pb-2 text-xs text-sun-soft">{note ?? 'Not enough demo coins. Add some in your wallet.'}</p>}
    </div>
  )
}

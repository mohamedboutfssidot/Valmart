// Like and the other one-tap actions on a live. Likes are kept on this device (demo).
import { useState, type CSSProperties } from 'react'
import { ChatCircleDots, Heart, ShareFat } from '@phosphor-icons/react'
import { create } from 'zustand'
import { formatCount, type Stream } from '../data/mock'

const KEY = 'valmart-likes'
const load = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
const useLikes = create<{ ids: string[]; toggle: (id: string) => void }>((set) => ({
  ids: load(),
  toggle: (id) => set((s) => {
    const ids = s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id]
    try { localStorage.setItem(KEY, JSON.stringify(ids)) } catch { /* private window */ }
    return { ids }
  }),
}))

function useLike(s: Stream) {
  const liked = useLikes((x) => x.ids.includes(s.id))
  const toggle = useLikes((x) => x.toggle)
  return { liked, count: formatCount(Math.round(s.viewers * 2.4) + (liked ? 1 : 0)), toggle: () => toggle(s.id) }
}

/** Small pill, for the web pages. */
export function LikePill({ s, className = '' }: { s: Stream; className?: string }) {
  const { liked, count, toggle } = useLike(s)
  return (
    <button type="button" onClick={toggle} aria-pressed={liked} aria-label={liked ? 'Remove like' : 'Like'} data-testid="like-btn" className={`inline-flex shrink-0 items-center gap-1.5 rounded-pill border border-line px-3 py-1.5 text-xs font-bold transition hover:border-sky active:scale-95 ${className}`}>
      <Heart key={String(liked)} size={16} weight={liked ? 'fill' : 'bold'} className={liked ? 'pop-in text-[#ff3b5c]' : ''} /><span className="tabular-nums">{count}</span>
    </button>
  )
}

const round = 'grid h-12 w-12 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition active:scale-90'
const label = 'text-[11px] font-bold tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,.6)]'

/** The column on the right of a phone live: like, chat, share. */
export function ActionRail({ s, onChat, className = '' }: { s: Stream; onChat: () => void; className?: string }) {
  const { liked, count, toggle } = useLike(s)
  const [copied, setCopied] = useState(false)
  const [burst, setBurst] = useState(0)
  const share = () => {
    const data = { title: s.title, url: window.location.href }
    if (navigator.share) { void navigator.share(data).catch(() => undefined); return }
    void navigator.clipboard?.writeText(data.url).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500) }).catch(() => undefined)
  }
  return (
    <div className={`lv-rail flex flex-col items-center gap-3 ${className}`} role="group" aria-label="Live actions" data-testid="action-rail">
      <button type="button" onClick={() => { setBurst(liked ? 0 : Date.now()); toggle() }} aria-pressed={liked} aria-label={liked ? 'Remove like' : 'Like'} data-testid="like-btn" className="flex flex-col items-center gap-1">
        <span className={`relative ${round}`}><Heart key={String(liked)} size={26} weight="fill" className={liked ? 'lv-heart text-[#ff3b5c]' : ''} />
          {liked && burst > 0 && <span key={burst} aria-hidden="true"><i className="lv-burst" />{[[-28, -30], [4, 14], [26, 34]].map(([x, r], n) => <Heart key={n} size={16} weight="fill" className="lv-fly" style={{ '--x': `${x}px`, '--r': `${r}deg`, animationDelay: `${n * 0.08}s` } as CSSProperties} />)}</span>}
        </span><span className={label}>{count}</span>
      </button>
      <button type="button" onClick={onChat} aria-label="Open the chat" data-testid="chat-btn" className="flex flex-col items-center gap-1">
        <span className={round}><ChatCircleDots size={26} weight="fill" /></span><span className={label}>Chat</span>
      </button>
      <button type="button" onClick={share} aria-label="Share" data-testid="share-btn" className="flex flex-col items-center gap-1">
        <span className={round}><ShareFat size={24} weight="fill" /></span><span className={label}>{copied ? 'Copied' : 'Share'}</span>
      </button>
    </div>
  )
}

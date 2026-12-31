// The Lives page: one live at a time, full height. Scroll or swipe up for the next one, down for the one before.
// Only the live on screen and the next one play; the others stay as pictures. Sensitive lives wait behind a tap.
import { useEffect, useMemo, useRef, useState } from 'react'
import { WebLive } from './WebLive'
import { ArrowRight, CaretDown, CaretUp, X } from '@phosphor-icons/react'
import { cityOf, formatCount, hostOf, type Stream } from '../data/mock'
import { useExtra } from '../extra'
import { useDemo } from '../store'
import { hasCues, useCues } from './useCues'
import { useLiveSim } from '../hooks/useLiveSim'
import { VideoSlot } from '../components/VideoSlot'
import { Avatar } from '../components/ui'
import { GiftToast } from './ui'
import { GiftDock, useCoinPanel } from './CoinButton'
import { isSensitive, liveOrder } from './swipe'
import { ActionRail } from './Like'
import { ChatPanel } from '../components/ChatPanel'
import { Sheet } from '../mobile/Sheet'

function Item({ s, active, preload, onOpen, surface }: { s: Stream; active: boolean; preload: boolean; onOpen: (id: string) => void; surface: 'phone' | 'web' }) {
  const host = hostOf(s.hostId)
  const { followHosts, toggleHost } = useExtra()
  const { coins, spend, logGift } = useDemo()
  const [shown, setShown] = useState(!isSensitive(s))
  const following = followHosts.includes(host.id)
  return (
    <section className="lives-item relative h-full w-full shrink-0 snap-start snap-always overflow-hidden bg-black" data-testid="lives-item" data-live={s.id} aria-label={s.title}>
      {shown ? (
        <VideoSlot stream={s} player={active || preload} audio={active} showLabel={false} soundButton={false} fit="cover" className="!absolute !inset-0 !h-full !w-full !rounded-none !aspect-auto" />
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-ink-950 px-8 text-center" data-testid="sensitive-gate">
          <div><p className="text-lg font-bold">Sensitive live</p><p className="mt-1 text-sm text-fg-muted">{s.category}. This live can show people in difficult moments. Adults only.</p>
            <button type="button" onClick={() => setShown(true)} className="mt-4 rounded-pill bg-sky px-5 py-2.5 text-sm font-bold text-ink-950" data-testid="sensitive-open">Watch anyway</button></div>
        </div>
      )}
      {shown && active && <Live s={s} coins={coins} spend={spend} logGift={logGift} surface={surface} onOpen={onOpen} following={following} toggle={() => toggleHost(host.id)} />}
      {shown && !active && <Meta s={s} onOpen={onOpen} />}
    </section>
  )
}

function Meta({ s, onOpen }: { s: Stream; onOpen: (id: string) => void }) {
  const host = hostOf(s.hostId); const city = cityOf(s.cityId)
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 to-transparent p-4 pr-20 text-white">
      <p className="flex items-center gap-2 text-[15px] font-bold"><Avatar name={host.name} size={32} />{host.name}</p>
      <p className="mt-1 line-clamp-2 text-[14px]">{s.title}</p>
      <p className="mt-0.5 text-xs text-white/75">{s.category} · {s.place}, {city.name} · {formatCount(s.viewers)} watching</p>
      <button type="button" onClick={() => onOpen(s.id)} className="mt-3 rounded-pill bg-white/90 px-4 py-2 text-[13px] font-bold text-ink-950">Open live</button>
    </div>
  )
}

/** The live on screen: like, chat and share on the right, gifts and follow below. The chat opens on demand. */
function Live({ s, coins, spend, logGift, surface, onOpen, following, toggle }: { s: Stream; coins: number; spend: (n: number) => boolean; logGift: (g: { streamId: string; name: string; emoji: string; cost: number }) => void; surface: 'phone' | 'web'; onOpen: (id: string) => void; following: boolean; toggle: () => void }) {
  const host = hostOf(s.hostId)
  const sim = useLiveSim(cityOf(s.cityId).id, host.name, hasCues(s.id))
  useCues(s.id, { host: host.name, sim })
  const onGift = (g: { id: string; name: string; emoji: string; cost: number }) => {
    if (!spend(g.cost)) return 'Not enough demo coins.'
    sim.sendGift(g, 'You'); logGift({ streamId: s.id, name: g.name, emoji: g.emoji, cost: g.cost })
    return `Sent ${g.name} to ${host.name}.`
  }
  const panel = useCoinPanel(coins, onGift, surface)
  const city = cityOf(s.cityId)
  const [chat, setChat] = useState(false)
  return (
    <>
      <GiftToast bursts={sim.bursts} />
      <div className="lv-info absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 text-white">
        <ActionRail s={s} onChat={() => setChat(true)} className="absolute bottom-full right-2 mb-2" />
        <div className="flex items-center gap-2 pr-16">
          <span className="lv-ring shrink-0 rounded-full"><Avatar name={host.name} size={34} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-bold leading-tight">{host.name}</p>
            <p className="truncate text-[11.5px] leading-tight text-white/75">{formatCount(s.viewers)} watching · {city.name}</p>
          </div>
          <button type="button" key={String(following)} onClick={toggle} aria-pressed={following} data-testid="lives-follow" className={`pop-in shrink-0 rounded-pill px-3.5 py-1.5 text-[12px] font-bold active:scale-90 ${following ? 'bg-white/25 text-white' : 'bg-white text-ink-950'}`}>{following ? '✓ Following' : 'Follow'}</button>
        </div>
        <p className="mt-2 truncate pr-16 text-[13px]">{s.title}</p>
        <button type="button" onClick={() => onOpen(s.id)} data-testid="lives-open" className="lv-open relative mt-2 flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-sky text-[14px] font-extrabold text-ink-950 transition active:scale-95">
          <i className="lv-dot" aria-hidden="true" />Open live<ArrowRight size={16} weight="bold" className="lv-arrow" />
        </button>
        <GiftDock coins={coins} onGift={onGift} panel={panel} />
      </div>
      {chat && <Sheet onClose={() => setChat(false)} title="Chat"><ChatPanel msgs={sim.msgs} selfName="You" coins={coins} onGift={onGift} onSend={(t) => sim.send(t, 'You')} className="!h-[380px] !rounded-none !border-0 !bg-transparent" /></Sheet>}
      {panel.node}
    </>
  )
}

export function LivesFeed({ onOpen, onClose, surface, paused, className = '' }: { onOpen: (id: string) => void; onClose?: () => void; surface: 'phone' | 'web'; /** another screen covers the feed: stop its video and sound */ paused?: boolean; className?: string }) {
  const follow = useExtra((s) => s.followHosts)
  const lives = useMemo(() => liveOrder(follow, undefined, true), [follow])
  const box = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const go = (n: number) => { const el = box.current; if (!el) return; const k = Math.max(0, Math.min(lives.length - 1, n)); el.scrollTo({ top: k * el.clientHeight, behavior: 'smooth' }) }
  const held = () => !!document.querySelector('[data-cine]')
  const onScroll = () => { const el = box.current; if (el && el.clientHeight && !held()) setI(Math.round(el.scrollTop / el.clientHeight)) }
  const at = useRef(0); at.current = i
  useEffect(() => {
    const el = box.current; if (!el) return
    const keep = new ResizeObserver(() => { el.scrollTop = at.current * el.clientHeight })
    keep.observe(el); return () => keep.disconnect()
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (held()) return; const t = e.target as HTMLElement; if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') return; if (e.key === 'ArrowDown') { e.preventDefault(); go(i + 1) } if (e.key === 'ArrowUp') { e.preventDefault(); go(i - 1) } }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
  })
  const btn = 'grid h-10 w-10 place-items-center rounded-full bg-ink-950/75 text-fg backdrop-blur transition active:scale-90 disabled:opacity-30'
  const webPage = surface === 'web'
  const header = (
    <div className={webPage ? 'flex shrink-0 items-center justify-center' : 'pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent p-3'}>
      <h1 className={webPage ? 'sr-only' : 'pointer-events-auto text-lg font-bold text-white'}>Lives</h1>
      <span className={`pointer-events-auto flex items-center gap-2 ${webPage ? 'flex-col gap-3' : ''}`}>
        <button type="button" className={btn} onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous live" data-testid="feed-prev"><CaretUp size={18} weight="bold" /></button>
        <button type="button" className={btn} onClick={() => go(i + 1)} disabled={i >= lives.length - 1} aria-label="Next live" data-testid="feed-next"><CaretDown size={18} weight="bold" /></button>
        {onClose && <button type="button" className={btn} onClick={onClose} aria-label="Close Lives" data-testid="feed-close"><X size={18} /></button>}
      </span>
    </div>
  )
  return (
    <div className={`isolate overflow-hidden text-fg ${webPage ? 'flex gap-3' : 'bg-black'} ${className || 'relative'}`} data-testid="lives-feed">
      <div ref={box} onScroll={onScroll} className={`lives-feed flex snap-y snap-mandatory flex-col overflow-y-auto overscroll-contain ${webPage ? 'h-full min-w-0 flex-1' : 'h-full'}`} tabIndex={0} aria-label="Lives, scroll for the next live">
        {lives.map((s, k) => {
          const p = { s, active: !paused && k === i, preload: !paused && k === i + 1, onOpen }
          return webPage ? <WebLive key={s.id} s={s} active={p.active} preload={p.preload} /> : <Item key={s.id} {...p} surface={surface} />
        })}
      </div>
      {header}
    </div>
  )
}

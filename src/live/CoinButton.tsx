// Coins on the live video: one tap sends your last gift, a second button opens all gifts and the coin packs.
// Also holds the up/down buttons that move to the next live. Demo coins only.
import { useState, type ReactNode } from 'react'
import { CaretDown, CaretUp, Coins, X } from '@phosphor-icons/react'
import { GiftArt } from './theme'
import { GIFTS, TIERS, type Gift } from '../data/live'
import { COINS_PER_USD } from '../data/demo'
import { Sheet } from '../mobile/Sheet'
import { DAILY_CAP_USD, HOST_PCT, PACKS, centsPerCoin, giftById, hostGets, useCoins } from './coins'

type OnGift = (g: Gift) => string | undefined
type Tab = 'gifts' | 'buy'
export interface CoinPanelApi { open: (tab?: Tab, note?: string) => void; send: (g: Gift) => string | undefined; node: ReactNode }

const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'now' : `${m} min ago` }

function Panel({ coins, onGift, tab, setTab, note, setNote, onClose }: { coins: number; onGift: OnGift; tab: Tab; setTab: (t: Tab) => void; note: string; setNote: (s: string) => void; onClose: () => void }) {
  const { last, history, spentUsd, day, buy, logGift } = useCoins()
  const used = day === new Date().toISOString().slice(0, 10) ? spentUsd : 0
  const send = (g: Gift) => {
    if (coins < g.cost) { setTab('buy'); setNote(`${g.name} costs ${g.cost} coins. You have ${coins}. Pick a pack.`); return }
    const r = onGift(g); setNote(r ?? '')
    if (r && r.startsWith('Sent')) { logGift(g); onClose() }
  }
  return (
    <div className="flex flex-col gap-3 px-4 pb-5 pt-2 text-fg" data-testid="coin-panel">
      <div className="flex items-center justify-between rounded-2xl bg-ink-800 px-4 py-3">
        <span><span className="text-xs text-fg-muted">Your coins</span><span className="block text-xl font-bold tabular-nums" data-testid="coin-balance">{coins.toLocaleString('en-US')}</span></span>
        <span className="text-right text-xs text-fg-muted">{COINS_PER_USD} coins ≈ $1<br />The host keeps {HOST_PCT}%</span>
      </div>
      <div className="flex gap-2" role="tablist">
        {([['gifts', 'Gifts'], ['buy', 'Get coins']] as [Tab, string][]).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} data-testid={`coin-tab-${k}`} className={`flex-1 rounded-pill px-4 py-2 text-[13px] font-semibold ${tab === k ? 'bg-sky text-ink-950' : 'bg-ink-700 text-fg'}`}>{l}</button>)}
      </div>
      {note && <p role="status" className="rounded-xl bg-ink-800 px-3 py-2 text-[13px]" data-testid="coin-note">{note}</p>}
      {tab === 'gifts' ? (
        <div className="flex flex-col gap-3">
          {TIERS.map((t) => (
            <div key={t.id}>
              <p className="mb-1.5 text-xs font-semibold text-fg-muted">{t.name} · {t.range} coins</p>
              <div className="grid grid-cols-4 gap-1.5">
                {GIFTS.filter((g) => t.test(g.cost)).map((g) => (
                  <button key={g.id} type="button" onClick={() => send(g)} data-testid={`gift-${g.id}`} aria-label={`${g.name}, ${g.cost} coins`} className={`flex flex-col items-center gap-0.5 rounded-xl border bg-ink-900 py-2 active:scale-95 ${last === g.id ? 'border-sun' : 'border-line'} ${coins < g.cost ? 'opacity-50' : ''}`}>
                    <GiftArt id={g.id} emoji={g.emoji} size={34} /><span className="text-[11px] font-medium">{g.name}</span><span className="text-[11px] tabular-nums text-fg-muted">{g.cost}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="text-xs text-fg-muted">The Coins button on the video sends your last gift in one tap. Every gift shows on the video for the host and everyone watching.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {PACKS.map((p) => (
            <button key={p.id} type="button" data-testid={`pack-${p.coins}`} onClick={() => { const e = buy(p); setNote(e ?? `Added ${p.coins.toLocaleString('en-US')} demo coins.`) }} className="flex items-center gap-3 rounded-2xl border border-line bg-ink-800 px-4 py-3 text-left active:scale-[.98]">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-sun text-ink-950"><Coins size={20} weight="fill" /></span>
              <span className="min-w-0 flex-1"><span className="block font-bold tabular-nums">{p.coins.toLocaleString('en-US')} coins{p.best && <span className="ml-2 rounded-pill bg-sky px-2 py-px text-[10px] font-bold text-ink-950">Best value</span>}</span><span className="block text-xs text-fg-muted">{centsPerCoin(p)} cent per coin · host gets about ${hostGets(p.coins).toFixed(2)} if all sent</span></span>
              <span className="font-bold tabular-nums">${p.usd.toFixed(2)}</span>
            </button>
          ))}
          <p className="text-xs text-fg-muted">Demo only: no card is charged. New accounts can get up to ${DAILY_CAP_USD} of coins a day (${used.toFixed(2)} used today). You must be 18 or older to buy and send gifts.</p>
        </div>
      )}
      {history.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-semibold text-fg-muted">Your last coin moves</p>
          <ul className="flex flex-col gap-1" data-testid="coin-history">{history.slice(0, 5).map((h) => <li key={h.id} className="flex justify-between rounded-lg bg-ink-800 px-3 py-1.5 text-[12.5px]"><span>{h.label} <span className="text-fg-muted">· {ago(h.at)}</span></span><span className={`tabular-nums ${h.coins > 0 ? 'text-sky' : ''}`}>{h.coins > 0 ? '+' : ''}{h.coins}</span></li>)}</ul>
        </div>
      )}
    </div>
  )
}

/** The panel with its open state. Render `node` outside the video so it is not clipped. */
export function useCoinPanel(coins: number, onGift: OnGift, surface: 'phone' | 'web'): CoinPanelApi {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('gifts')
  const [note, setNote] = useState('')
  const close = () => setOpen(false)
  const body = <Panel coins={coins} onGift={onGift} tab={tab} setTab={setTab} note={note} setNote={setNote} onClose={close} />
  const node = !open ? null : surface === 'phone'
    ? <Sheet onClose={close} title="Gifts and coins">{body}</Sheet>
    : (
      <div className="fixed inset-0 z-[100] flex items-end justify-center bg-ink-950/60 sm:items-center" onClick={close}>
        <div role="dialog" aria-label="Gifts and coins" className="pop-in max-h-[88vh] w-full max-w-[520px] overflow-y-auto rounded-t-[24px] border border-line bg-ink-900 sm:rounded-card" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between px-5 pb-1 pt-4"><h2 className="font-display text-lg font-bold">Gifts and coins</h2><button type="button" onClick={close} aria-label="Close" className="rounded-full p-1.5 text-fg-muted hover:bg-ink-700"><X size={20} /></button></div>
          {body}
        </div>
      </div>
    )
  return { open: (t = 'gifts', n = '') => { setTab(t); setNote(n); setOpen(true) }, send: onGift, node }
}

const rbBase = 'grid place-items-center rounded-full bg-ink-950/75 text-fg backdrop-blur transition active:scale-90'

/** Buttons on the right edge of the video: previous live, your last gift, all gifts and coins, next live. */
export function LiveRail({ coins, onGift, panel, swipe, onPrev, onNext, nextTitle, compact }: { coins: number; onGift: OnGift; panel: CoinPanelApi; swipe?: boolean; onPrev?: () => void; onNext?: () => void; nextTitle?: string; compact?: boolean }) {
  const rb = `${rbBase} ${compact ? 'h-8 w-8' : 'h-10 w-10'}`
  const last = giftById(useCoins((s) => s.last))
  const logGift = useCoins((s) => s.logGift)
  const [flash, setFlash] = useState('')
  const quick = () => {
    if (coins < last.cost) return panel.open('buy', `${last.name} costs ${last.cost} coins. You have ${coins}. Pick a pack.`)
    const r = onGift(last)
    if (r && r.startsWith('Sent')) { logGift(last); setFlash(`−${last.cost}`); window.setTimeout(() => setFlash(''), 1200) }
  }
  return (
    <div className={`absolute right-3 z-[12] flex -translate-y-1/2 flex-col items-center ${compact ? 'top-[58%] gap-1.5' : 'top-1/2 gap-2'}`} data-testid="live-rail">
      {swipe && <button type="button" onClick={onPrev} className={rb} aria-label="Previous live" title="Previous live (Arrow up)" data-testid="prev-live"><CaretUp size={20} weight="bold" /></button>}
      <button type="button" onClick={quick} className={`relative grid place-items-center rounded-full bg-sun ${compact ? 'h-11 w-11' : 'h-12 w-12'} text-ink-950 shadow-lg transition active:scale-90`} aria-label={`Send ${last.name}, ${last.cost} coins`} title={`Send ${last.name} (${last.cost} coins)`} data-testid="coin-quick">
        <GiftArt id={last.id} emoji={last.emoji} size={28} />
        <span className="absolute -bottom-1 rounded-pill bg-ink-950 px-1.5 py-px text-[10px] font-bold tabular-nums text-fg">{flash || last.cost}</span>
      </button>
      <button type="button" onClick={() => panel.open('gifts')} className={rb} aria-label="Gifts and coins" title="All gifts and coin packs" data-testid="coin-open"><Coins size={20} weight="fill" /></button>
      {swipe && <button type="button" onClick={onNext} className={rb} aria-label={nextTitle ? `Next live: ${nextTitle}` : 'Next live'} title={nextTitle ? `Next live: ${nextTitle} (Arrow down)` : 'Next live (Arrow down)'} data-testid="next-live"><CaretDown size={20} weight="bold" /></button>}
    </div>
  )
}

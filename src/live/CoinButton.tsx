// Coins on the live video: one tap sends your last gift, a second button opens all gifts and the coin packs.
// Also holds the up/down buttons that move to the next live. Demo coins only.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Coins, X } from '@phosphor-icons/react'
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
  const [pick, setPick] = useState(() => giftById(last))
  const [qty, setQty] = useState(1)
  const [tier, setTier] = useState(() => TIERS.find((t) => t.test(pick.cost))!.id)
  const total = pick.cost * qty
  const short = total - coins
  const send = () => {
    if (short > 0) { setTab('buy'); setNote(`You need ${short.toLocaleString('en-US')} more coins for ${pick.name}${qty > 1 ? ` ×${qty}` : ''}.`); return }
    const r = onGift(qty > 1 ? { ...pick, name: `${pick.name} ×${qty}`, cost: total } : pick); setNote(r ?? '')
    if (r && r.startsWith('Sent')) { logGift({ ...pick, name: qty > 1 ? `${pick.name} ×${qty}` : pick.name, cost: total }); onClose() }
  }
  const chip = (on: boolean) => `rounded-pill px-3 py-1.5 text-[12.5px] font-semibold transition active:scale-95 ${on ? 'bg-fg text-ink-950' : 'bg-ink-800 text-fg-muted'}`
  return (
    <div className="flex flex-col gap-3 px-4 pb-4 pt-2 text-fg" data-testid="coin-panel">
      <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-sun/25 to-ink-800 px-4 py-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sun text-ink-950"><Coins size={22} weight="fill" /></span>
        <span className="min-w-0 flex-1"><span className="block text-2xl font-bold leading-none tabular-nums" data-testid="coin-balance">{coins.toLocaleString('en-US')}</span><span className="mt-1 block text-[11.5px] text-fg-muted">{COINS_PER_USD} coins ≈ $1 · host keeps {HOST_PCT}%</span></span>
        <button type="button" role="tab" aria-selected={tab === 'buy'} onClick={() => { setTab(tab === 'buy' ? 'gifts' : 'buy'); setNote('') }} data-testid={tab === 'buy' ? 'coin-tab-gifts' : 'coin-tab-buy'} className="shrink-0 rounded-pill bg-sky px-4 py-2 text-[13px] font-bold text-ink-950 active:scale-95">{tab === 'buy' ? 'Gifts' : '+ Get coins'}</button>
      </div>
      {note && <p role="status" className="rounded-xl bg-ink-800 px-3 py-2 text-[13px]" data-testid="coin-note">{note}</p>}
      {tab === 'gifts' ? (
        <>
          <div className="flex justify-between gap-1" role="group" aria-label="Gift level">
            {TIERS.map((t) => <button key={t.id} type="button" aria-pressed={tier === t.id} onClick={() => setTier(t.id)} data-testid={`tier-${t.id}`} className={chip(tier === t.id)}>{t.name}</button>)}
          </div>
          <div className="grid min-h-[200px] grid-cols-3 content-start gap-2">
            {GIFTS.filter((g) => TIERS.find((t) => t.id === tier)!.test(g.cost)).map((g) => (
              <button key={g.id} type="button" onClick={() => { setPick(g); setNote('') }} aria-pressed={pick.id === g.id} data-testid={`gift-${g.id}`} aria-label={`${g.name}, ${g.cost} coins`} className={`flex flex-col items-center gap-0.5 rounded-2xl border-2 py-2.5 transition active:scale-95 ${pick.id === g.id ? 'border-sun bg-sun/15' : 'border-transparent bg-ink-800'}`}>
                <GiftArt id={g.id} emoji={g.emoji} size={40} /><span className="text-[12px] font-semibold">{g.name}</span><span className="flex items-center gap-1 text-[11.5px] tabular-nums text-fg-muted"><Coins size={11} weight="fill" className="text-sun" />{g.cost.toLocaleString('en-US')}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-pill bg-ink-800 p-1" role="group" aria-label="How many">{[1, 5, 10].map((q) => <button key={q} type="button" aria-pressed={qty === q} onClick={() => setQty(q)} data-testid={`qty-${q}`} className={`h-9 w-10 rounded-full text-[12.5px] font-bold ${qty === q ? 'bg-ink-600 text-fg' : 'text-fg-muted'}`}>×{q}</button>)}</div>
            <button type="button" onClick={send} data-testid="coin-send" className="flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-pill bg-sun px-3 text-[14px] font-bold text-ink-950 active:scale-[.98]"><span className="truncate">{short > 0 ? 'Get coins' : `Send ${pick.name}`}</span><span className="tabular-nums">· {total.toLocaleString('en-US')}</span></button>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            {PACKS.map((p) => (
              <button key={p.id} type="button" data-testid={`pack-${p.coins}`} onClick={() => { const e = buy(p); setNote(e ?? `Added ${p.coins.toLocaleString('en-US')} demo coins.`); if (!e && short > 0 && coins + p.coins >= total) setTab('gifts') }} className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 bg-ink-800 px-2 py-4 active:scale-95 ${p.best ? 'border-sun' : 'border-transparent'}`}>
                {p.best && <span className="absolute -top-2 rounded-pill bg-sun px-2 py-px text-[10px] font-bold text-ink-950">Best value</span>}
                <span className="flex items-center gap-1.5 text-lg font-bold tabular-nums"><Coins size={18} weight="fill" className="text-sun" />{p.coins.toLocaleString('en-US')}</span>
                <span className="text-[11px] text-fg-muted">{centsPerCoin(p)}¢ per coin</span>
                <span className="mt-1 rounded-pill bg-sky px-4 py-1 text-[13px] font-bold tabular-nums text-ink-950">${p.usd.toFixed(2)}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-fg-muted">Demo only: no card is charged. Daily limit ${DAILY_CAP_USD} (${used.toFixed(2)} used today). 18 and older.</p>
          {history.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold text-fg-muted">Your last coin moves</p>
              <ul className="flex flex-col gap-1" data-testid="coin-history">{history.slice(0, 3).map((h) => <li key={h.id} className="flex justify-between rounded-lg bg-ink-800 px-3 py-1.5 text-[12.5px]"><span>{h.label} <span className="text-fg-muted">· {ago(h.at)}</span></span><span className={`tabular-nums ${h.coins > 0 ? 'text-sky' : ''}`}>{h.coins > 0 ? '+' : ''}{h.coins}</span></li>)}</ul>
            </div>
          )}
        </>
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
/** One-tap gifts: taps in a row count up, and gifts of 100 coins or more ask for a second tap. */
function useQuickSend(coins: number, onGift: OnGift, panel: CoinPanelApi) {
  const logGift = useCoins((s) => s.logGift)
  const [combo, setCombo] = useState({ id: '', n: 0 })
  const [armed, setArmed] = useState('')
  const timer = useRef(0)
  const arm = useRef(0)
  useEffect(() => () => { window.clearTimeout(timer.current); window.clearTimeout(arm.current) }, [])
  const tap = (g: Gift) => {
    if (coins < g.cost) return panel.open('buy', `You need ${g.cost - coins} more coins for ${g.name}.`)
    if (g.cost >= 100 && armed !== g.id) { setArmed(g.id); window.clearTimeout(arm.current); arm.current = window.setTimeout(() => setArmed(''), 2500); return }
    setArmed('')
    const r = onGift(g)
    if (!r || !r.startsWith('Sent')) return
    logGift(g)
    setCombo((c) => ({ id: g.id, n: c.id === g.id ? c.n + 1 : 1 }))
    window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setCombo({ id: '', n: 0 }), 2500)
  }
  return { tap, combo, armed }
}

const Combo = ({ n }: { n: number }) => <span key={n} className="coin-fly pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[16px] font-extrabold text-sun [text-shadow:0_1px_4px_#000]" data-testid="coin-combo">×{n}</span>

/** The gift bar on a full-height live: four gifts from cheap to big, one tap each, and your coins. */
export function GiftDock({ coins, onGift, panel }: { coins: number; onGift: OnGift; panel: CoinPanelApi }) {
  const { tap, combo, armed } = useQuickSend(coins, onGift, panel)
  const last = useCoins((s) => s.last)
  const base = ['heart', 'rose', 'coffee', 'rocket']
  const ids = base.includes(last) ? base : ['heart', 'rose', last, 'rocket']
  return (
    <div className="lv-dock mt-2 flex items-stretch gap-1 rounded-full border border-white/20 bg-white/10 p-1 shadow-[0_8px_30px_rgba(0,0,0,.35)] backdrop-blur-xl" role="group" aria-label="Send a gift" data-testid="gift-dock">
      {ids.map((id) => { const g = giftById(id); const ask = armed === g.id; return (
        <button key={g.id} type="button" onClick={() => tap(g)} data-testid={`quick-${g.id}`} aria-label={ask ? `Confirm: send ${g.name}, ${g.cost} coins` : `Send ${g.name}, ${g.cost} coins`} className={`relative flex h-10 min-w-0 flex-1 items-center justify-center gap-1 rounded-full transition active:scale-90 ${ask ? 'bg-sun text-ink-950' : 'text-white active:bg-white/20'} ${coins < g.cost ? 'opacity-55' : ''}`}>
          <GiftArt id={g.id} emoji={g.emoji} size={22} />
          <span className="text-[11px] font-bold tabular-nums">{ask ? 'Send?' : g.cost}</span>
          {combo.id === g.id && <Combo n={combo.n} />}
        </button>
      ) })}
      <button type="button" onClick={() => panel.open('gifts')} data-testid="coin-open" aria-label={`Gifts and coins, ${coins} coins`} className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-gradient-to-br from-[#ffd36b] to-sun px-3 text-ink-950 active:scale-95">
        <Coins size={14} weight="fill" /><span className="text-[12px] font-extrabold tabular-nums">{short(coins)}</span><span className="text-[13px] font-extrabold">+</span>
      </button>
    </div>
  )
}

const short = (n: number) => (n >= 10000 ? `${Math.floor(n / 1000)}k` : n.toLocaleString('en-US'))

/**
 * Coins on the video: a gold button that sends your last gift in one tap, and your balance, which opens all gifts and packs.
 * compact: one capsule in the corner of a small video. Otherwise a column on the right edge.
 */
export function LiveRail({ coins, onGift, panel, compact }: { coins: number; onGift: OnGift; panel: CoinPanelApi; compact?: boolean }) {
  const lastId = useCoins((s) => s.last)
  const last = giftById(lastId === 'heart' && compact ? 'rose' : lastId)
  const { tap, combo, armed } = useQuickSend(coins, onGift, panel)
  const gift = (
    <button type="button" onClick={() => tap(last)} className={`relative grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ffd36b] to-sun text-ink-950 shadow-[0_6px_18px_rgba(0,0,0,.4)] ring-2 ring-white/70 transition active:scale-90 ${compact ? 'h-11 w-11' : 'h-14 w-14'}`} aria-label={`Send ${last.name}, ${last.cost} coins`} title={`Send ${last.name} (${last.cost} coins)`} data-testid="coin-quick">
      <GiftArt id={last.id} emoji={last.emoji} size={compact ? 28 : 36} />
      {combo.id === last.id && <Combo n={combo.n} />}
      {armed === last.id && <span className="absolute inset-0 grid place-items-center rounded-full bg-ink-950/80 text-[11px] font-bold text-white">Send?</span>}
      {!compact && <span className="absolute -bottom-1.5 rounded-pill bg-ink-950 px-1.5 py-px text-[10px] font-bold tabular-nums text-fg">{last.cost}</span>}
    </button>
  )
  const heart = (
    <button type="button" onClick={() => tap(giftById('heart'))} className={`relative ${rbBase} h-9 w-9`} aria-label="Send Heart, 1 coin" title="Send a heart (1 coin)" data-testid="quick-heart">
      <GiftArt id="heart" emoji={giftById('heart').emoji} size={20} />
      {combo.id === 'heart' && <Combo n={combo.n} />}
    </button>
  )
  const wallet = (
    <button type="button" onClick={() => panel.open('gifts')} className={`${rbBase} flex items-center gap-1 px-2.5 font-bold ${compact ? 'h-9 text-[12px]' : 'h-9 min-w-[56px] justify-center text-[11.5px]'}`} aria-label={`Gifts and coins, ${coins} coins`} title="All gifts and coin packs" data-testid="coin-open">
      <Coins size={15} weight="fill" className="text-sun" /><span className="tabular-nums">{short(coins)}</span>{compact && <span className="text-sky">+</span>}
    </button>
  )
  if (compact) return <div className="absolute bottom-2 right-2 z-[12] flex items-center gap-1.5" data-testid="live-rail">{wallet}{heart}{gift}</div>
  return (
    <div className="absolute right-3 top-1/2 z-[12] flex -translate-y-1/2 flex-col items-center gap-3" data-testid="live-rail">
      {gift}
      {wallet}
    </div>
  )
}

const glass = 'border border-white/20 bg-black/35 shadow-[0_12px_40px_rgba(0,0,0,.45)] backdrop-blur-xl'

/**
 * Web: gifts and coins live on the video, in a glass card next to their button. The live keeps playing, nothing dims.
 */
/** `bar`: a button in the control bar under a phone video; its card opens below, never over the picture. */
export function GlassCoins({ coins, onGift, bar = false, up = false }: { coins: number; onGift: OnGift; bar?: boolean; /** with `bar`: the card opens above */ up?: boolean }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('gifts')
  const [note, setNote] = useState('')
  const { buy, last } = useCoins()
  const show = (t: Tab = 'gifts', n = '') => { setTab(t); setNote(n); setOpen(true) }
  const { tap, combo, armed } = useQuickSend(coins, onGift, { open: show, send: onGift, node: null })
  const lastGift = giftById(last)
  return (
    <>
      {bar ? (
        <button type="button" onClick={() => (open ? setOpen(false) : show())} aria-expanded={open} data-testid="coin-open" aria-label={`Gifts and coins, ${coins} coins`} className={`flex h-9 shrink-0 items-center gap-1 rounded-full px-2.5 transition active:scale-90 ${open ? 'bg-sun text-ink-950' : `text-fg ${glass}`}`}>
          <Coins size={16} weight="fill" className={open ? '' : 'text-sun'} /><span className="text-[12px] font-extrabold tabular-nums">{short(coins)}</span>
        </button>
      ) : <div className={`absolute right-3 top-1/2 z-[13] flex -translate-y-1/2 flex-col items-center gap-2 rounded-full p-1.5 ${glass}`} data-testid="live-rail">
        <button type="button" onClick={() => tap(lastGift)} data-testid="coin-quick" aria-label={`Send ${lastGift.name}, ${lastGift.cost} coins`} title={`Send ${lastGift.name} (${lastGift.cost} coins)`} className="relative grid h-11 w-11 place-items-center rounded-full bg-white/15 transition hover:bg-white/25 active:scale-90">
          <GiftArt id={lastGift.id} emoji={lastGift.emoji} size={28} />
          {combo.id === lastGift.id && <Combo n={combo.n} />}
          {armed === lastGift.id && !open && <span className="absolute inset-0 grid place-items-center rounded-full bg-black/85 text-[11px] font-bold text-white">Send?</span>}
        </button>
        <button type="button" onClick={() => (open ? setOpen(false) : show())} aria-expanded={open} data-testid="coin-open" aria-label={`Gifts and coins, ${coins} coins`} title="Gifts and coins" className="grid w-11 place-items-center gap-0.5 rounded-full py-1.5 text-white transition hover:bg-white/15">
          <Coins size={18} weight="fill" className="text-sun" /><span className="text-[11px] font-bold tabular-nums">{short(coins)}</span>
        </button>
      </div>}
      {open && (
        <div role="dialog" aria-label="Gifts and coins" data-testid="coin-panel" className={`pop-in cine-dark absolute z-[30] flex flex-col gap-2 overflow-y-auto overscroll-contain rounded-2xl p-3 text-white ${glass} ${bar ? `inset-x-0 !bg-[#101014]/95 ${up ? 'bottom-full mb-2 max-h-[230px]' : 'top-full mt-2 max-h-[320px]'}` : 'right-[72px] top-1/2 max-h-[calc(100%-24px)] w-[272px] max-w-[calc(100%-84px)] -translate-y-1/2'}`}>
          <div className="flex items-center gap-2">
            <Coins size={16} weight="fill" className="text-sun" /><b className="text-[15px] tabular-nums" data-testid="coin-balance">{coins.toLocaleString('en-US')}</b>
            <button type="button" onClick={() => { setTab(tab === 'buy' ? 'gifts' : 'buy'); setNote('') }} data-testid={tab === 'buy' ? 'coin-tab-gifts' : 'coin-tab-buy'} className="ml-auto rounded-pill bg-white/15 px-2.5 py-1 text-[12px] font-bold hover:bg-white/25">{tab === 'buy' ? 'Gifts' : '+ Get coins'}</button>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/15"><X size={15} /></button>
          </div>
          {note && <p role="status" className="rounded-lg bg-white/10 px-2 py-1 text-[12px]" data-testid="coin-note">{note}</p>}
          {tab === 'gifts' ? (
            <div className={`grid gap-1.5 ${bar ? 'grid-cols-5' : 'grid-cols-4'}`}>
              {GIFTS.map((g) => (
                <button key={g.id} type="button" onClick={() => tap(g)} data-testid={`gift-${g.id}`} title={`${g.name}, ${g.cost} coins`} aria-label={armed === g.id ? `Confirm: send ${g.name}, ${g.cost} coins` : `Send ${g.name}, ${g.cost} coins`} className={`relative flex min-w-0 flex-col items-center gap-0.5 rounded-xl py-1.5 transition active:scale-90 ${armed === g.id ? 'bg-sun text-ink-950' : 'bg-white/10 hover:bg-white/20'} ${coins < g.cost ? 'opacity-55' : ''}`}>
                  <GiftArt id={g.id} emoji={g.emoji} size={28} /><span className="text-[11px] font-bold tabular-nums">{armed === g.id ? 'Send?' : g.cost.toLocaleString('en-US')}</span>
                  {combo.id === g.id && <Combo n={combo.n} />}
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                {PACKS.map((p) => (
                  <button key={p.id} type="button" data-testid={`pack-${p.coins}`} onClick={() => { const e = buy(p); setNote(e ?? `Added ${p.coins.toLocaleString('en-US')} demo coins.`) }} className="rounded-xl bg-white/10 py-2 hover:bg-white/20 active:scale-95">
                    <span className="block text-[14px] font-bold tabular-nums">{p.coins.toLocaleString('en-US')}</span><span className="block text-[11.5px] tabular-nums text-white/75">${p.usd.toFixed(2)}</span>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-white/70">Demo only, no card is charged. Daily limit ${DAILY_CAP_USD}. 18 and older.</p>
            </>
          )}
        </div>
      )}
    </>
  )
}

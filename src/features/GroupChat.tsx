// Private chat for the people of one group: messages, gifts, reactions and the leader's cards (live, ready check, call back).
// The live chat stays open to everyone else.
import { useEffect, useRef, useState } from 'react'
import { useGroup, type Group, type GroupMessage } from '../groupStore'
import { useDemo } from '../store'
import { GIFTS } from '../data/live'
import { GiftArt } from '../live/theme'
import { Gift, Smiley } from '@phosphor-icons/react'
import { field, primary } from './kit'
import { liveHref } from './groupLive'

const REACT = ['👍', '❤️', '😂', '😮']
const clock = (t: number) => { try { return new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) } catch { return '' } }

export default function GroupChat({ group, me, onOpenLive, compact = false }: { group: Group; me: string; onOpenLive?: (id: string) => void; compact?: boolean }) {
  const { sendGroupMessage: send, sendGift, react, markReady, followLive } = useGroup()
  const coins = useDemo((s) => s.coins)
  const spend = useDemo((s) => s.spend)
  const [text, setText] = useState('')
  const [tray, setTray] = useState(false)
  const [note, setNote] = useState('')
  const [pick, setPick] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const chat = group.chat ?? []
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [chat.length])
  const open = (id: string) => { followLive(me); if (onOpenLive) onOpenLive(id); else location.hash = `#${liveHref(id)}` }
  const here = (group.following ?? []).includes(me)
  const gift = (g: typeof GIFTS[number]) => {
    if (!spend(g.cost)) return setNote('Not enough demo coins.')
    sendGift(me, g); setNote(`Sent ${g.name} to the group.`); setTray(false)
  }
  const row = (m: GroupMessage) => {
    if (m.kind === 'live') return (
      <div key={m.id} className="flex items-center gap-2 rounded-xl border border-sun/60 bg-sun/10 px-3 py-2 text-sm" data-testid="group-live-card">
        <span className="min-w-0 flex-1"><span className="block text-[11px] font-semibold text-sun-soft">Live of the group</span><span className="block truncate font-semibold">{group.liveTitle || m.text}</span></span>
        {group.liveId && !here && <button type="button" className="shrink-0 rounded-full bg-sky px-3 py-1 text-xs font-bold text-ink-950" onClick={() => open(group.liveId!)} data-testid="group-chat-join">Join</button>}
      </div>
    )
    if (m.kind === 'ready') return (
      <div key={m.id} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm" data-testid="group-ready-card">
        <span className="min-w-0 flex-1">{m.text} <span className="text-xs text-fg-muted">{(group.ready ?? []).length}/{group.members.length} ready</span></span>
        {!(group.ready ?? []).includes(me) && <button type="button" className="shrink-0 rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink-950" onClick={() => markReady(me)} data-testid="group-ready-yes">I'm ready</button>}
      </div>
    )
    if (m.kind === 'nudge') return (
      <div key={m.id} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm" data-testid="group-nudge-card">
        <span className="min-w-0 flex-1">{m.text}</span>
        {group.liveId && !here && <button type="button" className="shrink-0 rounded-full bg-sky px-3 py-1 text-xs font-bold text-ink-950" onClick={() => open(group.liveId!)}>Back to the live</button>}
      </div>
    )
    if (m.sys) return <p key={m.id} className="text-center text-xs text-fg-muted">{m.text}</p>
    const mine = m.user === me
    return (
      <div key={m.id} className={`group/m flex max-w-[92%] flex-col gap-0.5 ${mine ? 'self-end items-end' : 'self-start'}`}>
        {m.gift ? (
          <div className="flex items-center gap-2 rounded-xl border border-sun/50 bg-ink-900 px-3 py-1.5 text-sm" data-testid="group-gift"><GiftArt id={m.gift.id} size={30} /><span><b>{m.user}</b> sent <b>{m.gift.name}</b></span></div>
        ) : (
          <p className={`rounded-xl px-3 py-1.5 text-sm ${mine ? 'bg-sky/20' : 'bg-ink-700'}`}>{!mine && <b className="mr-1.5">{m.user}</b>}{m.text}<span className="ml-2 text-[10px] text-fg-muted">{clock(m.at)}</span></p>
        )}
        <div className="flex flex-wrap items-center gap-1">
          {Object.entries(m.react ?? {}).map(([e, who]) => <button key={e} type="button" onClick={() => react(m.id, e, me)} aria-pressed={who.includes(me)} className={`rounded-full border px-1.5 text-xs ${who.includes(me) ? 'border-sky bg-sky/15' : 'border-line'}`}>{e} {who.length}</button>)}
          <button type="button" aria-label="React" onClick={() => setPick(pick === m.id ? null : m.id)} className="rounded-full p-0.5 text-fg-muted opacity-60 hover:opacity-100 focus-visible:opacity-100"><Smiley size={14} /></button>
          {pick === m.id && REACT.map((e) => <button key={e} type="button" onClick={() => { react(m.id, e, me); setPick(null) }} className="rounded-full px-1 text-sm hover:bg-ink-700">{e}</button>)}
        </div>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line p-3" data-testid="group-chat">
      {!compact && <p className="text-xs text-fg-muted">Group chat. Only the {group.members.length} people in this group see it. The live chat stays open to everyone.</p>}
      <div ref={ref} className="flex max-h-56 flex-col gap-1.5 overflow-y-auto" data-testid="group-msgs">{chat.map(row)}</div>
      {tray && (
        <div className="rounded-xl border border-line bg-ink-900 p-2" data-testid="group-gift-tray">
          <div className="mb-1.5 flex items-center justify-between text-xs text-fg-muted"><span>Send a gift to the group</span><span className="tabular-nums">{coins} demo coins</span></div>
          <div className="grid grid-cols-5 gap-1.5">
            {GIFTS.map((g) => <button key={g.id} type="button" disabled={coins < g.cost} onClick={() => gift(g)} className="flex flex-col items-center gap-0.5 rounded-lg border border-line py-1.5 disabled:opacity-40"><GiftArt id={g.id} size={28} /><span className="text-[10px]">{g.name}</span><span className="text-[10px] tabular-nums text-fg-muted">{g.cost}</span></button>)}
          </div>
        </div>
      )}
      {note && <p role="status" className="text-xs text-fg-muted">{note}</p>}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { send(me, text); setText('') } }}>
        <button type="button" aria-label="Send a gift" aria-pressed={tray} data-testid="group-gift-btn" onClick={() => { setTray((v) => !v); setNote('') }} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border ${tray ? 'border-sky text-sky' : 'border-line'}`}><Gift size={18} /></button>
        <input aria-label="Group message" data-testid="group-input" className={`${field} !py-1.5`} value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="Message the group" />
        <button type="submit" className={primary} data-testid="group-send">Send</button>
      </form>
    </div>
  )
}

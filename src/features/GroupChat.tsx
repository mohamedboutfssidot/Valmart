// Private chat for the people of one group: messages, replies, gifts, reactions and the leader's cards (live, ready check, call back).
// The live chat stays open to everyone else.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useGroup, type Group, type GroupMessage } from '../groupStore'
import { useDemo } from '../store'
import { GIFTS } from '../data/live'
import { GiftArt } from '../live/theme'
import { ArrowBendUpLeft, ArrowDown, ArrowsIn, ArrowsOut, Gift, PaperPlaneRight, Smiley, X } from '@phosphor-icons/react'
import { Avatar } from '../components/ui'
import { liveHref } from './groupLive'

const REACT = ['👍', '❤️', '😂', '😮', '🙏']
const QUICK = ['On my way', 'Ready!', 'Wait for me', 'Great pick 👏']
const clock = (t: number) => { try { return new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) } catch { return '' } }
const dayOf = (t: number) => { try { const d = new Date(t); const n = new Date(); return d.toDateString() === n.toDateString() ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) } catch { return '' } }

export default function GroupChat({ group, me, onOpenLive, compact = false }: { group: Group; me: string; onOpenLive?: (id: string) => void; compact?: boolean }) {
  const { sendGroupMessage: send, sendGift, react, markReady, followLive } = useGroup()
  const coins = useDemo((s) => s.coins)
  const spend = useDemo((s) => s.spend)
  const [text, setText] = useState('')
  const [tray, setTray] = useState(false)
  const [note, setNote] = useState('')
  const [pick, setPick] = useState<string | null>(null)
  const [reply, setReply] = useState<GroupMessage | null>(null)
  const [tall, setTall] = useState(false)
  const [atEnd, setAtEnd] = useState(true)
  const [unseen, setUnseen] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const last = useRef(0)
  const chat = group.chat ?? []
  const toEnd = () => { const el = ref.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); setUnseen(0) }
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const added = chat.length - last.current
    last.current = chat.length
    const mineLast = chat[chat.length - 1]?.user === me
    if (atEnd || mineLast || added <= 0) { el.scrollTop = el.scrollHeight; setUnseen(0) } else setUnseen((n) => n + added)
  }, [chat.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const open = (id: string) => { followLive(me); if (onOpenLive) onOpenLive(id); else location.hash = `#${liveHref(id)}` }
  const here = (group.following ?? []).includes(me)
  const gift = (g: typeof GIFTS[number]) => {
    if (!spend(g.cost)) return setNote('Not enough demo coins.')
    sendGift(me, g); setNote(`Sent ${g.name} to the group.`); setTray(false)
  }
  const post = (t: string) => { if (!t.trim()) return; send(me, t, reply ? { user: reply.user ?? '', text: reply.gift ? `sent ${reply.gift.name}` : reply.text } : undefined); setText(''); setReply(null) }
  const watching = (group.following ?? []).length

  const card = (tone: string, children: ReactNode, id: string, testid: string) => (
    <div key={id} data-testid={testid} className={`mx-auto flex w-full max-w-[26rem] items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-sm ${tone}`}>{children}</div>
  )
  const pill = 'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold'

  const row = (m: GroupMessage, i: number) => {
    const prev = chat[i - 1]
    const newDay = !prev || dayOf(prev.at) !== dayOf(m.at)
    const day = newDay ? <div key={`d${m.id}`} className="my-1 flex items-center gap-3 text-[11px] text-fg-muted"><span className="h-px flex-1 bg-line" />{dayOf(m.at)}<span className="h-px flex-1 bg-line" /></div> : null
    let body: ReactNode
    if (m.kind === 'live') body = card('border-sun/60 bg-gradient-to-r from-sun/15 to-transparent', (
      <>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red-600 text-[10px] font-bold text-white">LIVE</span>
        <span className="min-w-0 flex-1"><span className="block text-[11px] font-semibold text-sun-soft">Live of the group</span><span className="block truncate font-semibold">{group.liveTitle || m.text}</span></span>
        {group.liveId && !here && <button type="button" className={`${pill} bg-sky text-ink-950`} onClick={() => open(group.liveId!)} data-testid="group-chat-join">Join</button>}
      </>), m.id, 'group-live-card')
    else if (m.kind === 'ready') body = card('border-line bg-ink-900', (
      <>
        <span className="min-w-0 flex-1">{m.text} <span className="text-xs text-fg-muted tabular-nums">{(group.ready ?? []).length}/{group.members.length} ready</span></span>
        {!(group.ready ?? []).includes(me) && <button type="button" className={`${pill} bg-sun text-ink-950`} onClick={() => markReady(me)} data-testid="group-ready-yes">I'm ready</button>}
      </>), m.id, 'group-ready-card')
    else if (m.kind === 'nudge') body = card('border-line bg-ink-900', (
      <>
        <span className="min-w-0 flex-1">{m.text}</span>
        {group.liveId && !here && <button type="button" className={`${pill} bg-sky text-ink-950`} onClick={() => open(group.liveId!)}>Back to the live</button>}
      </>), m.id, 'group-nudge-card')
    else if (m.sys) body = <p key={m.id} className="my-0.5 text-center text-xs text-fg-muted">{m.text}</p>
    else {
      const mine = m.user === me
      const first = !prev || prev.user !== m.user || prev.sys || !!prev.kind || newDay
      body = (
        <div key={m.id} className={`group/m flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''} ${first ? 'mt-1.5' : ''}`}>
          <span className={`${first ? '' : 'invisible'} shrink-0 self-start`}>{!mine && <Avatar name={m.user ?? '?'} size={28} />}</span>
          <div className={`flex min-w-0 max-w-[82%] flex-col gap-1 ${mine ? 'items-end' : 'items-start'}`}>
            {first && !mine && <span className="px-1 text-[11px] font-semibold text-fg-muted">{m.user}{m.user === group.chief && <span className="ml-1.5 rounded-full bg-sun/20 px-1.5 text-[10px] text-sun-soft">leader</span>}</span>}
            {m.gift ? (
              <div className="flex items-center gap-3 rounded-2xl border border-sun/50 bg-gradient-to-br from-sun/20 to-ink-900 px-3.5 py-2" data-testid="group-gift">
                <GiftArt id={m.gift.id} emoji={m.gift.emoji} size={44} />
                <span className="text-sm"><b className="block">{mine ? 'You' : m.user} sent a gift</b><span className="text-fg-muted">{m.gift.name} · {m.gift.cost} coins</span></span>
              </div>
            ) : (
              <div className={`rounded-2xl px-3.5 py-2 text-[15px] leading-snug ${mine ? 'rounded-br-md bg-sky text-ink-950' : 'rounded-bl-md bg-ink-700'}`}>
                {m.reply && <p className={`mb-1.5 truncate rounded-lg border-l-2 px-2 py-0.5 text-xs ${mine ? 'border-ink-950/50 bg-ink-950/10' : 'border-sky bg-ink-900/60 text-fg-muted'}`}><b>{m.reply.user}</b> {m.reply.text}</p>}
                <span className="break-words">{m.text}</span>
                <span className={`ml-2 align-bottom text-[10px] ${mine ? 'text-ink-950/60' : 'text-fg-muted'}`}>{clock(m.at)}</span>
              </div>
            )}
            <div className={`flex flex-wrap items-center gap-1 ${mine ? 'justify-end' : ''}`}>
              {Object.entries(m.react ?? {}).map(([e, who]) => <button key={e} type="button" onClick={() => react(m.id, e, me)} aria-pressed={who.includes(me)} title={who.join(', ')} className={`rounded-full border px-2 py-0.5 text-xs ${who.includes(me) ? 'border-sky bg-sky/15' : 'border-line bg-ink-900'}`}>{e} {who.length}</button>)}
              <span className="flex items-center opacity-0 transition-opacity group-hover/m:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100">
                <button type="button" aria-label="Reply" title="Reply" onClick={() => setReply(m)} className="rounded-full p-1 text-fg-muted hover:text-fg"><ArrowBendUpLeft size={14} /></button>
                <button type="button" aria-label="React" title="React" onClick={() => setPick(pick === m.id ? null : m.id)} className="rounded-full p-1 text-fg-muted hover:text-fg"><Smiley size={14} /></button>
              </span>
              {pick === m.id && <span className="flex rounded-full border border-line bg-ink-900 px-1">{REACT.map((e) => <button key={e} type="button" onClick={() => { react(m.id, e, me); setPick(null) }} className="rounded-full px-1 py-0.5 text-base hover:bg-ink-700">{e}</button>)}</span>}
            </div>
          </div>
        </div>
      )
    }
    return <div key={m.id} className="flex flex-col gap-1">{day}{body}</div>
  }

  return (
    <div className={`relative flex flex-col overflow-hidden rounded-card border border-line bg-ink-800 ${compact ? 'h-full min-h-[18rem]' : ''}`} data-testid="group-chat">
      <header className={`items-center gap-3 border-b border-line px-3.5 py-2.5 ${compact ? 'hidden' : 'flex'}`}>
        <span className="flex -space-x-2" aria-hidden="true">{group.members.slice(0, 4).map((m) => <span key={m} className="rounded-full ring-2 ring-ink-800"><Avatar name={m} size={26} /></span>)}</span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-display text-sm font-bold">Group chat</p>
          <p className="truncate text-xs text-fg-muted">{group.members.length} people{group.liveId ? ` · ${watching} watching` : ''}. The live chat stays open to everyone.</p>
        </div>
        {!compact && <button type="button" aria-label={tall ? 'Make the chat smaller' : 'Make the chat bigger'} title={tall ? 'Smaller' : 'Bigger'} onClick={() => setTall((v) => !v)} className="grid h-8 w-8 place-items-center rounded-full text-fg-muted hover:bg-ink-700 hover:text-fg">{tall ? <ArrowsIn size={16} /> : <ArrowsOut size={16} />}</button>}
      </header>
      <div className="relative min-h-0 flex-1">
        <div ref={ref} onScroll={(e) => { const el = e.currentTarget; const end = el.scrollHeight - el.scrollTop - el.clientHeight < 40; setAtEnd(end); if (end) setUnseen(0) }} className={`flex flex-col gap-1 overflow-y-auto px-3.5 py-3 ${compact ? 'h-full' : tall ? 'h-[28rem] max-h-[70vh]' : 'h-72'}`} data-testid="group-msgs">{chat.map(row)}</div>
        {!atEnd && <button type="button" onClick={toEnd} className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-sky px-3 py-1.5 text-xs font-bold text-ink-950 shadow-lg" data-testid="group-new">{unseen > 0 ? `${unseen} new` : 'Latest'}<ArrowDown size={12} weight="bold" /></button>}
      </div>
      {tray && (
        <div className="border-t border-line bg-ink-900 p-2.5" data-testid="group-gift-tray">
          <div className="mb-2 flex items-center justify-between text-xs text-fg-muted"><span className="font-semibold text-fg">Send a gift to the group</span><span className="tabular-nums">{coins} demo coins</span></div>
          <div className="grid grid-cols-5 gap-1.5">
            {GIFTS.map((g) => <button key={g.id} type="button" disabled={coins < g.cost} onClick={() => gift(g)} className="flex flex-col items-center gap-0.5 rounded-xl border border-line py-2 hover:border-sun disabled:opacity-40"><GiftArt id={g.id} emoji={g.emoji} size={30} /><span className="text-[10px]">{g.name}</span><span className="text-[10px] tabular-nums text-fg-muted">{g.cost}</span></button>)}
          </div>
        </div>
      )}
      {note && <p role="status" className="border-t border-line px-3.5 py-1.5 text-xs text-fg-muted">{note}</p>}
      <div className="flex flex-col gap-2 border-t border-line p-2.5">
        {reply && (
          <div className="flex items-center gap-2 rounded-xl bg-ink-900 px-3 py-1.5 text-xs">
            <ArrowBendUpLeft size={14} className="shrink-0 text-sky" />
            <span className="min-w-0 flex-1 truncate text-fg-muted">Replying to <b className="text-fg">{reply.user}</b> {reply.gift ? `(${reply.gift.name})` : reply.text}</span>
            <button type="button" aria-label="Cancel reply" onClick={() => setReply(null)} className="text-fg-muted hover:text-fg"><X size={14} /></button>
          </div>
        )}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto" data-testid="group-quick">
          {QUICK.map((q) => <button key={q} type="button" onClick={() => post(q)} className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-semibold hover:border-sky">{q}</button>)}
        </div>
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); post(text) }}>
          <button type="button" aria-label="Send a gift" aria-pressed={tray} data-testid="group-gift-btn" onClick={() => { setTray((v) => !v); setNote('') }} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border ${tray ? 'border-sun bg-sun/15 text-sun' : 'border-line text-fg-muted hover:text-fg'}`}><Gift size={18} /></button>
          <input aria-label="Group message" data-testid="group-input" className="min-w-0 flex-1 rounded-full border border-line bg-ink-900 px-4 py-2.5 text-[15px] placeholder:text-fg-muted focus:border-sky focus:outline-none" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="Message the group" />
          <button type="submit" aria-label="Send" disabled={!text.trim()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sun text-ink-950 hover:bg-sun-soft disabled:opacity-40" data-testid="group-send"><PaperPlaneRight size={18} weight="fill" /></button>
        </form>
      </div>
    </div>
  )
}

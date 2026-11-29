import { useEffect, useRef, useState } from 'react'
import { ChatCircleDots, X } from '@phosphor-icons/react'
import { STREAMS, streamById } from '../data/mock'
import { useDemo } from '../store'
import { useGroup } from '../groupStore'
import GroupChat from '../features/GroupChat'
import { Avatar } from '../components/ui'

/** Event sent when the group leader taps "No, browse again": Explore then lets them pick another live. */
export const PICK_EVENT = 'vm-pick'

const panel = 'absolute inset-x-3 bottom-[18px] z-[85] rounded-[18px] border border-white/15 bg-[rgba(11,14,15,.94)] p-3 backdrop-blur-xl'

/** Phone group controls on top of any screen: "Group chat" button, group chat sheet, choose/follow bars. */
export function GroupFab({ go, cur, browse }: { go: (id: string) => void; cur: string | null; browse: () => void }) {
  const group = useGroup((s) => s.group)
  const setGroupLive = useGroup((s) => s.setGroupLive)
  const user = useDemo((s) => s.user)
  const [open, setOpen] = useState(false)
  const [ok, setOk] = useState(false)
  const [hint, setHint] = useState(false)
  const [readAt, setReadAt] = useState(() => Date.now())
  const [toast, setToast] = useState<{ id: string; user: string; text: string } | null>(null)
  const started = useRef(Date.now())
  const me0 = user?.name ?? 'You'
  const chat = group?.chat ?? []
  const lastMsg = chat[chat.length - 1]
  // a new message from someone else: a banner at the top and a number on the button
  useEffect(() => {
    if (!lastMsg || lastMsg.sys || lastMsg.kind || lastMsg.user === me0 || lastMsg.at <= started.current) return
    if (open) return
    setToast({ id: lastMsg.id, user: lastMsg.user ?? 'Someone', text: lastMsg.gift ? `sent ${lastMsg.gift.name}` : lastMsg.text })
    const t = window.setTimeout(() => setToast(null), 4500)
    return () => window.clearTimeout(t)
  }, [lastMsg?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setReadAt(Date.now()); setToast(null) } }, [open, chat.length])
  const unread = chat.filter((m) => !m.sys && !m.kind && m.user !== me0 && m.at > readAt).length
  useEffect(() => { const h = () => setHint(true); window.addEventListener(PICK_EVENT, h); return () => window.removeEventListener(PICK_EVENT, h) }, [])
  useEffect(() => { if (cur || open) setHint(false) }, [cur, open])
  useEffect(() => { if (!ok) return; const t = window.setTimeout(() => setOk(false), 2200); return () => window.clearTimeout(t) }, [ok])
  if (!group) return null
  const me = user?.name ?? 'You'
  const chief = group.chief === me
  const cs = cur ? streamById(cur) ?? STREAMS.find((x) => x.id === cur) : undefined
  const choose = chief && !!cs && group.liveId !== cs.id
  const follow = false // the invite and the floating player are in GroupDock
  return (
    <>
      <button type="button" data-testid="group-fab" aria-label={unread ? `Group chat, ${unread} new` : 'Group chat'} title="Group chat" onClick={() => setOpen((v) => !v)} className="absolute right-3 top-[60px] z-[80] grid h-11 w-11 place-items-center rounded-full bg-black/55 text-white shadow-lg backdrop-blur active:scale-95">
        <ChatCircleDots size={24} weight="fill" />
        {unread > 0 && <span data-testid="group-badge" className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-sun px-1 text-[11px] font-bold text-ink-950 ring-2 ring-black/60">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {toast && !open && (
        <button type="button" data-testid="group-toast" onClick={() => setOpen(true)} className="fade-in absolute inset-x-3 top-[108px] z-[86] flex items-center gap-3 rounded-2xl border border-white/15 bg-[rgba(11,14,15,.94)] p-3 text-left backdrop-blur-xl">
          <Avatar name={toast.user} size={34} />
          <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-sun-soft">{toast.user} · Group chat</span><span className="block truncate text-sm">{toast.text}</span></span>
          <span className="shrink-0 rounded-full bg-sky px-3 py-1.5 text-xs font-bold text-ink-950">Reply</span>
        </button>
      )}
      {choose && !open && cs && (
        <div data-testid="group-choose" className={`${panel} flex flex-col gap-2.5`}>
          <div><p className="text-[11px] font-bold uppercase tracking-wider text-fg-muted">You lead the group</p><p className="text-[15px] font-semibold leading-snug">Choose this live for the group?</p><p className="truncate text-xs text-fg-muted">{cs.title}</p></div>
          <div className="flex gap-2">
            <button type="button" data-testid="group-choose-yes" onClick={() => { setGroupLive(cs.id, cs.title); setOk(true) }} className="h-11 flex-[1.3] rounded-full bg-sun text-sm font-bold text-ink-950 active:scale-95">Yes, choose it</button>
            <button type="button" data-testid="group-choose-no" onClick={() => { window.dispatchEvent(new CustomEvent(PICK_EVENT)); browse() }} className="h-11 flex-1 rounded-full border border-line text-sm font-semibold active:scale-95">No, browse again</button>
          </div>
        </div>
      )}
      {hint && !cur && chief && (
        <div data-testid="pick-hint" className="absolute inset-x-3 bottom-[132px] z-[85] flex items-center gap-3 rounded-2xl bg-sky px-3.5 py-2.5 text-ink-950">
          <p className="min-w-0 flex-1 text-sm font-bold leading-snug">Choosing a live for your group. Open one to watch it.</p>
          <button type="button" aria-label="Cancel" onClick={() => setHint(false)} className="h-8 w-8 shrink-0 rounded-full bg-black/15 text-lg font-bold">×</button>
        </div>
      )}
      {ok && <div role="status" className={`${panel} text-center text-sm font-bold`}>Live chosen for the group</div>}
      {follow && !open && (
        <div data-testid="group-follow" className={`${panel} flex items-center gap-3`}>
          <div className="min-w-0 flex-1"><p className="text-[11px] font-bold uppercase tracking-wider text-fg-muted">{group.chief} chose a live</p><p className="truncate text-sm font-semibold">{group.liveTitle}</p></div>
          <button type="button" onClick={() => go(group.liveId!)} className="h-10 shrink-0 rounded-full bg-sky px-4 text-sm font-bold text-ink-950 active:scale-95">Join</button>
        </div>
      )}
      {open && (
        <div className="absolute inset-0 z-[90] flex flex-col justify-end bg-black/50" onClick={() => setOpen(false)}>
          <div data-testid="group-sheet" onClick={(e) => e.stopPropagation()} className="sheet-up flex h-[74%] flex-col gap-2 rounded-t-[28px] border-t border-line bg-ink-900 px-3 pb-3 pt-2">
            <span className="mx-auto h-1 w-10 rounded-full bg-line" aria-hidden="true" />
            <div className="flex items-center justify-between px-1">
              <p className="font-display text-base font-bold">Group chat <span className="text-sm font-medium text-fg-muted">· code {group.code}</span></p>
              <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-ink-800"><X size={16} /></button>
            </div>
            <div className="min-h-0 flex-1"><GroupChat group={group} me={me} compact onOpenLive={(id) => { setOpen(false); go(id) }} /></div>
          </div>
        </div>
      )}
    </>
  )
}

/** Bottom bar while the leader picks a live in Explore. */
export function PickBar({ sel, yes, no, cancel }: { sel: { title: string } | null; yes: () => void; no: () => void; cancel: () => void }) {
  return (
    <div className="vm-pickbar" data-testid="pick-bar" style={{ position: 'absolute', bottom: 76, left: 12, right: 12, transform: 'none' }} role="status">
      {sel ? <><span>Choose “{sel.title}” for your group?</span><button type="button" data-testid="pick-yes" onClick={yes}>Yes, choose it</button><button type="button" className="alt" data-testid="pick-no" onClick={no}>No</button></>
        : <><span>Group live: tap the live you want.</span><button type="button" className="alt" onClick={cancel}>Cancel</button></>}
    </div>
  )
}

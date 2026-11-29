// Group presence on top of every screen: invite when the leader picks a live, a small floating player while you browse
// the platform, "moving with the group" when the leader switches, and a way out (leave the live, stay in the group).
import { useEffect, useRef, useState } from 'react'
import { ArrowsOutSimple, CaretDown, CaretUp, ChatCircleDots, SignOut } from '@phosphor-icons/react'
import { STREAMS, streamById } from '../data/mock'
import { useDemo } from '../store'
import { useGroup, type Group } from '../groupStore'
import { VideoSlot } from '../components/VideoSlot'
import { useThumb } from '../rooms/thumb'
import GroupChat from './GroupChat'
import { isRoomLive } from './groupLive'

/** Sample members follow the leader after a steady delay (one in four stays away); a sample leader picks a live a little after you join. */
function useSampleMembers(group: Group | null, me: string) {
  const { followLive, setGroupLive } = useGroup()
  const seq = group?.liveSeq ?? 0
  useEffect(() => {
    if (!group?.liveId) return
    const timers = group.members.filter((m) => m !== me && m !== group.chief).map((m, i) => (i % 4 === 3 ? 0 : window.setTimeout(() => followLive(m), 2500 + i * 2200)))
    return () => timers.forEach((t) => t && window.clearTimeout(t))
  }, [seq, group?.code]) // eslint-disable-line react-hooks/exhaustive-deps
  const asked = useRef('')
  useEffect(() => {
    if (!group || group.chief === me || group.liveId || asked.current === group.code || group.chief !== 'Group host') return
    asked.current = group.code
    const t = window.setTimeout(() => { const s = [...STREAMS].sort((a, b) => b.viewers - a.viewers)[0]; if (s) setGroupLive(s.id, s.title) }, 15000)
    return () => window.clearTimeout(t)
  }, [group?.code, group?.liveId]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function GroupDock({ hereId, open, mobile = false, bottom = 16 }: { hereId: string | null; open: (id: string) => void; mobile?: boolean; bottom?: number }) {
  const user = useDemo((s) => s.user)
  const group = useGroup((s) => s.group)
  const { followLive, leaveLive } = useGroup()
  const me = user?.name ?? 'You'
  useSampleMembers(group, me)
  const [dismissed, setDismissed] = useState(0)
  const [collapsed, setCollapsed] = useState(false)
  const [chat, setChat] = useState(false)
  const [moveIn, setMoveIn] = useState<number | null>(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null)
  const seq = group?.liveSeq ?? 0
  const liveId = group?.liveId ?? null
  const chief = !!group && group.chief === me
  const following = !!group && (group.following ?? []).includes(me)

  // being on the group's live counts as following it (and a new live after one already followed switches you with the group)
  useEffect(() => { if (group && liveId && hereId === liveId && !following) followLive(me) }, [hereId, liveId, following]) // eslint-disable-line react-hooks/exhaustive-deps
  const lastSeq = useRef(seq)
  useEffect(() => {
    if (seq !== lastSeq.current) {
      lastSeq.current = seq
      if (group && !chief && following && liveId && hereId !== liveId) setMoveIn(5)
    }
  }, [seq]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (moveIn === null) return
    if (moveIn <= 0) { setMoveIn(null); if (liveId) open(liveId); return }
    const t = window.setTimeout(() => setMoveIn((n) => (n === null ? n : n - 1)), 1000)
    return () => window.clearTimeout(t)
  }, [moveIn]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (hereId === liveId) setMoveIn(null) }, [hereId, liveId])

  const roomCode = liveId && isRoomLive(liveId) ? liveId.slice(5) : ''
  const still = useThumb(roomCode)
  if (!group || !liveId) return null
  const s = streamById(liveId)
  const title = group.liveTitle || s?.title || 'Live'
  const watching = (group.following ?? []).length
  const bar = mobile ? 'absolute inset-x-3 z-[75]' : 'fixed right-4 z-[70] w-[300px]'
  const style = mobile ? { bottom } : { bottom, transform: `translate(${pos.x}px, ${pos.y}px)` }

  // the leader switched while you were following: move with the group, unless you stay
  if (moveIn !== null) return (
    <div role="alert" data-testid="group-move" className={`${bar} flex flex-col gap-2 rounded-2xl border border-sun bg-ink-900 p-3 shadow-[0_12px_32px_rgba(0,0,0,.5)]`} style={style}>
      <p className="text-sm"><b>{group.chief}</b> moved the group to <b>{title}</b>.</p>
      <p className="text-xs text-fg-muted">Going there in {moveIn}s.</p>
      <div className="flex gap-2">
        <button type="button" onClick={() => { setMoveIn(null); open(liveId) }} className="h-9 flex-1 rounded-full bg-sky text-sm font-bold text-ink-950" data-testid="group-move-go">Go now</button>
        <button type="button" onClick={() => { setMoveIn(null); leaveLive(me) }} className="h-9 flex-1 rounded-full border border-line text-sm font-semibold" data-testid="group-move-stay">Stay here</button>
      </div>
    </div>
  )

  // the leader picked a live and you have not joined it
  if (!chief && !following && hereId !== liveId) return dismissed === seq ? null : (
    <div role="status" data-testid="group-invite" className={`${bar} flex flex-col gap-2 rounded-2xl border border-sun bg-ink-900 p-3 shadow-[0_12px_32px_rgba(0,0,0,.5)]`} style={style}>
      <p className="text-[11px] font-semibold text-sun-soft">{group.chief} chose a live for the group</p>
      <p className="truncate text-sm font-semibold">{title}</p>
      <p className="text-xs text-fg-muted">{watching} of {group.members.length} already watching</p>
      <div className="flex gap-2">
        <button type="button" onClick={() => { followLive(me); open(liveId) }} className="h-9 flex-1 rounded-full bg-sky text-sm font-bold text-ink-950" data-testid="group-invite-join">Join</button>
        <button type="button" onClick={() => setDismissed(seq)} className="h-9 flex-1 rounded-full border border-line text-sm font-semibold">Not now</button>
      </div>
    </div>
  )

  // you are in the group's live but browsing elsewhere: a small floating player that follows you around
  if (!following || hereId === liveId) return null
  return (
    <div className={`${bar} overflow-hidden rounded-2xl border border-line bg-ink-900 shadow-[0_12px_32px_rgba(0,0,0,.5)]`} style={style} data-testid="group-mini">
      <div
        className={`flex items-center gap-2 px-3 py-2 text-xs ${mobile ? '' : 'cursor-grab touch-none active:cursor-grabbing'}`}
        onPointerDown={(e) => { if (mobile || (e.target as HTMLElement).closest('button')) return; drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => { const d = drag.current; if (d) setPos({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y }) }}
        onPointerUp={() => { drag.current = null }}
      >
        <span className="live-dot" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate font-semibold">Group live · {title}</span>
        <button type="button" aria-label={collapsed ? 'Expand' : 'Collapse'} onClick={() => setCollapsed((v) => !v)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-ink-700">{collapsed ? <CaretUp size={14} /> : <CaretDown size={14} />}</button>
      </div>
      {!collapsed && !mobile && (
        <button type="button" onClick={() => open(liveId)} aria-label="Back to the live" className="block w-full">
          {s ? <VideoSlot stream={s} player showLabel={false} className="!rounded-none" /> : <div className="relative aspect-video w-full bg-ink-950">{still && <img src={still} alt="" className="h-full w-full object-cover" />}</div>}
        </button>
      )}
      <div className="flex items-center gap-1.5 px-3 py-2">
        <span className="min-w-0 flex-1 truncate text-xs text-fg-muted">{watching} of {group.members.length} watching</span>
        <button type="button" onClick={() => setChat((v) => !v)} aria-pressed={chat} aria-label="Group chat" data-testid="group-mini-chat" className="grid h-8 w-8 place-items-center rounded-full border border-line"><ChatCircleDots size={16} /></button>
        <button type="button" onClick={() => open(liveId)} aria-label="Back to the live" data-testid="group-mini-back" className="inline-flex h-8 items-center gap-1 rounded-full bg-sky px-3 text-xs font-bold text-ink-950"><ArrowsOutSimple size={14} />Back</button>
        <button type="button" onClick={() => leaveLive(me)} aria-label="Leave the live" title="Leave the live. You stay in the group." data-testid="group-mini-leave" className="grid h-8 w-8 place-items-center rounded-full border border-line"><SignOut size={16} /></button>
      </div>
      {chat && <div className="max-h-[50vh] overflow-y-auto border-t border-line p-2"><GroupChat group={group} me={me} compact onOpenLive={open} /></div>}
    </div>
  )
}

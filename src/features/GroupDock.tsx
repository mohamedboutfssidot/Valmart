// Group presence on top of every screen: invite when the leader picks a live, a small floating player while you browse
// the platform, "moving with the group" when the leader switches, and a way out (leave the live, stay in the group).
import { useEffect, useRef, useState } from 'react'
import { ArrowsOutSimple, CaretDown, CaretUp, ChatCircleDots, SignOut } from '@phosphor-icons/react'
import { STREAMS, streamById } from '../data/mock'
import { useDemo } from '../store'
import { useGroup, type Group } from '../groupStore'
import { useNotes } from '../notify'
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
  const [collapsed, setCollapsed] = useState(false)
  const [chat, setChat] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null)
  const seq = group?.liveSeq ?? 0
  const liveId = group?.liveId ?? null
  const chief = !!group && group.chief === me
  const following = !!group && (group.following ?? []).includes(me)

  // being on the group's live counts as following it (and a new live after one already followed switches you with the group)
  useEffect(() => { if (group && liveId && hereId === liveId && !following) followLive(me) }, [hereId, liveId, following]) // eslint-disable-line react-hooks/exhaustive-deps
  // the leader chose or changed the live, or someone wrote in the group chat: it goes to Notifications, nothing pops up
  const push = useNotes((x) => x.push)
  const lastSeq = useRef(seq)
  useEffect(() => {
    if (seq === lastSeq.current) return
    lastSeq.current = seq
    if (group && !chief && liveId && hereId !== liveId) push({ key: `glive-${group.code}-${seq}`, kind: 'group', title: 'Group', text: `${group.chief} chose a live for the group: ${group.liveTitle || 'Live'}`, label: 'Join the live', go: isRoomLive(liveId) ? { kind: 'live', room: liveId.slice(5) } : { kind: 'live', streamId: liveId } })
  }, [seq]) // eslint-disable-line react-hooks/exhaustive-deps
  const started = useRef(Date.now())
  const lastMsg = group?.chat?.[group.chat.length - 1]
  useEffect(() => {
    if (!group || !lastMsg || lastMsg.sys || lastMsg.kind || lastMsg.user === me || lastMsg.at <= started.current) return
    push({ key: `gchat-${group.code}`, kind: 'chat', title: `Group chat · ${group.code}`, text: `${lastMsg.user}: ${lastMsg.gift ? `sent ${lastMsg.gift.name}` : lastMsg.text}`, label: 'Open the chat', go: { kind: 'group' } })
  }, [lastMsg?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const roomCode = liveId && isRoomLive(liveId) ? liveId.slice(5) : ''
  const still = useThumb(roomCode)
  if (!group || !liveId) return null
  const s = streamById(liveId)
  const title = group.liveTitle || s?.title || 'Live'
  const watching = (group.following ?? []).length
  const bar = mobile ? 'absolute inset-x-3 z-[75]' : 'fixed right-4 z-[70] w-[300px]'
  const style = mobile ? { bottom } : { bottom, transform: `translate(${pos.x}px, ${pos.y}px)` }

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

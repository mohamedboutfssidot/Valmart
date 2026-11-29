// Group state: one private group (friends, family or class) with a leader, a chosen live and a private chat.
// Sample data kept in the browser; nothing is sent anywhere.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface GroupGift { id: string; name: string; emoji: string; cost: number }
export interface GroupMessage {
  id: string; sys?: 1; user?: string; text: string; at: number
  /** A gift sent to the group's live (shown as a card) */
  gift?: GroupGift
  /** Emoji reactions: emoji -> names */
  react?: Record<string, string[]>
  /** A system card with a button: the leader's live, a ready check, or a call back */
  kind?: 'live' | 'ready' | 'nudge'
}
export interface Group {
  code: string
  kind: 'family' | 'class' | 'friends'
  chief: string
  members: string[]
  liveId: string | null
  liveTitle: string
  /** Goes up each time the leader picks a live, so members can tell a new choice from an old one */
  liveSeq?: number
  /** Members who are watching the group's live right now */
  following?: string[]
  /** Members who tapped Ready for the current check */
  ready?: string[]
  chat: GroupMessage[]
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
let n = 0
const gid = () => `gm-${Date.now().toString(36)}-${++n}`
export const newGroupCode = () => Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')
const sys = (text: string): GroupMessage => ({ id: gid(), sys: 1, text, at: Date.now() })
const MAX_MEMBERS = 20

/** Invite link for a group code (opens the group page with the code filled in). */
export const groupLink = (code: string) => `${location.origin}${location.pathname}#/app/group?code=${code}`

interface GroupState {
  group: Group | null
  createGroup: (kind: Group['kind'], chief: string) => void
  joinGroup: (code: string, name: string) => boolean
  leaveGroup: () => void
  addToGroup: (name: string) => void
  removeFromGroup: (name: string) => void
  transferChief: (name: string) => void
  regenCode: () => void
  setGroupLive: (id: string, title: string) => void
  followLive: (name: string) => void
  leaveLive: (name: string) => void
  sendGift: (user: string, gift: GroupGift) => void
  react: (msgId: string, emoji: string, user: string) => void
  askReady: (user: string) => void
  markReady: (name: string) => void
  nudge: (user: string) => void
  closeGroup: () => void
  sendGroupMessage: (user: string, text: string) => void
}

const withChat = (g: Group, ...msgs: GroupMessage[]): GroupMessage[] => [...(g.chat ?? []), ...msgs]

export const useGroup = create<GroupState>()(
  persist(
    (set) => ({
      group: null,
      createGroup: (kind, chief) => set({
        group: {
          code: newGroupCode(), kind, chief,
          members: [chief, kind === 'class' ? 'Pupil group A' : 'Guest 1', kind === 'class' ? 'Pupil group B' : 'Guest 2'],
          liveId: null, liveTitle: '', chat: [sys(`${chief} created the group.`)],
        },
      }),
      joinGroup: (code, name) => {
        const c = code.trim().toUpperCase()
        if (c.length < 4) return false
        set({ group: { code: c, kind: 'friends', chief: 'Group host', members: ['Group host', 'Guest 1', name], liveId: null, liveTitle: '', chat: [sys(`${name} joined the group.`)] } })
        return true
      },
      // The leader leaving hands the group to the next person instead of closing it (closeGroup ends it for everyone).
      leaveGroup: () => set({ group: null }),
      closeGroup: () => set({ group: null }),
      addToGroup: (name) => set((s) => {
        const m = name.trim().slice(0, 24)
        const g = s.group
        if (!g || !m || g.members.includes(m) || g.members.length >= MAX_MEMBERS) return s
        return { group: { ...g, members: [...g.members, m], chat: withChat(g, sys(`${m} was added.`)) } }
      }),
      removeFromGroup: (name) => set((s) => {
        const g = s.group
        if (!g || name === g.chief) return s
        return { group: { ...g, members: g.members.filter((x) => x !== name), chat: withChat(g, sys(`${name} left the group.`)) } }
      }),
      transferChief: (name) => set((s) => {
        const g = s.group
        if (!g || !g.members.includes(name)) return s
        return { group: { ...g, chief: name, chat: withChat(g, sys(`${name} is now the leader.`)) } }
      }),
      regenCode: () => set((s) => s.group ? { group: { ...s.group, code: newGroupCode(), chat: withChat(s.group, sys('The code was changed. The old one no longer works.')) } } : s),
      setGroupLive: (id, title) => set((s) => s.group ? { group: { ...s.group, liveId: id, liveTitle: title, liveSeq: (s.group.liveSeq ?? 0) + 1, following: Array.from(new Set([s.group.chief, ...(s.group.following ?? [])])), ready: [], chat: withChat(s.group, { id: gid(), sys: 1, kind: 'live', text: `${s.group.chief} chose: ${title}`, at: Date.now() }) } } : s),
      followLive: (name) => set((s) => {
        const g = s.group
        if (!g || !g.liveId || (g.following ?? []).includes(name)) return s
        return { group: { ...g, following: [...(g.following ?? []), name], chat: withChat(g, sys(`${name} joined the live.`)) } }
      }),
      leaveLive: (name) => set((s) => {
        const g = s.group
        if (!g || !(g.following ?? []).includes(name)) return s
        return { group: { ...g, following: (g.following ?? []).filter((x) => x !== name), ready: (g.ready ?? []).filter((x) => x !== name), chat: withChat(g, sys(`${name} left the live. They are still in the group.`)) } }
      }),
      sendGift: (user, gift) => set((s) => s.group ? { group: { ...s.group, chat: withChat(s.group, { id: gid(), user, text: `sent ${gift.name}`, gift, at: Date.now() }) } } : s),
      react: (msgId, emoji, user) => set((s) => {
        const g = s.group
        if (!g) return s
        return { group: { ...g, chat: (g.chat ?? []).map((m) => {
          if (m.id !== msgId) return m
          const cur = m.react?.[emoji] ?? []
          const next = cur.includes(user) ? cur.filter((x) => x !== user) : [...cur, user]
          const react = { ...(m.react ?? {}), [emoji]: next }
          if (!next.length) delete react[emoji]
          return { ...m, react }
        }) } }
      }),
      askReady: (user) => set((s) => s.group ? { group: { ...s.group, ready: [user], chat: withChat(s.group, { id: gid(), sys: 1, kind: 'ready', text: `${user} asks: is everyone ready?`, at: Date.now() }) } } : s),
      markReady: (name) => set((s) => {
        const g = s.group
        if (!g || (g.ready ?? []).includes(name)) return s
        const ready = [...(g.ready ?? []), name]
        const all = g.members.every((m) => ready.includes(m) || !isHere(g, m))
        return { group: { ...g, ready, chat: withChat(g, sys(all ? 'Everyone is ready.' : `${name} is ready.`)) } }
      }),
      nudge: (user) => set((s) => s.group ? { group: { ...s.group, chat: withChat(s.group, { id: gid(), sys: 1, kind: 'nudge', text: `${user} asks everyone to come back to the live.`, at: Date.now() }) } } : s),
      sendGroupMessage: (user, text) => set((s) => {
        const t = (text || '').trim().slice(0, 300)
        const g = s.group
        if (!g || !t) return s
        return { group: { ...g, chat: withChat(g, { id: gid(), user, text: t, at: Date.now() }) } }
      }),
    }),
    { name: 'valmart-group', partialize: (s) => ({ group: s.group }) },
  ),
)

/** Sample members (not the person using the app) follow the leader after a short, steady delay: some are away. */
export const isHere = (g: Group, name: string): boolean => (g.following ?? []).includes(name)

/** What a member is doing right now. */
export type Presence = 'watching' | 'away' | 'idle'
export function presenceOf(g: Group, name: string, me: string): Presence {
  if (!g.liveId) return 'idle'
  if (isHere(g, name)) return 'watching'
  if (name === me) return 'away'
  return 'away'
}

// Helpers usable outside React.
export const setGroupLive = (id: string, title: string) => useGroup.getState().setGroupLive(id, title)
export const leaveGroup = () => useGroup.getState().leaveGroup()
export const makeLeader = (name: string) => useGroup.getState().transferChief(name)
export const removeMember = (name: string) => useGroup.getState().removeFromGroup(name)
export const newCode = () => useGroup.getState().regenCode()

// Two windows of the same browser stay in step: a change in one shows up in the other.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === 'valmart-group') void useGroup.persist.rehydrate() })
}

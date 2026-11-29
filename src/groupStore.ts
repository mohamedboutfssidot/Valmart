// Group state: one private group (friends, family or class) with a leader, a chosen live and a private chat.
// Sample data kept in the browser; nothing is sent anywhere.
import { create } from 'zustand'
import { useDemo } from './store'

export interface GroupGift { id: string; name: string; emoji: string; cost: number }
export interface GroupMessage {
  id: string; sys?: 1; user?: string; text: string; at: number
  /** A gift sent to the group's live (shown as a card) */
  gift?: GroupGift
  /** Emoji reactions: emoji -> names */
  react?: Record<string, string[]>
  /** A system card with a button: the leader's live, a ready check, or a call back */
  kind?: 'live' | 'ready' | 'nudge'
  /** The message this one answers */
  reply?: { user: string; text: string }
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
  /** How many people the group is for (set by the leader) */
  size?: number
  chat: GroupMessage[]
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
let n = 0
const gid = () => `gm-${Date.now().toString(36)}-${++n}`
export const newGroupCode = () => Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')
const sys = (text: string): GroupMessage => ({ id: gid(), sys: 1, text, at: Date.now() })
const MAX_MEMBERS = 25
const meName = () => useDemo.getState().user?.name ?? 'You'

// Each account has its own group. Groups live in a shared list by code (so another account can join with the code),
// and each account remembers only the code of its own group.
const REG = 'valmart-groups'
const mineKey = () => `valmart-mygroup:${useDemo.getState().user?.id ?? 'guest'}`
const readReg = (): Record<string, Group> => { try { return JSON.parse(localStorage.getItem(REG) || '{}') } catch { return {} } }
const writeReg = (r: Record<string, Group>) => { try { const t = JSON.stringify(r); if (localStorage.getItem(REG) !== t) localStorage.setItem(REG, t) } catch { /* storage unavailable */ } }
const loadMine = (): Group | null => { try { const c = localStorage.getItem(mineKey()); return c ? readReg()[c] ?? null : null } catch { return null } }

/** Invite link for a group code (opens the group page with the code filled in). */
export const groupLink = (code: string) => `${location.origin}${location.pathname}#/app/group?code=${code}`

interface GroupState {
  group: Group | null
  createGroup: (kind: Group['kind'], chief: string, size?: number) => void
  joinGroup: (code: string, name: string) => 'ok' | 'none' | 'full'
  setSize: (n: number) => void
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
  sendGroupMessage: (user: string, text: string, reply?: { user: string; text: string }) => void
}

const withChat = (g: Group, ...msgs: GroupMessage[]): GroupMessage[] => [...(g.chat ?? []), ...msgs]

export const useGroup = create<GroupState>()(
    (set) => ({
      group: loadMine(),
      createGroup: (kind, chief, size) => set({
        group: {
          code: newGroupCode(), kind, chief, size: Math.max(2, Math.min(MAX_MEMBERS, size ?? 6)),
          members: [chief], liveId: null, liveTitle: '', chat: [sys(`${chief} created the group.`)],
        },
      }),
      joinGroup: (code, name) => {
        const c = code.trim().toUpperCase()
        const g = readReg()[c]
        if (!g) return 'none'
        if (!g.members.includes(name)) {
          if (g.members.length >= (g.size ?? MAX_MEMBERS)) return 'full'
          set({ group: { ...g, members: [...g.members, name], chat: withChat(g, sys(`${name} joined the group.`)) } })
        } else set({ group: g })
        return 'ok'
      },
      setSize: (n) => set((s) => s.group ? { group: { ...s.group, size: Math.max(s.group.members.length, 2, Math.min(MAX_MEMBERS, n)) } } : s),
      // Leaving hands the group to the next person; the last person out closes it. closeGroup ends it for everyone.
      leaveGroup: () => {
        const g = useGroup.getState().group
        if (g) {
          const me = meName()
          const rest = g.members.filter((m) => m !== me)
          const r = readReg()
          if (!rest.length) delete r[g.code]
          else r[g.code] = { ...g, members: rest, chief: g.chief === me ? rest[0]! : g.chief, following: (g.following ?? []).filter((x) => x !== me), chat: withChat(g, sys(g.chief === me ? `${me} left. ${rest[0]} is now the leader.` : `${me} left the group.`)) }
          writeReg(r)
        }
        set({ group: null })
      },
      closeGroup: () => {
        const g = useGroup.getState().group
        if (g) { const r = readReg(); delete r[g.code]; writeReg(r) }
        set({ group: null })
      },
      addToGroup: (name) => set((s) => {
        const m = name.trim().slice(0, 24)
        const g = s.group
        if (!g || !m || g.members.includes(m) || g.members.length >= (g.size ?? MAX_MEMBERS)) return s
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
      sendGroupMessage: (user, text, reply) => set((s) => {
        const t = (text || '').trim().slice(0, 300)
        const g = s.group
        if (!g || !t) return s
        return { group: { ...g, chat: withChat(g, { id: gid(), user, text: t, at: Date.now(), ...(reply ? { reply: { user: reply.user, text: reply.text.slice(0, 80) } } : {}) }) } }
      }),
    }),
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

// Keep the shared list and the account's own pointer up to date, and keep other windows in step.
if (typeof window !== 'undefined') {
  useGroup.subscribe((st, prev) => {
    if (st.group === prev.group) return
    try {
      const r = readReg()
      if (prev.group && st.group && prev.group.code !== st.group.code) delete r[prev.group.code]
      if (st.group) { r[st.group.code] = st.group; localStorage.setItem(mineKey(), st.group.code) } else localStorage.removeItem(mineKey())
      writeReg(r)
    } catch { /* storage unavailable */ }
  })
  const pull = () => {
    const cur = useGroup.getState().group
    if (!cur) return
    const next = readReg()[cur.code] ?? null
    const gone = !next || !next.members.includes(meName())
    if (gone) useGroup.setState({ group: null })
    else if (JSON.stringify(next) !== JSON.stringify(cur)) useGroup.setState({ group: next })
  }
  window.addEventListener('storage', (e) => { if (e.key === REG) pull() })
  // another account signs in: show that account's own group (or none)
  let lastUid = useDemo.getState().user?.id
  useDemo.subscribe((st) => { const id = st.user?.id; if (id !== lastUid) { lastUid = id; useGroup.setState({ group: loadMine() }) } })
}

// The shared list of groups by code, kept in the browser. Used by the group store and by trip requests
// (a live opened for a group trip is shared with that group only).
import type { Group, GroupMessage } from './groupStore'

export const REG = 'valmart-groups'
export const readReg = (): Record<string, Group> => { try { return JSON.parse(localStorage.getItem(REG) || '{}') } catch { return {} } }
export const writeReg = (r: Record<string, Group>) => { try { const t = JSON.stringify(r); if (localStorage.getItem(REG) !== t) localStorage.setItem(REG, t) } catch { /* storage unavailable */ } }

/** The host opened the live of a group trip: only the people of that group get the invitation. */
export function shareLiveToGroup(code: string, liveId: string, title: string, host: string) {
  const r = readReg()
  const g = r[code]
  if (!g) return
  const msg: GroupMessage = { id: `gm-${Date.now().toString(36)}-t`, sys: 1, kind: 'live', text: `${host} opened your trip live: ${title}`, at: Date.now() }
  r[code] = { ...g, liveId, liveTitle: title, liveSeq: (g.liveSeq ?? 0) + 1, following: [], ready: [], chat: [...(g.chat ?? []), msg] }
  writeReg(r)
}

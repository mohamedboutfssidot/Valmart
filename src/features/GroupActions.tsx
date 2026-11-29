// What a member can do while on the group's live: see who is watching, tap ready, leave the live (stay in the group);
// what the leader can do: ask if everyone is ready, call people back.
import { useGroup, type Group } from '../groupStore'

const pill = 'rounded-full border border-line px-3 py-1 text-xs font-semibold hover:border-sky'

export function GroupActions({ group, me, onLeaveLive }: { group: Group; me: string; onLeaveLive: () => void }) {
  const { askReady, markReady, nudge, leaveLive } = useGroup()
  const chief = group.chief === me
  const watching = group.following ?? []
  const away = group.members.filter((m) => !watching.includes(m))
  const asking = (group.ready ?? []).length > 0
  return (
    <div className="flex flex-col gap-2" data-testid="group-actions">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-fg-muted">{watching.length} of {group.members.length} watching</span>
        {watching.slice(0, 6).map((m) => <span key={m} title={m} className="grid h-6 w-6 place-items-center rounded-full bg-sky/25 text-[10px] font-bold">{m.slice(0, 1).toUpperCase()}</span>)}
        {asking && <span className="text-xs font-semibold text-sun-soft" data-testid="ready-count">{(group.ready ?? []).length}/{group.members.length} ready</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {chief && <button type="button" className={pill} data-testid="group-ask-ready" onClick={() => askReady(me)}>Is everyone ready?</button>}
        {chief && away.length > 0 && <button type="button" className={pill} data-testid="group-nudge" onClick={() => nudge(me)}>Call {away.length === 1 ? away[0] : `${away.length} people`} back</button>}
        {!chief && asking && !(group.ready ?? []).includes(me) && <button type="button" className="rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink-950" data-testid="group-ready" onClick={() => markReady(me)}>I'm ready</button>}
        <button type="button" className={pill} data-testid="group-leave-live" title="Stop following the group's live. You stay in the group." onClick={() => { leaveLive(me); onLeaveLive() }}>Leave the live</button>
      </div>
    </div>
  )
}

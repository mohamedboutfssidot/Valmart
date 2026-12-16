// Group: one block for friends, family or a class. The leader picks the live and votes for everyone.
import { useState } from 'react'
import { useDemo } from '../store'
import { useGroup } from '../groupStore'
import GroupRoom from './GroupRoom'
import GroupLiveBar from './GroupLiveBar'
import { planOf } from '../data/plans'
import { Minus, Plus, SignIn, UsersThree } from '@phosphor-icons/react'
import { ghost, primary } from './kit'

const codeFromLink = () => {
  try { return (new URLSearchParams(location.hash.split('?')[1] || '').get('code') || '').toUpperCase().slice(0, 6) } catch { return '' }
}

/** One block for everything done together: friends, family or a class. */
export function GroupView({ onWatch, onPick }: { onWatch?: (id: string) => void; onPick?: () => void }) {
  const user = useDemo((s) => s.user)
  const { group, createGroup, joinGroup } = useGroup()
  const [code, setCode] = useState(codeFromLink)
  const [err, setErr] = useState('')
  const plan = useDemo((s) => s.plan)
  const cap = planOf(plan).group
  const [size, setSize] = useState(Math.min(6, cap))
  const name = user?.name ?? 'You'
  const join = () => { const r = code.trim().length < 4 ? 'short' : joinGroup(code, name); setErr(r === 'ok' ? '' : r === 'full' ? 'This group is full.' : r === 'none' ? 'No group with this code. Check it with the group leader.' : 'Enter the code (4 to 6 letters or numbers).') }
  if (group) return <section data-testid="group-block" aria-label="Group"><GroupRoom group={group} me={name} onWatch={onWatch} onPick={onPick} /></section>
  return (
    <section className="flex flex-col gap-4" data-testid="group-block" aria-label="Group">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-card border border-sun/40 bg-gradient-to-br from-sun/15 via-ink-800 to-ink-800 p-5 sm:p-6">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sun text-ink-950"><UsersThree size={26} weight="fill" /></span>
          <div><h2 className="font-display text-xl font-bold">Start a group</h2><p className="mt-1 text-sm text-fg-muted">You pick the live and vote for everyone. Private chat on top.</p></div>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-ink-950/45 px-4 py-2.5">
            <span className="text-sm font-semibold">People</span>
            <span className="flex items-center gap-2.5">
              <button type="button" aria-label="Fewer people" className="grid h-8 w-8 place-items-center rounded-full border border-line active:scale-90" onClick={() => setSize((n) => Math.max(2, n - 1))}><Minus size={14} weight="bold" /></button>
              <input type="number" min={2} max={cap} aria-label="People in the group" data-testid="group-size" className="w-12 bg-transparent text-center font-display text-xl font-bold tabular-nums focus:outline-none" value={size} onChange={(e) => setSize(Math.max(2, Math.min(cap, Number(e.target.value) || 2)))} />
              <button type="button" aria-label="More people" className="grid h-8 w-8 place-items-center rounded-full border border-line active:scale-90" onClick={() => setSize((n) => Math.min(cap, n + 1))}><Plus size={14} weight="bold" /></button>
            </span>
          </div>
          <button type="button" className={`${primary} w-full`} onClick={() => createGroup('friends', name, size)} data-testid="group-create">Create the group</button>
          <p className="-mt-2 text-xs text-fg-muted">Up to {cap} people on your plan.</p>
        </div>
        <form className="flex flex-col gap-4 rounded-card border border-line bg-ink-800 p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); join() }}>
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sky/20 text-sky"><SignIn size={26} weight="bold" /></span>
          <div><h2 className="font-display text-xl font-bold">Join with a code</h2><p className="mt-1 text-sm text-fg-muted">Ask the group leader for the code or the link.</p></div>
          <input aria-label="Group code" className="w-full rounded-2xl border border-line bg-ink-900 px-4 py-3 text-center font-display text-2xl font-bold uppercase tracking-[.35em] placeholder:text-fg-muted placeholder:tracking-[.35em] focus:border-sky focus:outline-none" value={code} maxLength={6} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="CODE" autoComplete="off" />
          <button className={`${ghost} w-full`} type="submit">Join the group</button>
          {err && <p role="alert" className="text-sm text-fg-muted">{err}</p>}
        </form>
      </div>
    </section>
  )
}

/** Kept for existing imports: the live-page bar, now with choose/follow/chat. */
export function GroupBar({ streamId = '', streamTitle = '' }: { streamId?: string; streamTitle?: string }) {
  return <GroupLiveBar streamId={streamId} streamTitle={streamTitle} />
}

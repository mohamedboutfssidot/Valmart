// The room of one group: code and invite, people (with free seats), the live of the group, private chat, leave.
// One layout for web and phone: two columns on a wide screen, one column on a phone.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Copy, Crown, LinkSimple, MinusCircle, Plus, Play, ArrowsClockwise, SignOut, UserPlus, Minus, Television } from '@phosphor-icons/react'
import { useDemo } from '../store'
import { planOf } from '../data/plans'
import { groupLink, presenceOf, useGroup, type Group } from '../groupStore'
import { liveHref } from './groupLive'
import GroupChat from './GroupChat'
import { field, ghost, primary } from './kit'

const HUES = [28, 200, 265, 150, 340, 48]
const hue = (name: string) => HUES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length]
const sq = 'grid h-8 w-8 place-items-center rounded-full border border-line transition-all duration-150 hover:border-sky active:scale-90 disabled:opacity-40'

function Face({ name, size = 44 }: { name: string; size?: number }) {
  return <span className="grid shrink-0 place-items-center rounded-full font-display font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.4, background: `linear-gradient(140deg, hsl(${hue(name)} 70% 52%), hsl(${hue(name) + 30} 65% 38%))` }} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
}
const Card = ({ title, aside, children, testid, className = '' }: { title: string; aside?: React.ReactNode; children: React.ReactNode; testid?: string; className?: string }) => (
  <section className={`flex min-w-0 flex-col gap-3.5 rounded-card border border-line bg-ink-800 p-4 sm:p-5 ${className}`} data-testid={testid} aria-label={title}>
    <div className="flex items-center justify-between gap-2"><h2 className="font-display text-base font-bold">{title}</h2>{aside}</div>
    {children}
  </section>
)

export default function GroupRoom({ group, me, onWatch, onPick }: { group: Group; me: string; onWatch?: (id: string) => void; onPick?: () => void }) {
  const { leaveGroup, addToGroup, transferChief, removeFromGroup, regenCode, setSize } = useGroup()
  const plan = useDemo((s) => s.plan)
  const planCap = planOf(plan).group
  const cap = Math.min(group.size ?? planCap, planCap)
  const [who, setWho] = useState('')
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState('')
  const [confirm, setConfirm] = useState(false)
  const nav = useNavigate()
  const chief = group.chief === me
  const copy = (text: string, key: string) => {
    try { navigator.clipboard.writeText(text).catch(() => {}) } catch { /* clipboard unavailable */ }
    setCopied(key); setTimeout(() => setCopied(''), 1600)
  }
  const seats = Math.max(group.members.length, group.size ?? cap)
  const free = Math.max(0, seats - group.members.length)
  const watching = group.members.filter((m) => presenceOf(group, m, me) === 'watching').length
  return (
    <div className="flex flex-col gap-4" data-testid="group-room">
      {/* invite */}
      <section className="relative overflow-hidden rounded-card border border-line bg-gradient-to-br from-sun/20 via-ink-800 to-sky/15 p-5 sm:p-6" aria-label="Invite">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="min-w-0">
            <p className="text-sm text-fg-muted">Your group code</p>
            <p className="mt-1.5 flex gap-1.5" data-testid="group-code" aria-label={group.code}>
              {[...group.code].map((c, i) => <span key={i} className="grid h-11 w-9 place-items-center rounded-xl border border-white/15 bg-ink-950/60 font-display text-2xl font-bold sm:h-12 sm:w-10" aria-hidden="true">{c}</span>)}
              <span className="sr-only">{group.code}</span>
            </p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              <button type="button" className={`${ghost} !gap-1.5 !px-3.5 !py-1.5 !text-[13px]`} title="Copy the code" data-testid="copy-code" onClick={() => copy(group.code, 'c')}>{copied === 'c' ? <Check size={14} weight="bold" /> : <Copy size={14} />}{copied === 'c' ? 'Copied' : 'Copy code'}</button>
              <button type="button" className={`${primary} !gap-1.5 !px-3.5 !py-1.5 !text-[13px]`} title="Copy the invite link" data-testid="copy-link" onClick={() => copy(groupLink(group.code), 'l')}>{copied === 'l' ? <Check size={14} weight="bold" /> : <LinkSimple size={14} weight="bold" />}{copied === 'l' ? 'Copied' : 'Copy invite link'}</button>
              {chief && <button type="button" className={`${ghost} !gap-1.5 !px-3.5 !py-1.5 !text-[13px]`} title="Make a new code. The old one stops working." data-testid="new-code" onClick={regenCode}><ArrowsClockwise size={14} />New code</button>}
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-ink-950/50 px-4 py-3">
            <div><p className="font-display text-2xl font-bold tabular-nums">{group.members.length}<span className="text-fg-muted">/{group.size ?? cap}</span></p><p className="text-xs text-fg-muted">people</p></div>
            {chief && (
              <span className="flex flex-col gap-1">
                <button type="button" aria-label="More places" data-testid="size-plus" className={sq} onClick={() => { if ((group.size ?? cap) >= planCap) setErr(`${planOf(plan).name} plan: groups up to ${planCap} people. Upgrade to add more.`); else setSize((group.size ?? cap) + 1) }}><Plus size={14} weight="bold" /></button>
                <button type="button" aria-label="Fewer places" data-testid="size-minus" className={sq} onClick={() => setSize((group.size ?? cap) - 1)}><Minus size={14} weight="bold" /></button>
              </span>
            )}
          </div>
        </div>
      </section>
      {err && <p role="alert" className="rounded-xl border border-line px-3.5 py-2.5 text-sm text-fg-muted" data-testid="group-cap">{err} <a href="#/app/plan" className="font-semibold text-sky-deep underline">See plans</a></p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* live of the group */}
          <Card title="Live of the group" testid="group-live" aside={<span className="flex items-center gap-1.5 text-xs text-fg-muted"><span className={`h-2 w-2 rounded-full ${watching ? 'bg-emerald-400' : 'bg-ink-600'}`} aria-hidden="true" />{watching} watching</span>}>
            {group.liveId ? (
              <div className="flex items-center gap-3 rounded-2xl border border-sun/50 bg-sun/10 p-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sun text-ink-950"><Television size={24} weight="fill" /></span>
                <p className="min-w-0 flex-1 font-semibold leading-snug">{group.liveTitle}</p>
                {onWatch && <button type="button" className={`${primary} !gap-1.5 !px-4 !py-2 shrink-0`} data-testid="group-watch" onClick={() => onWatch(group.liveId as string)}><Play size={14} weight="fill" />Watch</button>}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-line px-4 py-5 text-center text-sm text-fg-muted">{chief ? 'No live picked yet. Open any live, then choose it for the group.' : `${group.chief} has not picked a live yet.`}</p>
            )}
            {chief && <button type="button" className={group.liveId ? ghost : primary} data-testid="group-pick" onClick={() => (onPick ? onPick() : nav('/app/live'))}>{group.liveId ? 'Change the live' : 'Pick a live to watch'}</button>}
            <p className="text-xs text-fg-muted">{chief ? `Your vote counts for all ${group.members.length} people.` : `${group.chief} votes for everyone. You keep the group chat.`}</p>
          </Card>

          {/* people */}
          <Card title="People" aside={<span className="text-xs text-fg-muted">{free > 0 ? `${free} free seat${free > 1 ? 's' : ''}` : 'Full'}</span>}>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {group.members.map((m) => {
                const st = presenceOf(group, m, me)
                const label = st === 'watching' ? ((group.ready ?? []).includes(m) ? 'Ready' : 'Watching') : st === 'idle' ? 'In the group' : 'Away'
                return (
                  <li key={m} className="group relative flex flex-col items-center gap-1.5 rounded-2xl border border-line px-2 py-3 text-center">
                    <span className="relative"><Face name={m} />{m === group.chief && <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-sun text-ink-950" title="Leader"><Crown size={11} weight="fill" /></span>}</span>
                    <span className="w-full truncate text-sm font-semibold">{m}{m === me && <span className="font-normal text-fg-muted"> (you)</span>}</span>
                    <span className={`flex items-center gap-1 text-[11px] font-semibold ${st === 'watching' ? 'text-emerald-300' : 'text-fg-muted'}`} data-testid="presence"><i className={`h-1.5 w-1.5 rounded-full ${st === 'watching' ? 'bg-emerald-400' : 'bg-ink-600'}`} />{label}</span>
                    {chief && m !== group.chief && (
                      <span className="flex items-center gap-1.5">
                        <button type="button" className="rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold hover:border-sky" title={`Make ${m} the leader`} onClick={() => transferChief(m)}>Make leader</button>
                        <button type="button" className="text-fg-muted hover:text-fg" title={`Remove ${m}`} aria-label={`Remove ${m}`} onClick={() => removeFromGroup(m)}><MinusCircle size={18} /></button>
                      </span>
                    )}
                  </li>
                )
              })}
              {Array.from({ length: Math.min(free, 4) }, (_, i) => (
                <li key={`f${i}`} className="grid min-h-[104px] place-items-center rounded-2xl border border-dashed border-line text-fg-muted"><span className="flex flex-col items-center gap-1 text-xs"><UserPlus size={20} />Free seat</span></li>
              ))}
            </ul>
            {chief && (
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (group.members.length >= cap) { setErr(`${planOf(plan).name} plan: groups up to ${cap} people. Upgrade to add more.`); return } addToGroup(who); setWho(''); setErr('') }}>
                <input aria-label="Add a person" className={field} value={who} maxLength={24} onChange={(e) => setWho(e.target.value)} placeholder="Add a person by name" />
                <button className={ghost} type="submit">Add</button>
              </form>
            )}
          </Card>
        </div>

        {/* chat */}
        <div className="min-h-[420px] min-w-0" aria-label="Group chat">
          <GroupChat group={group} me={me} onOpenLive={(id) => nav(liveHref(id))} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {confirm ? (
          <>
            <span className="text-sm">{chief ? 'Close the group for everyone?' : 'Leave this group?'}</span>
            <button type="button" className={primary} data-testid="group-leave-yes" onClick={leaveGroup}>{chief ? 'Close the group' : 'Leave'}</button>
            <button type="button" className={ghost} onClick={() => setConfirm(false)}>Stay</button>
          </>
        ) : (
          <button type="button" className={`${ghost} !gap-1.5 text-fg-muted`} data-testid="group-leave" onClick={() => setConfirm(true)}><SignOut size={15} />{chief ? 'Close the group' : 'Leave the group'}</button>
        )}
      </div>
    </div>
  )
}

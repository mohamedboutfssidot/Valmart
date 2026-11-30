// The notifications page, shared by the web and the phone. Each notification has its own next step.
import { useState } from 'react'
import { Bell, Broadcast, ChatCircleDots, Suitcase, UsersThree, X } from '@phosphor-icons/react'
import { useNotes, type Note, type NoteGo, type NoteKind } from '../notify'

const ICON: Record<NoteKind, typeof Bell> = { trip: Suitcase, live: Broadcast, chat: ChatCircleDots, group: UsersThree, reminder: Bell }
const ago = (t: number) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) }

export function NotificationsList({ go, phone = false }: { go: (g: NoteGo) => void; phone?: boolean }) {
  const { notes, read, readAll, remove, clear } = useNotes()
  const [tab, setTab] = useState<'all' | 'new'>('all')
  const shown = tab === 'new' ? notes.filter((n) => !n.read) : notes
  const unread = notes.filter((n) => !n.read).length
  const row = (n: Note) => {
    const Ico = ICON[n.kind]
    return (
      <li key={n.id} data-testid="note" className={`flex gap-3 rounded-2xl border p-3.5 ${n.read ? 'border-line bg-ink-900' : 'border-sun/50 bg-ink-800'}`}>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${n.read ? 'bg-ink-800 text-fg-muted' : 'bg-sun/20 text-sun'}`}><Ico size={20} weight={n.read ? 'regular' : 'fill'} /></span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2"><span className="truncate text-xs text-fg-muted">{n.title}</span><span className="shrink-0 text-[11px] text-fg-muted">{ago(n.at)}</span></span>
          <span className="mt-0.5 block text-[15px] font-semibold leading-snug">{n.text}</span>
          <span className="mt-2.5 flex items-center gap-2">
            {n.go && <button type="button" data-testid="note-go" onClick={() => { read(n.id); go(n.go!) }} className="rounded-full bg-sky px-4 py-1.5 text-sm font-bold text-ink-950">{n.label ?? 'Open'}</button>}
            {!n.read && <button type="button" onClick={() => read(n.id)} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-fg-muted">Mark as read</button>}
            <button type="button" aria-label="Delete" onClick={() => remove(n.id)} className="ml-auto grid h-8 w-8 place-items-center rounded-full text-fg-muted hover:bg-ink-700"><X size={14} /></button>
          </span>
        </span>
      </li>
    )
  }
  return (
    <div className="flex flex-col gap-4" data-testid="notifications">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Notifications" className="flex gap-1 rounded-full border border-line bg-ink-900 p-1">
          {([['all', `All ${notes.length}`], ['new', `New ${unread}`]] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === k ? 'bg-sun text-ink-950' : 'text-fg-muted'}`}>{l}</button>)}
        </div>
        <span className={`flex gap-2 ${phone ? 'ml-auto' : 'ml-auto'}`}>
          <button type="button" disabled={!unread} onClick={readAll} data-testid="notes-read-all" className="rounded-full border border-line px-3.5 py-1.5 text-sm font-semibold disabled:opacity-40">Mark all read</button>
          <button type="button" disabled={!notes.length} onClick={clear} className="rounded-full border border-line px-3.5 py-1.5 text-sm font-semibold text-fg-muted disabled:opacity-40">Clear</button>
        </span>
      </div>
      {shown.length ? <ul className="flex flex-col gap-2.5">{shown.map(row)}</ul> : (
        <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-fg-muted">{tab === 'new' ? 'Nothing new.' : 'No notifications yet. Trip reminders, group invitations and messages will appear here.'}</p>
      )}
    </div>
  )
}

export function BellBadge({ n, className = '' }: { n: number; className?: string }) {
  if (!n) return null
  return <span data-testid="bell-badge" className={`absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-sun px-1 text-[10px] font-bold text-ink-950 ring-2 ring-ink-900 ${className}`}>{n > 9 ? '9+' : n}</span>
}

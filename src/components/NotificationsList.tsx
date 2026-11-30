// The notifications window, shared by the web and the phone. A small orange window, not a page.
import { useState } from 'react'
import { Bell, BellSlash, Broadcast, ChatCircleDots, Suitcase, UsersThree, X } from '@phosphor-icons/react'
import { useNotes, type Note, type NoteGo, type NoteKind } from '../notify'

const ICON: Record<NoteKind, typeof Bell> = { trip: Suitcase, live: Broadcast, chat: ChatCircleDots, group: UsersThree, reminder: Bell }
const ago = (t: number) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'Now' : m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) }

/** The window: orange header, tabs, compact rows. `onClose` shows the X. */
export function NotificationsList({ go, onClose }: { go: (g: NoteGo) => void; onClose?: () => void; phone?: boolean }) {
  const { notes, read, readAll, remove, clear } = useNotes()
  const [tab, setTab] = useState<'all' | 'new'>('all')
  const unread = notes.filter((n) => !n.read).length
  const shown = tab === 'new' ? notes.filter((n) => !n.read) : notes
  const row = (n: Note) => {
    const Ico = ICON[n.kind]
    return (
      <li key={n.id} data-testid="note" className={`group relative flex gap-3 border-b border-line/70 px-4 py-3 last:border-b-0 ${n.read ? '' : 'bg-sun/[.08]'}`}>
        {!n.read && <span className="absolute left-0 top-0 h-full w-1 bg-sun" aria-hidden="true" />}
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${n.read ? 'bg-ink-700 text-fg-muted' : 'bg-sun text-ink-950'}`}><Ico size={18} weight="fill" /></span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2"><span className="truncate text-[11px] font-semibold text-sun">{n.title}</span><span className="shrink-0 text-[11px] text-fg-muted">{ago(n.at)}</span></span>
          <span className="mt-0.5 block text-[14px] font-medium leading-snug">{n.text}</span>
          <span className="mt-2 flex items-center gap-2">
            {n.go && <button type="button" data-testid="note-go" onClick={() => { read(n.id); go(n.go!) }} className="rounded-full bg-sun px-3.5 py-1 text-[13px] font-bold text-ink-950 active:scale-95">{n.label ?? 'Open'}</button>}
            {!n.read && <button type="button" onClick={() => read(n.id)} className="text-xs font-semibold text-fg-muted hover:text-fg">Mark read</button>}
            <button type="button" aria-label="Delete" onClick={() => remove(n.id)} className="ml-auto grid h-7 w-7 place-items-center rounded-full text-fg-muted hover:bg-ink-700"><X size={13} /></button>
          </span>
        </span>
      </li>
    )
  }
  return (
    <div className="flex max-h-[inherit] min-h-0 flex-col overflow-hidden" data-testid="notifications">
      <div className="flex shrink-0 items-center gap-2.5 bg-gradient-to-r from-sun to-[#ff8a3d] px-4 py-3 text-ink-950">
        <Bell size={20} weight="fill" aria-hidden="true" />
        <h2 className="font-display text-[17px] font-bold leading-none">Notifications</h2>
        {unread > 0 && <span className="rounded-full bg-ink-950 px-2 py-0.5 text-[11px] font-bold text-sun">{unread} new</span>}
        {onClose && <button type="button" onClick={onClose} aria-label="Close notifications" data-testid="notes-close" className="ml-auto grid h-8 w-8 place-items-center rounded-full hover:bg-ink-950/15 active:scale-95"><X size={18} weight="bold" /></button>}
      </div>
      <div className="flex shrink-0 items-center gap-1 border-b border-line px-3 py-2 text-[13px]">
        <div role="tablist" aria-label="Notifications" className="flex gap-1">
          {([['all', `All ${notes.length}`], ['new', `New ${unread}`]] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-3 py-1 font-semibold ${tab === k ? 'bg-sun/20 text-sun' : 'text-fg-muted'}`}>{l}</button>)}
        </div>
        <button type="button" disabled={!unread} onClick={readAll} data-testid="notes-read-all" className="ml-auto rounded-full px-2.5 py-1 font-semibold text-sun disabled:opacity-40">Mark all read</button>
        <button type="button" disabled={!notes.length} onClick={clear} className="rounded-full px-2.5 py-1 font-semibold text-fg-muted disabled:opacity-40">Clear</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {shown.length ? <ul>{shown.map(row)}</ul> : (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-fg-muted"><BellSlash size={30} aria-hidden="true" /><p>{tab === 'new' ? 'Nothing new.' : 'No notifications yet. Trip reminders, group invitations and messages will show up here.'}</p></div>
        )}
      </div>
    </div>
  )
}

export function BellBadge({ n, className = '' }: { n: number; className?: string }) {
  if (!n) return null
  return <span data-testid="bell-badge" className={`absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-sun px-1 text-[10px] font-bold text-ink-950 ring-2 ring-ink-900 ${className}`}>{n > 9 ? '9+' : n}</span>
}

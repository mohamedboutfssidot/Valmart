import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from '@phosphor-icons/react'
import { BellBadge, NotificationsList } from './NotificationsList'
import { useUnread, type NoteGo } from '../notify'
import { useDemo } from '../store'

function useNoteGo() {
  const nav = useNavigate()
  const host = useDemo((s) => s.user?.isHost)
  return (g: NoteGo) => {
    if (g.kind === 'live') nav(g.room ? `/app/room/${g.room}?auto=1` : `/app/live/${g.streamId}`)
    else if (g.kind === 'golive') nav(`/studio/go-live?request=${g.id}`)
    else if (g.kind === 'requests') nav(host ? '/studio/requests' : '/app/requests')
    else nav('/app/group')
  }
}

/** Web header bell. It opens a small window under the button, not a page. */
export function BellLink() {
  const n = useUnread()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const go = useNoteGo()
  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <div ref={box} className="relative">
      <button type="button" data-testid="bell" aria-haspopup="dialog" aria-expanded={open} aria-label={n ? `Notifications, ${n} new` : 'Notifications'} onClick={() => setOpen((v) => !v)} className={`relative grid h-9 w-9 place-items-center rounded-full ${open ? 'bg-sun text-ink-950' : 'hover:bg-ink-700'}`}>
        <Bell size={21} weight={n || open ? 'fill' : 'regular'} className={n && !open ? 'text-sun' : ''} />
        <BellBadge n={n} />
      </button>
      {open && (
        <div role="dialog" aria-label="Notifications" data-testid="notes-window" className="pop-in fixed right-3 top-[68px] z-[70] flex max-h-[min(560px,calc(100dvh-92px))] w-[400px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-sun/50 bg-ink-900 shadow-[0_24px_60px_-12px_rgba(0,0,0,.6)]">
          <NotificationsList go={(g) => { setOpen(false); go(g) }} onClose={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}

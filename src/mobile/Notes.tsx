// Phone: the Notifications page. Everything that used to pop up on the screen is here.
import { Bell } from '@phosphor-icons/react'
import { BellBadge, NotificationsList } from '../components/NotificationsList'
import { useUnread, type NoteGo } from '../notify'
import { Icon } from './icons'

export function PhoneNotes({ onClose, go }: { onClose: () => void; go: (g: NoteGo) => void }) {
  return (
    <div className="slide-in absolute inset-0 z-[88] overflow-y-auto bg-ink-900 px-4 pb-10 pt-12" role="dialog" aria-label="Notifications" data-testid="phone-notes">
      <div className="mb-4 flex items-center gap-2">
        <button type="button" onClick={onClose} aria-label="Back" className="-ml-2 grid h-9 w-9 place-items-center rounded-full text-fg-muted active:bg-ink-800"><Icon name="back" size={22} /></button>
        <h1 className="font-display text-[26px] font-bold leading-none">Notifications</h1>
      </div>
      <NotificationsList go={go} phone />
    </div>
  )
}

/** The bell, with the number of new notifications. */
export function NotifBell() {
  const n = useUnread()
  return (
    <button type="button" aria-label={n ? `Notifications, ${n} new` : 'Notifications'} data-testid="bell" onClick={() => window.dispatchEvent(new CustomEvent('vm-notes-open'))} className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-ink-800 active:scale-95">
      <Bell size={19} weight={n ? 'fill' : 'regular'} className={n ? 'text-sun' : 'text-fg-muted'} />
      <BellBadge n={n} />
    </button>
  )
}

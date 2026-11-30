// Phone: the notifications window. A small orange card over the page, not a full screen.
import { Bell } from '@phosphor-icons/react'
import { BellBadge, NotificationsList } from '../components/NotificationsList'
import { useUnread, type NoteGo } from '../notify'

export function PhoneNotes({ onClose, go }: { onClose: () => void; go: (g: NoteGo) => void }) {
  return (
    <div className="absolute inset-0 z-[88]" role="dialog" aria-label="Notifications" data-testid="phone-notes">
      <button type="button" aria-label="Close notifications" onClick={onClose} className="fade-in absolute inset-0 bg-ink-950/55" />
      <div className="pop-in absolute inset-x-3 top-[calc(env(safe-area-inset-top,0px)+56px)] flex max-h-[72%] flex-col overflow-hidden rounded-3xl border border-sun/50 bg-ink-900 shadow-[0_24px_60px_-12px_rgba(0,0,0,.7)]">
        <NotificationsList go={go} onClose={onClose} phone />
      </div>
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

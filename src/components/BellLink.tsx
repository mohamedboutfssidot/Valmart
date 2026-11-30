import { Link } from 'react-router-dom'
import { Bell } from '@phosphor-icons/react'
import { BellBadge } from './NotificationsList'
import { useUnread } from '../notify'

/** Web header bell, with the number of new notifications. */
export function BellLink({ studio = false }: { studio?: boolean }) {
  const n = useUnread()
  return (
    <Link to={studio ? '/studio/notifications' : '/app/notifications'} data-testid="bell" aria-label={n ? `Notifications, ${n} new` : 'Notifications'} className="relative grid h-9 w-9 place-items-center rounded-full hover:bg-ink-700">
      <Bell size={21} weight={n ? 'fill' : 'regular'} className={n ? 'text-sun' : ''} />
      <BellBadge n={n} />
    </Link>
  )
}

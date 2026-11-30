// Web: the Notifications page. Every alert of the platform lives here, nothing pops up on screen.
import { useNavigate } from 'react-router-dom'
import { useDemo } from '../../store'
import { NotificationsList } from '../../components/NotificationsList'
import type { NoteGo } from '../../notify'

export function useNoteGo() {
  const nav = useNavigate()
  const host = useDemo((s) => s.user?.isHost)
  return (g: NoteGo) => {
    if (g.kind === 'live') nav(g.room ? `/app/room/${g.room}?auto=1` : `/app/live/${g.streamId}`)
    else if (g.kind === 'golive') nav(`/studio/go-live?request=${g.id}`)
    else if (g.kind === 'requests') nav(host ? '/studio/requests' : '/app/requests')
    else nav('/app/group')
  }
}

export default function Notifications() {
  const go = useNoteGo()
  return (
    <div className="mx-auto max-w-[720px]">
      <h1 className="font-display text-3xl font-bold">Notifications</h1>
      <p className="mb-5 mt-1 text-sm text-fg-muted">Trip requests, reminders, your group and your lives. Everything is here, nothing pops up on screen.</p>
      <NotificationsList go={go} />
    </div>
  )
}

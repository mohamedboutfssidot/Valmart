import { matchPath, useLocation, useNavigate } from 'react-router-dom'
import { GroupDock } from './GroupDock'
import { liveHref } from './groupLive'

/** The group dock for the website: it knows which live the page is showing. */
export default function GroupDockWeb() {
  const { pathname } = useLocation()
  const nav = useNavigate()
  const live = matchPath('/app/live/:id', pathname)?.params.id
  const room = matchPath('/app/room/:code', pathname)?.params.code
  const hereId = live ?? (room ? `host-${room}` : null)
  return <GroupDock hereId={hereId} open={(id) => nav(liveHref(id))} />
}

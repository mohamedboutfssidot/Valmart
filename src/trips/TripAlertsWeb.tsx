import { useNavigate } from 'react-router-dom'
import { TripAlerts, type AlertGo } from './TripAlerts'

export default function TripAlertsWeb() {
  const nav = useNavigate()
  const go = (a: AlertGo) => {
    if (a.kind === 'live') nav(a.room ? `/app/room/${a.room}?auto=1` : a.streamId ? `/app/live/${a.streamId}` : '/app/requests')
    else if (a.kind === 'golive') nav(`/studio/go-live?request=${a.id}`)
    else nav('/app/requests')
  }
  return <TripAlerts go={go} />
}

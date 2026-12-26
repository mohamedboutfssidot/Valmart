// Phone: the host opens a private live for one request. Only the traveler (and the traveler's group) can see it.
import { useRef, useState } from 'react'
import { useDemo } from '../store'
import { CITIES } from '../data/mock'
import { PRIVATE_LIVE, createRoom } from '../rooms/api'
import { HostRoom } from '../rooms/screens'
import { useTripLive } from '../trips/tripLive'
import { placeOf } from '../trips/requestHelpers'
import { countdown, startsAt } from '../trips/schedule'
import { Icon } from './icons'

export function PhoneTripLive() {
  const id = useTripLive((s) => s.id)
  const close = useTripLive((s) => s.close)
  const user = useDemo((s) => s.user)
  const trip = useDemo((s) => s.requests.find((x) => x.id === id && x.acceptedBy === user?.name))
  const { startRequest, openSession, endSession } = useDemo()
  const [real, setReal] = useState<{ room: string; key: string; sid: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const t0 = useRef(0)
  if (!id || !trip) return null
  const city = CITIES.find((c) => c.id === trip.cityId) ?? CITIES[0]!
  const start = async () => {
    setBusy(true); setErr('')
    try {
      const made = await createRoom({ title: trip.title, city: city.name, country: city.country, category: PRIVATE_LIVE, host: user?.name || 'Host' })
      startRequest(trip.id, made.room)
      t0.current = Date.now()
      setReal({ room: made.room, key: made.keys.host, sid: openSession({ title: trip.title, cityId: trip.cityId, room: made.room }) })
    } catch (e) { setErr(e instanceof Error ? e.message : 'Could not start the live') }
    finally { setBusy(false) }
  }
  const leave = () => {
    if (real) endSession({ noReplay: true, id: real.sid, title: trip.title, cityId: trip.cityId, seconds: Math.round((Date.now() - t0.current) / 1000), peak: 0, gifts: 0, coins: 0 })
    setReal(null); close()
  }
  return (
    <div className="absolute inset-0 z-[56] overflow-y-auto bg-ink-900 px-4 pb-8 pt-12" role="dialog" aria-label="Live for a task" data-testid="phone-trip-live">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Task live</h1>
        {!real && <button type="button" onClick={close} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full border border-line active:scale-95"><Icon name="close" size={18} /></button>}
      </div>
      {real ? <HostRoom room={real.room} role="host" hostKey={real.key} hostMode="auto" category="Discovery" autoStart surface="mobile" onLeave={leave} /> : (
        <div className="flex flex-col gap-4">
          <div className="rounded-card border border-sun bg-ink-800 p-4">
            <p className="font-display text-lg font-bold">{trip.title}</p>
            <p className="text-sm text-fg-muted">{placeOf(trip)}{trip.date ? ` · ${countdown(startsAt(trip) - Date.now())}` : ''}</p>
            <p className="mt-3 text-sm">This live is private: only <b>{trip.byName}</b>{trip.party ? ' and the group' : ''} can see it. It is not listed for everyone. {trip.byName} is told as soon as you start.</p>
          </div>
          {err && <p role="alert" className="text-sm text-fg-muted">{err}</p>}
          <button type="button" disabled={busy} onClick={() => void start()} data-testid="phone-trip-start" className="rounded-full bg-sun py-4 font-display text-lg font-bold text-ink-950 active:bg-sun-soft disabled:opacity-50">{busy ? 'Starting…' : 'Start the live'}</button>
        </div>
      )}
    </div>
  )
}

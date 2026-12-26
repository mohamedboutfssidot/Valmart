import { useSearchParams } from 'react-router-dom'
import { RequestsView } from '../../trips/Requests'

export function AppRequests() {
  const [q] = useSearchParams()
  const preset = { cityId: q.get('city') ?? undefined, hostName: q.get('host') ?? undefined }
  return (
    <div className="flex max-w-[980px] flex-col gap-6">
      <header className="flex flex-col gap-1"><h1 className="text-2xl font-bold sm:text-[28px]">Requests</h1><p className="max-w-[60ch] text-fg-muted">Ask a host to do something live for you. Post it to the marketplace or send it to a host you follow, then chat privately with the one you choose.</p></header>
      <RequestsView side="ask" goLive="/studio/go-live" preset={preset} />
    </div>
  )
}

export function StudioRequests() {
  return (
    <div className="flex max-w-[980px] flex-col gap-6">
      <header className="flex flex-col gap-1"><h1 className="text-2xl font-bold sm:text-[28px]">Requests</h1><p className="max-w-[60ch] text-fg-muted">Tasks sent to you, and tasks posted on the marketplace. Chat privately with the person, accept, film it live, and get paid when it is done.</p></header>
      <RequestsView side="host" goLive="/studio/go-live" />
    </div>
  )
}

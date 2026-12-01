import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowsOutSimple, X } from '@phosphor-icons/react'
import { VideoSlot } from '../components/VideoSlot'
import { useRoom } from '../rooms/useRoom'
import { useThumb } from '../rooms/thumb'
import { getName } from '../rooms/api'
import { useMini } from '../miniLive'
import type { Stream } from '../data/mock'

/** The live inside the window: a real room keeps streaming (the window joins it), a scene keeps playing. */
function Feed({ stream, room }: { stream: Stream; room: string | null }) {
  const r = useRoom({ room: room ?? '', role: 'viewer', name: getName() })
  const still = useThumb(room ?? '')
  const joined = useRef(false)
  useEffect(() => { if (room && !joined.current) { joined.current = true; void r.join() } }, [room, r])
  return <VideoSlot stream={stream} mediaStream={room ? r.info.remote : undefined} still={room ? still : null} player sound audio soundButton={false} showLabel={false} className="aspect-video w-full !rounded-none" />
}

/** Small floating window: only the live video. Hover for expand and close. Click the video to go back. */
export function MiniLive() {
  const { stream, room, clear } = useMini()
  const { pathname } = useLocation()
  const nav = useNavigate()
  if (!stream) return null
  const back = room ? `/app/room/${room}?auto=1` : `/app/live/${stream.id}`
  if (pathname.startsWith(back.split('?')[0]!)) return null
  return (
    <div role="region" aria-label="Mini player" data-testid="mini-live" className="pop-in group fixed bottom-4 right-4 z-[65] w-[300px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl bg-black shadow-[0_18px_50px_rgba(0,0,0,.6)] ring-1 ring-white/15">
      <Feed key={`${stream.id}-${room}`} stream={stream} room={room} />
      <button type="button" onClick={() => nav(back)} aria-label={`Back to ${stream.title}`} className="absolute inset-0" />
      <div className="absolute right-1.5 top-1.5 flex gap-1.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
        <button type="button" onClick={() => nav(back)} aria-label="Expand" className="grid h-7 w-7 place-items-center rounded-full bg-ink-950/80 text-fg"><ArrowsOutSimple size={14} weight="bold" /></button>
        <button type="button" onClick={clear} aria-label="Close mini player" className="grid h-7 w-7 place-items-center rounded-full bg-ink-950/80 text-fg"><X size={14} weight="bold" /></button>
      </div>
    </div>
  )
}

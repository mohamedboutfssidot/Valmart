import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowsOutSimple, X } from '@phosphor-icons/react'
import { streamById, formatCount } from '../data/mock'
import { VideoSlot } from '../components/VideoSlot'
import { useMini } from '../miniLive'

/** Small floating video window: keep watching while you browse. Tap it to go back to the live. */
export function MiniLive() {
  const { id, clear } = useMini()
  const { pathname } = useLocation()
  const nav = useNavigate()
  const s = id ? streamById(id) : undefined
  if (!s || pathname === `/app/live/${s.id}`) return null
  return (
    <div role="region" aria-label="Mini player" data-testid="mini-live" className="pop-in fixed bottom-4 right-4 z-[65] w-[300px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-sun/60 bg-ink-900 shadow-[0_18px_50px_rgba(0,0,0,.6)]">
      <button type="button" onClick={() => nav(`/app/live/${s.id}`)} aria-label={`Back to ${s.title}`} className="relative block w-full">
        <VideoSlot stream={s} player sound audio soundButton={false} showLabel={false} className="aspect-video w-full" />
        <span className="absolute left-2 top-2 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">LIVE</span>
      </button>
      <div className="flex items-center gap-2 px-3 py-2">
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{s.title}</span><span className="block text-[11px] text-fg-muted">{formatCount(s.viewers)} watching</span></span>
        <button type="button" onClick={() => nav(`/app/live/${s.id}`)} aria-label="Expand" title="Expand" className="grid h-8 w-8 place-items-center rounded-full bg-sun text-ink-950"><ArrowsOutSimple size={16} weight="bold" /></button>
        <button type="button" onClick={clear} aria-label="Close mini player" title="Close" className="grid h-8 w-8 place-items-center rounded-full border border-line hover:bg-ink-700"><X size={15} /></button>
      </div>
    </div>
  )
}

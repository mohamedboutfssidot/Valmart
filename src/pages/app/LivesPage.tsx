import { useNavigate } from 'react-router-dom'
import { LivesFeed } from '../../live/LivesFeed'

/** The Lives page: one live at a time, full height. Arrow keys and the buttons move to the next one. */
export default function LivesPage() {
  const nav = useNavigate()
  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col gap-2 px-3 py-3" data-testid="lives-page">
      <LivesFeed surface="web" className="relative h-[calc(100dvh-132px)] min-h-[420px] rounded-[22px] ring-1 ring-line" onOpen={(id) => nav(`/app/live/${id}`)} />
      <p className="text-center text-xs text-fg-muted">Arrow up and down move between lives. Open the full live for chat, tools and gifts.</p>
    </div>
  )
}

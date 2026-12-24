import { useNavigate } from 'react-router-dom'
import { LivesFeed } from '../../live/LivesFeed'

/** The Lives page: one live at a time, in its own shape. Scroll, arrow keys or the buttons move to the next one. */
export default function LivesPage() {
  const nav = useNavigate()
  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col px-3 py-3" data-testid="lives-page">
      <LivesFeed surface="web" className="relative h-[calc(100dvh-200px)] min-h-[320px] lg:h-[calc(100dvh-132px)]" onOpen={(id) => nav(`/app/live/${id}`)} />
    </div>
  )
}

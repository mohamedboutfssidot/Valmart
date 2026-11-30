import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { DEMO_HOST } from '../data/demo'
import { useDemo } from '../store'

export const TOUR: { route: string; title: string; text: string; as?: 'host' }[] = [
  { route: '/', title: 'The public site', text: 'Visitors learn what Valmart is and can open three live previews without an account. Locals stream real walks, and anyone can join, talk to the host and vote on the route.' },
  { route: '/signin', title: 'One account for everything', text: 'People create an account or sign in. For this demo, the buttons at the bottom open ready-made accounts with sample history.' },
  { route: '/app', title: 'Discover', text: 'Inside the app there is no explaining, only content: picks based on interests, a map of live sessions and 25 categories in the left bar.', as: 'host' },
  { route: '/app/live/s2', title: 'The live room', text: 'Vote on the route, chat, send a gift, read live translation and save a moment.', as: 'host' },
  { route: '/studio', title: 'Studio, the host workspace', text: 'Studio is a separate workspace, opened from the left bar or the profile menu. Hosts get their overview, sessions, events, boosts and earnings here. On the phone, Studio has a bar of icons under the title, and an Overview with your balance curve, quick actions, key numbers and what is next.', as: 'host' },
  { route: '/studio/go-live', title: 'Go live', text: 'A host sets the title (with ideas), the starting point, a category from the full list, a cover and how the live is run. The page shows what viewers will see and the tools for the type. On the phone the same form is there, and the camera starts when you tap Start.', as: 'host' },
  { route: '/studio/earnings', title: 'Earnings', text: 'Gifts, paid events and boosts land in one ledger. Hosts pay nothing to join, only for visibility when they want it.', as: 'host' },
  { route: '/app/events/e1', title: 'Paid events', text: 'Scheduled walks with limited seats, sold as tickets and co-hosted by brands. Reserve a seat to see it in My trips.', as: 'host' },
  { route: '/app/group', title: 'Group', text: 'Create a group and choose how many people it is for, or join one with its code. Each account only sees its own group until it types a code. The leader picks a live and everyone gets a notification with a Join button. A floating player follows you across the app, and anyone can leave the live or come back.', as: 'host' },
  { route: '/app/group', title: 'Group chat', text: 'Messages, replies, reactions and gifts for the people of the group. Quick replies like "Ready!" save typing, and the leader can ask who is ready or call people back to the live.', as: 'host' },
  { route: '/app/requests', title: 'Trip requests', text: 'Ask for a walk with a date and a budget. Your requests sit in tabs (Your requests, Done, Cancelled, Open from others) with search. Reminders arrive at 24 hours, 1 hour and 15 minutes before, and a notification in your notifications window opens the live when the host starts.', as: 'host' },
  { route: '/studio/requests', title: 'Host inbox', text: 'Hosts get one list for hundreds of requests: tabs with counts, search, city and sort, rows grouped by day and an Up next strip. Open the live from a trip: it is private, only the traveler or the group sees it.', as: 'host' },
  { route: '/app', title: 'Notifications', text: 'Nothing pops up on the screen. Every alert is in one small orange window, opened with the bell in the header (a number shows what is new): trip reminders, group invitations, group messages and live links, each with a button to act. On the phone the bell is at the top right of every page.', as: 'host' },
  { route: '/app', title: 'Mini player', text: 'In a live page, tap the mini player button. The live keeps playing in a small window at the bottom right while you browse. Tap it to go back. Hosts can do the same during their own live: Browse the platform, then Return.', as: 'host' },
  { route: '/app?following=1', title: 'Following', text: 'Follow hosts and cities, see who is live now and tap Remind me on a scheduled live. On the phone, Following has three tabs: Hosts, Cities and Coming up.', as: 'host' },
  { route: '/app/settings', title: 'Two accounts, one click', text: 'Use Switch to host or Switch to viewer on your profile (also in the account menu) to try both sides: a viewer asks and watches, a host answers and goes live.', as: 'host' },
  { route: '/app/plan', title: 'Plan', text: 'Free watches in 720p. Plus adds 1080p and 10 Look here per live. Premium adds unlimited Look here, bigger groups and priority events. Switch the plan and open a live room to see the quality change.', as: 'host' },
]

export function TourButton({ className = '' }: { className?: string }) {
  const { tourOpen, tourDone, setTour } = useDemo()
  const nav = useNavigate()
  // once someone has taken the tour the button is gone (it comes back after "Reset demo")
  if (tourDone && !tourOpen) return null
  return (
    <button
      type="button"
      onClick={() => { setTour(!tourOpen, 0); if (!tourOpen) nav(TOUR[0].route) }}
      aria-pressed={tourOpen}
      className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${tourOpen ? 'border-sky bg-sky text-ink-950' : 'border-sky text-sky-soft hover:bg-ink-800'} ${className}`}
    >
      <span className="sm:hidden">Tour</span><span className="max-sm:hidden">Demo tour</span>
    </button>
  )
}

export function TourPanel() {
  const { tourOpen, tourStep, setTour, setStep, reset, user, signIn } = useDemo()
  const nav = useNavigate()
  const last = TOUR.length - 1

  const go = (n: number) => {
    const i = Math.min(last, Math.max(0, n))
    const target = TOUR[i]
    const cur = useDemo.getState().user
    if (target.as === 'host' && !cur?.isHost) signIn(DEMO_HOST)
    setStep(i)
    nav(target.route)
  }

  useEffect(() => {
    if (!tourOpen) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return
      if (e.key === 'ArrowRight') go(tourStep + 1)
      if (e.key === 'ArrowLeft') go(tourStep - 1)
      if (e.key === 'Escape') setTour(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!tourOpen) return null
  const s = TOUR[tourStep]

  return (
    <aside
      role="dialog"
      aria-label="Demo tour"
      className="pop-in fixed right-4 z-50 w-[360px] max-w-[calc(100vw-2rem)] rounded-card border border-sky bg-ink-900 p-4 shadow-2xl md:bottom-4"
      style={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-sky">Step {tourStep + 1} of {TOUR.length}</p>
        <button type="button" onClick={() => setTour(false)} aria-label="Close the tour" className="-mr-1 -mt-1 h-7 w-7 rounded-full text-lg leading-none text-fg-muted hover:bg-ink-700 hover:text-fg">×</button>
      </div>
      <h2 className="mt-1 font-display text-lg font-bold leading-tight">{s.title}</h2>
      <p className="mt-1.5 text-[15px] text-fg-muted">{s.text}</p>
      <div className="mt-3 flex h-1 gap-1" aria-hidden="true">
        {TOUR.map((_, i) => <span key={i} className="h-full flex-1 rounded-full" style={{ background: i <= tourStep ? 'var(--sky)' : 'var(--ink-700)' }} />)}
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button type="button" onClick={() => { reset(); nav(TOUR[0].route) }} className="text-sm text-fg-muted hover:text-fg hover:underline">
          Reset demo{user ? ' and sign out' : ''}
        </button>
        <div className="flex gap-2">
          <button type="button" disabled={tourStep === 0} onClick={() => go(tourStep - 1)} className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold hover:bg-ink-700 disabled:opacity-40">Back</button>
          {tourStep === last ? (
            <button type="button" onClick={() => setTour(false)} className="rounded-full bg-sun px-5 py-1.5 font-display text-sm font-bold text-ink-950 hover:bg-sun-soft">Finish</button>
          ) : (
            <button type="button" onClick={() => go(tourStep + 1)} className="rounded-full bg-sky px-5 py-1.5 font-display text-sm font-bold text-ink-950 hover:bg-sky-soft">Next</button>
          )}
        </div>
      </div>
    </aside>
  )
}

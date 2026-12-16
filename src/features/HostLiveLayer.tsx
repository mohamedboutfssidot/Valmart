// Keeps your live running while you browse. Full screen when open, a "Return to live" bar when minimized.
import { useEffect } from 'react'
import { CaretDown, Broadcast } from '@phosphor-icons/react'
import { useDemo } from '../store'
import { useHostLive } from '../hostLive'
import { HostRoom } from '../rooms/screens'
import { Logo } from '../components/ui'

export function HostLiveLayer({ surface }: { surface: 'web' | 'mobile' }) {
  const { active, minimized, minimize, restore, end } = useHostLive()
  const user = useDemo((s) => s.user)
  const endSession = useDemo((s) => s.endSession)
  const sessions = useDemo((s) => s.sessions)
  useEffect(() => { if (!user && active) end() }, [user, active, end])
  if (!active || active.surface !== surface) return null
  const web = surface === 'web'
  const leave = () => {
    const at = sessions.find((x) => x.id === active.sid)?.at ?? Date.now()
    endSession({ id: active.sid, title: active.title, cityId: active.cityId, category: active.category, place: active.place, noReplay: active.trip, seconds: Math.round((Date.now() - at) / 1000), peak: 0, gifts: 0, coins: 0 })
    end()
  }
  return (
    <>
      <div className={`${web ? 'fixed' : 'absolute'} inset-0 z-[75] overflow-y-auto bg-ink-900 text-fg ${minimized ? 'invisible pointer-events-none' : ''}`} aria-hidden={minimized} data-testid="host-live-layer">
        <div className={`mx-auto flex w-full max-w-[980px] xl:max-w-[1500px] flex-col gap-4 ${web ? 'p-4 sm:p-6' : 'px-4 pb-8 pt-12'}`}>
          <header className="flex items-center gap-3">
            <button type="button" onClick={minimize} data-testid="host-minimize" className="flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-ink-800 px-3.5 py-2 text-sm font-semibold active:scale-95"><CaretDown size={16} weight="bold" aria-hidden="true" />Browse the {web ? 'platform' : 'app'}</button>
            <Logo className="hidden h-6 shrink-0 sm:block" />
            <div className="min-w-0 border-l border-line pl-3"><h1 className="truncate font-display text-lg font-bold">{active.title}</h1><p className="truncate text-xs text-fg-muted">{active.place} · you are live in “Live now”.</p></div>
          </header>
          <HostRoom room={active.room} role={active.team ? 'control' : 'host'} hostKey={active.key} hostMode={active.hostMode === 'manual' ? 'manual' : 'auto'} category={active.category} keepCover={active.keepCover} autoStart={!active.team} surface={surface} onLeave={leave} />
        </div>
      </div>
      {minimized && (
        <button type="button" onClick={restore} data-testid="host-return" className={`${web ? 'fixed bottom-4 left-1/2 w-[min(440px,calc(100vw-2rem))] -translate-x-1/2' : 'absolute inset-x-3 bottom-3'} z-[76] flex items-center gap-3 rounded-full border border-red-500/60 bg-ink-800/95 px-4 py-2.5 text-left shadow-[0_12px_30px_rgba(0,0,0,.5)] backdrop-blur active:scale-[.98]`}>
          <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red-600 text-white"><Broadcast size={18} weight="fill" /><span className="absolute inset-0 animate-ping rounded-full bg-red-600/40" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block text-xs font-bold text-red-400">You are live</span><span className="block truncate text-sm font-semibold">{active.title}</span></span>
          <span className="shrink-0 rounded-full bg-sun px-3.5 py-1.5 text-sm font-bold text-ink-950">Return</span>
        </button>
      )}
    </>
  )
}

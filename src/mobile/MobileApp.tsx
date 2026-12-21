import { useEffect, useRef, useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { PICK_EVENT } from './GroupFab'
import { useDemo } from '../store'
import { Logo } from '../components/ui'
import { Watch } from './Watch'
import { Events, Hub } from './Hub'
import { GroupFab } from './GroupFab'
import { GroupDock } from '../features/GroupDock'
import { TripAlerts } from '../trips/TripAlerts'
import { useHostLive } from '../hostLive'
import { X } from '@phosphor-icons/react'
import { HostLiveLayer } from '../features/HostLiveLayer'
import { useGroup } from '../groupStore'
import { CategoriesTab } from './Categories'
import '../mobile-extra.css'
import '../pro.css'
import { STREAMS, streamById, type Stream } from '../data/mock'
import { liveStream } from '../rooms/LiveNow'
import { BackCtx, Explore } from './Screens'
import { Me } from './Settings'
import { StudioTab, openStudioSection } from './Studio'
import { usePrefs } from './prefs'
import { Icon } from './icons'
import { AuthScreen, Splash, TrialSheet } from './Onboarding'
import { MobileRooms } from './Rooms'
import { PhoneTripLive } from './TripLive'
import { PhoneNotes } from './Notes'
import { LivesFeed } from '../live/LivesFeed'
import type { NoteGo } from '../notify'

type Tab = 'explore' | 'categories' | 'events' | 'hub' | 'studio' | 'me'

export default function MobileApp() {
  return <MemoryRouter><PhoneApp /></MemoryRouter>
}

function PhoneApp() {
  const user = useDemo((s) => s.user)
  const isPremium = useDemo((s) => s.isPremium)
  const [flow, setFlow] = useState<'splash' | 'onboard' | 'auth'>(user ? 'auth' : 'splash')
  const [offer, setOffer] = useState(false)
  const [offered, setOffered] = useState(false)
  useEffect(() => {
    if (!user || user.demo || isPremium || offered) return
    const t = window.setTimeout(() => { setOffer(true); setOffered(true) }, 2500)
    return () => window.clearTimeout(t)
  }, [user, isPremium, offered])
  const [rooms, setRooms] = useState(false)
  const [lives, setLives] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  useEffect(() => { const h = () => setNotesOpen(true); window.addEventListener('vm-notes-open', h); return () => window.removeEventListener('vm-notes-open', h) }, [])
  const [roomCode, setRoomCode] = useState<string | undefined>()
  const [tab, setTab] = useState<Tab>('explore')
  const [watching, setWatching] = useState<string | null>(null)
  const [mini, setMini] = useState(false)
  const [tabKey, setTabKey] = useState(0)
  const watch = (id: string) => setWatching(id)
  const [liveRoom, setLiveRoom] = useState<{ code: string; stream: Stream } | null>(null)
  // where a notification takes you
  const goNote = (a: NoteGo) => {
    setNotesOpen(false)
    if (a.kind === 'live') { setRooms(false); if (a.room) setLiveRoom({ code: a.room, stream: liveStream({ room: a.room, title: useGroup.getState().group?.liveTitle || 'Live', category: 'Discovery', host: 'Host', city: '', country: '', viewers: 1, at: Date.now() }) }); else if (a.streamId) { setLiveRoom(null); watch(a.streamId) } }
    else if (a.kind === 'golive' || (a.kind === 'requests' && user?.isHost)) { setTab('studio'); openStudioSection('requests') }
    else { setTab('hub'); window.setTimeout(() => window.dispatchEvent(new CustomEvent('vm-hub-open', { detail: a.kind === 'group' ? 'group' : 'requests' })), 60) }
  }
  const stream = liveRoom ? liveRoom.stream : watching ? streamById(watching) ?? STREAMS[0] : null

  useEffect(() => { setMini(false) }, [stream?.id])
  // the tab bar always works: it closes whatever is open on top, and a live you watch shrinks to a small window
  const goTab = (k: Tab) => {
    setNotesOpen(false); setRooms(false); setOffer(false); setLives(false)
    const hl = useHostLive.getState(); if (hl.active && !hl.minimized) hl.minimize()
    if (stream && !mini) { setWatching(null); setLiveRoom(null) } // a live you did not shrink ends when you leave it
    if (k === tab) setTabKey((n) => n + 1)
    setTab(k)
  }

  type TabDef = [Tab, string, Parameters<typeof Icon>[0]['name']]
  const tabs: TabDef[] = [
    ['explore', 'Explore', 'live'], ['categories', 'Categories', 'target'],
    ...(user?.isHost ? [['studio', 'Studio', 'studio'] as TabDef] : []),
    ['hub', 'More', 'trips'], ['me', 'Profile', 'me'],
  ]
  const current = tabs.some(([k]) => k === tab) ? tab : 'explore'
  const idx = tabs.findIndex(([k]) => k === current)
  const prev = useRef(idx)
  const dir = idx === prev.current ? 'fade-in' : idx > prev.current ? 'tab-from-right' : 'tab-from-left'
  useEffect(() => { prev.current = idx }, [idx])
  const reduce = usePrefs((st) => st.p.reduceMotion)

  return (
    <div className="yt vm-phone flex min-h-[100dvh] items-center justify-center gap-14 bg-[color:var(--stage)] sm:p-4">
      <aside className="hidden max-w-[300px] flex-col gap-3 lg:flex">
        <Logo className="h-8" />
        <h1 className="font-display text-3xl font-bold leading-tight">Valmart mobile</h1>
        <p className="text-fg-muted">The phone version of the prototype. Swipe up and down in Live, open the side buttons for chat, gifts and the route vote.</p>
        <p className="text-sm text-fg-muted">On the sign-in screen you can create an account or use the Nadia (viewer) and Léa (host) demo accounts. Everything is sample data.</p>
      </aside>
      <div className={`${reduce ? 'rm ' : ''}relative isolate flex h-[100vh] h-[100dvh] w-full flex-col overflow-hidden bg-ink-900 text-fg sm:h-[844px] sm:max-h-[calc(100dvh-32px)] sm:w-[390px] sm:rounded-[46px] sm:border-[10px] sm:border-ink-950 sm:shadow-[0_30px_80px_rgba(10,27,45,.35)]`}>
        <div className="pointer-events-none absolute left-1/2 top-2 z-[60] hidden h-6 w-24 -translate-x-1/2 rounded-full bg-black sm:block" />
        <div className="relative min-h-0 flex-1">
          {!user ? (
            flow === 'splash' ? <Splash onDone={() => setFlow('auth')} />
              : <AuthScreen onBack={() => setFlow('splash')} />
          ) : (
            <BackCtx.Provider value={current === 'explore' ? null : () => setTab('explore')}><div key={`${current}-${tabKey}`} className={`${dir} absolute inset-0`}>
              {current === 'explore' && <Explore onWatch={watch} onRooms={() => { setRoomCode(undefined); setRooms(true) }} onLive={(l) => { setLiveRoom({ code: l.room, stream: liveStream(l) }) }} />}
              {current === 'categories' && <CategoriesTab onPick={() => setTab('explore')} />}
              {current === 'events' && <Events />}
              {current === 'hub' && <Hub onStudio={() => setTab('studio')} onWatch={watch} onPick={() => { setTab('explore'); window.setTimeout(() => window.dispatchEvent(new CustomEvent(PICK_EVENT)), 80) }} />}
              {current === 'studio' && <StudioTab />}
              {current === 'me' && <Me onTrial={() => setOffer(true)} onRooms={() => { setRoomCode(undefined); setRooms(true) }} />}
            </div></BackCtx.Provider>
          )}
          {user && stream && (
            <div className={mini ? 'absolute bottom-3 right-3 z-[70] h-[99px] w-[176px] overflow-hidden rounded-2xl shadow-[0_14px_40px_rgba(0,0,0,.6)] ring-2 ring-sun' : 'absolute inset-0 z-30'} data-testid={mini ? 'm-mini-window' : undefined}>
              <div className="pointer-events-none absolute inset-0" style={mini ? undefined : { pointerEvents: 'auto' }}>
                <Watch key={liveRoom ? liveRoom.code : stream.id} stream={stream} room={liveRoom?.code} onClose={() => { setWatching(null); setLiveRoom(null) }} onSwitch={(id) => { setLiveRoom(null); watch(id) }} onTrial={() => setOffer(true)} onMini={() => setMini(true)} pure={mini} onRequest={() => { setWatching(null); setTab('hub'); window.setTimeout(() => window.dispatchEvent(new CustomEvent('vm-hub-open', { detail: 'requests' })), 80) }} />
              </div>
              {mini && (<>
                <button type="button" onClick={() => setMini(false)} aria-label="Expand the live" data-testid="m-mini-expand" className="absolute inset-0 z-10" />
                <button type="button" onClick={() => { setWatching(null); setLiveRoom(null); setMini(false) }} aria-label="Close the mini player" data-testid="m-mini-close" className="absolute right-1.5 top-1.5 z-20 grid h-7 w-7 place-items-center rounded-full bg-ink-950/80 text-fg active:scale-90"><X size={14} weight="bold" /></button>
              </>)}
            </div>
          )}
          {user && current === 'explore' && !stream && !lives && !rooms && (
            <button type="button" onClick={() => setLives(true)} data-testid="m-lives" className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-pill bg-sky px-5 py-3 text-[14px] font-bold text-ink-950 shadow-[0_10px_30px_rgba(0,0,0,.45)] active:scale-95"><Icon name="live" size={18} />Lives</button>
          )}
          {user && lives && <LivesFeed surface="phone" className="absolute inset-0 z-[35]" onClose={() => setLives(false)} onOpen={(id) => { setLives(false); setLiveRoom(null); watch(id) }} />}
          {user && <GroupFab go={watch} cur={watching} browse={() => setWatching(null)} />}
          {user && <TripAlerts />}
          {user && <HostLiveLayer surface="mobile" />}
          {user && notesOpen && <PhoneNotes onClose={() => setNotesOpen(false)} go={goNote} />}
          {user && <GroupDock mobile bottom={mini ? 130 : stream ? 18 : 12} hereId={liveRoom ? `host-${liveRoom.code}` : watching} open={(id) => { setRooms(false); if (id.startsWith('host-')) setLiveRoom({ code: id.slice(5), stream: liveStream({ room: id.slice(5), title: useGroup.getState().group?.liveTitle || 'Live', category: 'Discovery', host: 'Host', city: '', country: '', viewers: 1, at: Date.now() }) }); else { setLiveRoom(null); watch(id) } }} />}
          {user && offer && <TrialSheet onClose={() => setOffer(false)} />}
          {user && <PhoneTripLive />}
          {user && rooms && <MobileRooms key={roomCode ?? 'entry'} initialRoom={roomCode} onClose={() => setRooms(false)} onOpenLive={(l) => { setRooms(false); setLiveRoom({ code: l.room, stream: liveStream(l) }) }} />}
        </div>
        {user && (
          <nav className="relative z-50 shrink-0 border-t border-line bg-ink-800/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur" aria-label="Main">
            <div className="relative flex">
              <span className="absolute top-0 h-[3px] rounded-b-full bg-sky transition-transform duration-200" style={{ width: `${100 / tabs.length}%`, transform: `translateX(${idx * 100}%)` }}><span className="mx-auto block h-full w-7 rounded-b-full bg-sky" /></span>
              {tabs.map(([k, label, icon]) => (
                <button key={k} type="button" data-tab={k} onClick={() => goTab(k)} aria-current={current === k ? 'page' : undefined} aria-label={label} className={`flex flex-1 flex-col items-center gap-1 pb-2 pt-3 transition-colors duration-300 active:scale-90 ${current === k ? 'text-sky' : 'text-fg-muted'}`}>
                  <Icon name={icon} size={22} />
                  <span className={`text-[10.5px] font-semibold leading-none transition-all duration-300 ${current === k ? 'opacity-100' : 'opacity-60'}`}>{label}</span>
                </button>
              ))}
            </div>
          </nav>
        )}
      </div>
    </div>
  )
}

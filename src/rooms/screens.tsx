// The real-room screens: viewer, host (solo or control room) and camera. Router-free.
import { useEffect, useRef, useState } from 'react'
import { CameraRotate, CaretDoubleRight, Eye, Pause, PauseCircle, Play, Stop, UsersThree, Lightning, ChatsCircle, MagicWand, ShareNetwork, ArrowsOut, ArrowsIn, SidebarSimple, ChartLineUp, CurrencyDollar, Timer, Users } from '@phosphor-icons/react'
import type { Category } from '../data/mock'
import { LiveBadge, Logo } from '../components/ui'
import { Landscape } from '../mobile/Landscape'
import { VideoSlot } from '../components/VideoSlot'
import { ChatPanel } from '../components/ChatPanel'
import { PaidToast, paidCount, paidTotal } from '../live/paid'
import { useToolEngine } from '../live/useToolEngine'
import { useMode } from '../live/store'
import { PinLayer, ToolCard, VideoEffects } from '../live/ui'
import { ToolBuilder, ToolLauncher } from '../live/host'
import { LookPanel, previewFilter } from '../live/LookPanel'
import { parsePaid, usd } from '../live/paid'
import { useOverlay } from '../live/overlay/templates'
import { isDefaultEdit, useEdit } from '../live/edit/adjust'
import { useDelay } from '../live/delay'
import { HostModePicker, OneButton, WalkingSwitch, useSuggestion, type HostMode } from '../live/director'
import { useResultVoice, useVoice, VoiceBadge, VoiceToggle } from '../live/tts'
import { getKeys, getName, links, pushThumb, saveName, type Created } from './api'
import { useThumb, useThumbPublisher } from './thumb'
import { useRoom, type RoomApi } from './useRoom'
import type { RoomRole } from './types'
import { ErrorLine, Qr, VideoNotice, askMotion, field, ghost, primary, roomStream, useCopy, useMotionWalking, useWakeLock } from './parts'
import type { ToolDef } from '../live/tools'

const ibtn = 'grid h-9 w-9 place-items-center rounded-full border border-line bg-ink-800 text-fg transition active:scale-90 hover:border-sky'
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

function useSeconds(on: boolean) {
  const [s, setS] = useState(0)
  useEffect(() => { if (!on) return; const t = window.setInterval(() => setS((n) => n + 1), 1000); return () => window.clearInterval(t) }, [on])
  return s
}

/* ---------------- viewer ---------------- */
export function ViewerRoom({ room, role = 'viewer', auto = false, surface, onLeave }: { room: string; role?: 'viewer' | 'moderator'; auto?: boolean; surface: 'web' | 'mobile'; onLeave: () => void }) {
  const [name, setName] = useState(getName)
  const r = useRoom({ room, role, name })
  const started = useRef(false)
  const still = useThumb(room)
  // coming from the list of lives: the tap on the card already counts as the tap browsers need, so join at once
  useEffect(() => { if (auto && !started.current) { started.current = true; void r.join() } }, [auto, r])
  if (r.phase !== 'in') {
    return (
      <div className="mx-auto flex w-full max-w-[460px] flex-col gap-4 rounded-card border border-line bg-ink-800 p-5" aria-label="Join">
        {still && <img src={still} alt="Preview of the live" className="aspect-video w-full rounded-xl object-cover" data-testid="live-preview" />}
        <p className="text-[11px] font-bold uppercase tracking-wider text-sun-soft">{auto && r.phase !== 'error' ? 'Joining the live…' : 'Live room'}</p>
        <h1 className="font-display text-3xl font-bold tracking-wider" data-testid="room-code">{room}</h1>
        <p className="text-sm text-fg-muted">You will see the host’s video and hear them. You can chat and use the live tools.</p>
        <input aria-label="Your name" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} className={field} />
        <button type="button" disabled={r.phase === 'joining'} onClick={() => { saveName(name); void r.join() }} className={primary}>{r.phase === 'joining' ? 'Connecting…' : 'Join the live'}</button>
        <ErrorLine text={r.error} />
        <button type="button" onClick={onLeave} className={ghost}>Back</button>
      </div>
    )
  }
  return <ViewerLive r={r} room={room} surface={surface} name={name} onLeave={() => { r.leave(); onLeave() }} />
}

function ViewerLive({ r, room, surface, name, onLeave }: { r: RoomApi; room: string; surface: 'web' | 'mobile'; name: string; onLeave: () => void }) {
  const [mode] = useMode(surface)
  const eng = useToolEngine({ seedKey: room, category: 'Discovery', role: 'viewer', mode, net: r.net, simAudience: false })
  const [sound, setSound] = useState(true)
  const wide = surface === 'web'
  return (
    <div className={wide ? 'grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]' : 'flex flex-col gap-3'}>
      <div className="flex min-w-0 flex-col gap-3">
        {r.info.meta && (
          <div className="flex flex-col gap-0.5" data-testid="live-title">
            <h1 className="font-display text-xl font-bold leading-tight">{r.info.meta.title}</h1>
            <p className="text-sm text-fg-muted">{[r.info.meta.host, [r.info.meta.city, r.info.meta.country].filter(Boolean).join(', '), r.info.meta.category].filter(Boolean).join(' · ')}</p>
          </div>
        )}
        <VideoSlot stream={roomStream(room)} mediaStream={r.info.remote} sound={sound} showLabel={false} className="rounded-[20px] ring-1 ring-line">
          <div className="absolute left-3 top-3 z-10 flex items-center gap-2">
            <LiveBadge viewers={String(Math.max(r.info.viewers, 1))} />
            <span className="max-w-[60%] truncate rounded-full bg-ink-950/75 px-2.5 py-1 text-xs font-semibold backdrop-blur" data-testid="viewer-room">{r.info.meta?.host || room}</span>
          </div>
          <VideoEffects e={eng} />
          <PaidToast msgs={r.chat} />
          <PinLayer e={eng} armed={eng.pinArmed} />
          <VideoNotice info={r.info} role="viewer" code={room} />
        </VideoSlot>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={sound} onClick={() => setSound((v) => !v)} className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold ${sound ? 'border-line hover:border-sky' : 'border-sun'}`}>{sound ? 'Sound on' : 'Sound off'}</button>
          <button type="button" onClick={onLeave} className="ml-auto rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold hover:border-sun">Leave</button>
        </div>
        <ToolCard e={eng} />
      </div>
      <ChatPanel msgs={r.chat} selfName={name} onSend={r.sendChat} locked={eng.chatLock} paid className={wide ? 'h-[520px] lg:sticky lg:top-6' : 'h-[340px] shrink-0'} />
    </div>
  )
}

/* ---------------- host: solo or control room ---------------- */
export function HostRoom({ room, role, hostKey, hostMode, category, surface, autoStart = false, keepCover = false, onLeave }: {
  keepCover?: boolean
  room: string; role: 'host' | 'control'; hostKey: string; hostMode: HostMode; category: Category; surface: 'web' | 'mobile'; autoStart?: boolean; onLeave: () => void
}) {
  const r = useRoom({ room, role, key: hostKey, name: role === 'host' ? 'Host' : 'Control room' })
  const [keys, setKeys] = useState<Created['keys'] | null>(null)
  const [err, setErr] = useState('')
  const [camErr, setCamErr] = useState('')
  const [starting, setStarting] = useState(false)
  const team = role === 'control'
  const l = links(room, keys ?? undefined)

  useEffect(() => {
    if (!team) return
    getKeys(room, role, hostKey).then((k) => setKeys(k.keys)).catch((e) => setErr(e instanceof Error ? e.message : 'Could not get the invite links'))
  }, [team, room, role, hostKey])

  const start = async () => {
    if (!team) void askMotion()
    setStarting(true); setErr('')
    try {
      await r.join()
      if (!team) await r.publish({ video: true, audio: true })
    } catch (e) { setCamErr(e instanceof Error ? e.message : 'Could not start') }
    finally { setStarting(false) }
  }
  // coming from the "Go live" form: that tap already is the user's go-ahead, so start the camera and microphone at once
  const started = useRef(false)
  useEffect(() => { if (autoStart && !team && !started.current) { started.current = true; void start() } })
  useThumbPublisher(room, team || keepCover ? null : r.info.local, (d) => void pushThumb(room, hostKey, d))
  const retryCam = async () => {
    setCamErr('')
    try { await r.publish({ video: true, audio: true }) } catch (e) { setCamErr(e instanceof Error ? e.message : 'Could not start the camera') }
  }

  if (r.phase !== 'in') {
    return (
      <div className="mx-auto flex w-full max-w-[520px] flex-col gap-4 rounded-card border border-line bg-ink-800 p-5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sun-soft">{team ? 'Control room' : 'Your live'}</p>
        <h1 className="font-display text-3xl font-bold tracking-wider" data-testid="room-code">{room}</h1>
        <p className="text-sm text-fg-muted">{team ? 'You run the tools and the chat from here. Someone else films with a phone.' : 'Your phone or computer camera and microphone will start when you tap the button. Allow them when your browser asks.'}</p>
        <button type="button" disabled={starting || r.phase === 'joining'} onClick={start} className={primary} data-testid="go-live">{starting || r.phase === 'joining' ? 'Starting…' : team ? 'Open the control room' : 'Go live'}</button>
        <ErrorLine text={r.error || err} />
        <button type="button" onClick={onLeave} className={ghost}>Back</button>
      </div>
    )
  }
  return <HostLive r={r} room={room} role={role} hostMode={hostMode} category={category} surface={surface} links={l} keysReady={!!keys} team={team} keysError={err} camError={camErr} onRetryCamera={retryCam} onEnd={() => { r.leave(); onLeave() }} />
}

function HostLive({ r, room, role, hostMode: initial, category, surface, links: l, keysReady, team, keysError, camError, onRetryCamera, onEnd }: {
  r: RoomApi; room: string; role: RoomRole; hostMode: HostMode; category: Category; surface: 'web' | 'mobile'
  links: ReturnType<typeof links>; keysReady: boolean; team: boolean; keysError: string; camError: string; onRetryCamera: () => void; onEnd: () => void
}) {
  const [mode] = useMode(surface)
  const [crowd, setCrowd] = useState(false)
  const eng = useToolEngine({ seedKey: room, category, role: 'host', mode, net: r.net, simAudience: crowd })
  const [auto, setAuto] = useState(initial === 'auto')
  const [walkManual, setWalkManual] = useState(false)
  const motion = useMotionWalking(!team)
  const walking = walkManual || motion
  const [pending, setPending] = useState<ToolDef | null>(null)
  useWakeLock(!team)
  const [more, setMore] = useState(false)
  const [tab, setTab] = useState<'tools' | 'look' | 'stats' | 'chat' | 'invite'>(team && !r.info.people.some((p) => p.role === 'camera') ? 'invite' : 'tools')
  const [building, setBuilding] = useState(false)
  const [full, setFull] = useState(false)
  const [panel, setPanel] = useState(true)
  const fsRef = useRef<HTMLDivElement>(null)
  const screenFs = useRef(surface === 'web')
  const viewersNow = r.info.viewers
  const [hist, setHist] = useState<number[]>([])
  useEffect(() => { const t = window.setInterval(() => setHist((h) => [...h.slice(-59), viewersRef.current]), 5000); return () => window.clearInterval(t) }, [])
  const viewersRef = useRef(viewersNow); viewersRef.current = viewersNow
  const [paused, setPaused] = useState(false)
  const hostVoice = useVoice((v) => v.host)
  useResultVoice(eng, hostVoice)
  const sug = useSuggestion(eng, !team && auto, walking)
  const secs = useSeconds(true)
  const [copied, copy] = useCopy()
  const feed = team ? r.info.remote : r.info.local
  const camHere = r.info.people.some((p) => p.role === 'camera')
  const wide = surface === 'web'

  // the picture is drawn onto the published video only when something needs drawing
  const ovOn = useOverlay((o) => o.on), ovZones = useOverlay((o) => o.zones.length), ovSlate = useOverlay((o) => o.slate)
  const edit = useEdit((e) => e.edit)
  const panic = useDelay((d) => d.panic)
  const pf = team ? undefined : ({ ['--pf' as string]: previewFilter(edit.color) } as React.CSSProperties)
  const needs = ovOn || ovZones > 0 || panic || !!ovSlate || !isDefaultEdit(edit)
  useEffect(() => { void r.setOverlay?.(needs); const t = needs ? window.setTimeout(() => void r.setOverlay?.(true), 1500) : 0; return () => window.clearTimeout(t) }, [needs]) // eslint-disable-line react-hooks/exhaustive-deps

  // full screen: the live fills the screen, the controls float over it
  useEffect(() => {
    if (!full) return
    const el = fsRef.current
    try { if (el && screenFs.current && !document.fullscreenElement) void el.requestFullscreen?.().catch(() => undefined) } catch { /* blocked: the overlay still fills the window */ }
    const onChange = () => { if (!document.fullscreenElement && screenFs.current) setFull(false) }
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setFull(false) }
    document.addEventListener('fullscreenchange', onChange); window.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('fullscreenchange', onChange); window.removeEventListener('keydown', onKey); try { if (document.fullscreenElement) void document.exitFullscreen() } catch { /* ignore */ } }
  }, [full])
  useEffect(() => { if (!full && wide && tab === 'chat') setTab('tools') }, [full, tab])
  useEffect(() => {
    if (!full || wide) return
    const layer = document.querySelector<HTMLElement>('[data-testid=host-live-layer]')
    if (!layer) return
    layer.scrollTo(0, 0); const o = layer.style.overflow; layer.style.overflow = 'hidden'
    return () => { layer.style.overflow = o }
  }, [full, wide])

  const pane = (
        <div key={tab} className="pane-in flex flex-col gap-3" role="tabpanel">
          {tab === 'tools' && (
            <>
              {!team && (
                <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-fg-muted">Mode</span>
                  {([['auto', 'Solo, automatic'], ['manual', 'Solo, manual']] as const).map(([m, label]) => (
                    <button key={m} type="button" aria-pressed={(auto ? 'auto' : 'manual') === m} onClick={() => setAuto(m === 'auto')} className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-200 active:scale-95 ${(auto ? 'auto' : 'manual') === m ? 'border-sun bg-sun text-ink-950' : 'border-line hover:border-sky'}`}>{label}</button>
                  ))}
                </div>
              )}
              <ToolCard e={eng} variant="host" className="tg-host" />
              {!team && auto && (
                <section className="flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-4" aria-label="One button">
                  <OneButton s={sug} e={eng} />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <WalkingSwitch on={walkManual} onChange={setWalkManual} />
                    <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} className="rounded-full border border-line px-3.5 py-1.5 text-[13px] font-semibold hover:border-sky">{more ? 'Hide' : 'More'} tools</button>
                  </div>
                </section>
              )}
              {walking && !team && <p className="rounded-xl border border-sun px-3.5 py-2 text-sm" data-testid="walking-note">You are moving fast. Tools wait until you slow down{motion ? ' (detected by your phone)' : ''}.</p>}
              {pending && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-sun bg-ink-800 px-3.5 py-2.5 text-sm" role="alert" data-testid="walk-confirm">
                  <span className="min-w-0 flex-1">You are moving. Launch “{pending.name}” anyway?</span>
                  <button type="button" onClick={() => { eng.launch(pending); setPending(null) }} className="rounded-full bg-sun px-3.5 py-1.5 font-bold text-ink-950">Launch</button>
                  <button type="button" onClick={() => setPending(null)} className={ghost}>Not now</button>
                </div>
              )}
              {(team || !auto || more) && <ToolLauncher e={{ ...eng, launch: (d: ToolDef) => (walking && !team ? setPending(d) : eng.launch(d)) }} category={category} manageHref="#/studio/tools" onBuild={() => setBuilding(true)} compact={!wide} />}
            </>
          )}
          {tab === 'look' && (!team ? <LookPanel stream={r.info.local} /> : <p className="rounded-card border border-line bg-ink-800 p-4 text-sm text-fg-muted">The camera person controls the picture. Graphics and clips are for the host on the phone.</p>)}
          {tab === 'stats' && <StatsPanel r={r} secs={secs} hist={hist} />}
          {tab === 'chat' && <ChatPanel msgs={r.chat} selfName={team ? 'Control room' : 'Host'} onSend={r.sendChat} placeholder="Reply to the room" className="h-[60vh]" />}
          {tab === 'invite' && <InvitePanel l={l} room={room} team={team && keysReady} camHere={camHere} copied={copied} copy={copy} error={keysError} />}
        </div>
  )
  const builder = building && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/70 p-4" role="dialog" aria-label="Tool builder" aria-modal="true">
          <button type="button" aria-label="Close" onClick={() => setBuilding(false)} className="fixed inset-0 cursor-default" />
          <div className="pop-in relative my-auto w-full max-w-[560px] rounded-card border border-line bg-ink-800 p-5">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-xl font-bold">Tool builder</h2><button type="button" onClick={() => setBuilding(false)} className={ghost}>Close</button></div>
            <ToolBuilder category={category} onDone={() => setBuilding(false)} onLaunch={eng.launch} />
          </div>
        </div>
  )

  if (full) {
    const inner = (
      <div ref={fsRef} style={pf} className={`${wide ? 'fixed' : 'absolute'} inset-0 z-[60] overflow-hidden bg-black text-fg [&_video]:[filter:var(--pf)]`} data-testid="host-full">
        <VideoSlot stream={roomStream(room)} mediaStream={feed} sound={false} showLabel={false} fit="contain" className="!absolute inset-0 !aspect-auto !rounded-none h-full">
          <VoiceBadge className="absolute bottom-24 left-4 z-10" />
          {team ? <VideoNotice info={r.info} role="control" /> : paused && <span className="pointer-events-none absolute inset-0 z-[8] flex items-center justify-center bg-ink-950/60"><span className="rounded-full bg-ink-950/90 px-5 py-2.5 font-display font-bold">Paused</span></span>}
          <VideoEffects e={eng} />
          <PaidToast msgs={r.chat} />
          <PinLayer e={eng} armed={false} />
        </VideoSlot>

        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-2 bg-gradient-to-b from-black/60 to-transparent p-4">
          <LiveBadge viewers={String(r.info.viewers)} />
          <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold tabular-nums backdrop-blur" data-testid="host-clock">{clock(secs)}</span>
          <Logo className="ml-auto h-5 opacity-85 drop-shadow" />
        </div>

        {!(panel && tab === 'tools') && eng.active && (
          <div className="absolute bottom-24 left-4 z-20 w-[min(92%,360px)]"><ToolCard e={eng} variant="host" compact /></div>
        )}

        <div className="absolute inset-x-0 bottom-0 z-30 flex flex-wrap items-center justify-center gap-2 bg-gradient-to-t from-black/70 to-transparent p-4" data-testid="host-bar">
          {!team && (
            <>
              <button type="button" title={paused ? 'Resume' : 'Pause'} aria-label={paused ? 'Resume' : 'Pause'} aria-pressed={paused} onClick={() => { const pz = !paused; setPaused(pz); void r.setPaused(pz) }} className={`${ibtn} !h-11 !w-11 !bg-black/70 ${paused ? '!border-sky !bg-sky !text-ink-950' : ''}`}>{paused ? <Play size={20} weight="fill" /> : <Pause size={20} weight="fill" />}</button>
              <button type="button" title="Flip camera" aria-label="Flip camera" onClick={() => void r.flip()} className={`${ibtn} !h-11 !w-11 !bg-black/70`}><CameraRotate size={20} /></button>
            </>
          )}
          <VoiceToggle who="host" label="Sounds" icon className={`${ibtn} !h-11 !w-11 !bg-black/70`} />
          <button type="button" aria-pressed={crowd} title="Demo crowd" aria-label={`Demo crowd: ${crowd ? 'on' : 'off'}`} onClick={() => setCrowd((v) => !v)} className={`${ibtn} !h-11 !w-11 !bg-black/70 ${crowd ? '!border-sky !bg-sky !text-ink-950' : ''}`}><UsersThree size={20} /></button>
          <button type="button" aria-pressed={panel} title="Controls" aria-label={panel ? 'Hide the controls' : 'Show the controls'} onClick={() => setPanel((v) => !v)} data-testid="full-panel" className={`${ibtn} !h-11 !w-11 !bg-black/70 ${panel ? '!border-sun !bg-sun !text-ink-950' : ''}`}><SidebarSimple size={20} /></button>
          <button type="button" title="Exit full screen" aria-label="Exit full screen" onClick={() => setFull(false)} data-testid="full-exit" className={`${ibtn} !h-11 !w-11 !bg-black/70`}><ArrowsIn size={20} /></button>
          <button type="button" title="End live" aria-label="End live" onClick={onEnd} className="flex h-11 items-center gap-1.5 rounded-full border border-sun bg-black/70 px-4 font-display text-[13px] font-bold text-sun-soft hover:bg-sun hover:text-ink-950"><Stop size={16} weight="fill" />End</button>
        </div>

        {panel && (
          <aside className={`pop-in absolute right-3 z-30 flex ${wide ? 'bottom-24 top-14 w-[min(94%,410px)]' : 'bottom-3 top-12 w-[min(46%,380px)]'} flex-col gap-3 overflow-y-auto rounded-2xl border border-white/15 bg-ink-900/85 p-3 shadow-2xl backdrop-blur-xl`} aria-label="Controls">
            <div className="seg seg-full" role="tablist" aria-label="Live sections" style={{ ['--n' as string]: 5, ['--k' as string]: ['tools', 'look', 'stats', 'chat', 'invite'].indexOf(tab) }}>
              <span className="seg-dot" aria-hidden="true" />
              {([['tools', 'Tools', Lightning], ['look', 'Look', MagicWand], ['stats', 'Stats', ChartLineUp], ['chat', 'Chat', ChatsCircle], ['invite', 'Invite', ShareNetwork]] as const).map(([id, label, Ic]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} data-testid={`full-tab-${id}`} className="seg-b !text-[13px]">
                  <Ic size={15} weight={tab === id ? 'fill' : 'regular'} aria-hidden="true" /><span className="max-[420px]:sr-only">{label}</span>{id === 'tools' && eng.active && !eng.active.closed && <i className="seg-live" aria-label="On air" />}
                </button>
              ))}
            </div>
            {pane}
          </aside>
        )}
        {builder}
      </div>
    )
    return wide ? inner : <Landscape>{inner}</Landscape>
  }

  return (
    <div className={wide ? 'grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]' : 'flex flex-col gap-3'}>
      <div className="flex min-w-0 flex-col gap-3">
        <div style={pf} className="host-stage relative [&_video]:[filter:var(--pf)]">
        <VideoSlot stream={roomStream(room)} mediaStream={feed} sound={false} showLabel={false} className="rounded-[22px]">
          <Logo className="host-logo pointer-events-none absolute right-3 top-3 z-10 h-5 opacity-80 drop-shadow" />
          <div className="absolute left-3 top-3 z-10 flex items-center gap-2">
            <LiveBadge viewers={String(r.info.viewers)} />
            <span className="rounded-full bg-ink-950/75 px-2.5 py-1 text-xs font-semibold tabular-nums backdrop-blur" data-testid="host-clock">{clock(secs)}</span>
          </div>
          <VoiceBadge className="absolute bottom-3 left-3 z-10" />
          {team ? <VideoNotice info={r.info} role="control" /> : paused && <span className="pointer-events-none absolute inset-0 z-[8] flex items-center justify-center bg-ink-950/60"><span className="rounded-full bg-ink-950/90 px-5 py-2.5 font-display font-bold">Paused</span></span>}
          <VideoEffects e={eng} />
          <PaidToast msgs={r.chat} />
          <PinLayer e={eng} armed={false} />
        </VideoSlot>
        </div>

        {camError && !team && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-sun bg-ink-800 px-3.5 py-3 text-sm" data-testid="cam-error">
            <span className="min-w-0 flex-1">{camError}</span>
            <button type="button" onClick={onRetryCamera} className="rounded-full bg-sun px-4 py-1.5 font-bold text-ink-950 active:scale-95">Retry camera</button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-1.5" data-testid="host-bar">
          <span className="flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-[13px]" data-testid="host-viewers" title="Watching" aria-label={`Watching: ${r.info.viewers}`}><Eye size={16} /><b className="tabular-nums">{r.info.viewers}</b></span>
          {!team && (
            <>
              <button type="button" title={paused ? 'Resume' : 'Pause'} aria-label={paused ? 'Resume' : 'Pause'} aria-pressed={paused} onClick={() => { const p = !paused; setPaused(p); void r.setPaused(p) }} className={`${ibtn} ${paused ? '!border-sky !bg-sky !text-ink-950' : ''}`}>{paused ? <Play size={18} weight="fill" /> : <Pause size={18} weight="fill" />}</button>
              <button type="button" title="Flip camera" aria-label="Flip camera" onClick={() => void r.flip()} className={ibtn}><CameraRotate size={18} /></button>
            </>
          )}
          <VoiceToggle who="host" label="Sounds" icon className={ibtn} />
          <button type="button" aria-pressed={crowd} title={`Demo crowd: ${crowd ? 'on' : 'off'}`} aria-label={`Demo crowd: ${crowd ? 'on' : 'off'}`} onClick={() => setCrowd((v) => !v)} className={`${ibtn} ${crowd ? '!border-sky !bg-sky !text-ink-950' : ''}`} data-testid="crowd"><UsersThree size={18} /></button>
          <button type="button" title="Full screen" aria-label="Full screen" onClick={() => { setFull(true); setPanel(true) }} data-testid="host-fullscreen" className={`${ibtn} ml-auto`}><ArrowsOut size={18} /></button>
          <button type="button" title="End live" aria-label="End live" onClick={onEnd} className="flex h-9 items-center gap-1.5 rounded-full border border-sun px-3.5 font-display text-[13px] font-bold text-sun-soft hover:bg-sun hover:text-ink-950"><Stop size={16} weight="fill" />End</button>
        </div>

        <div className="host-nav -mx-1 px-1">
          <div className="seg seg-full" role="tablist" aria-label="Live sections" style={{ ['--n' as string]: wide ? 4 : 5, ['--k' as string]: (wide ? ['tools', 'look', 'stats', 'invite'] : ['tools', 'look', 'stats', 'chat', 'invite']).indexOf(tab) }}>
            <span className="seg-dot" aria-hidden="true" />
            {([['tools', 'Tools', Lightning], ['look', 'Look', MagicWand], ['stats', 'Stats', ChartLineUp], ...(wide ? [] : [['chat', 'Chat', ChatsCircle] as const]), ['invite', 'Invite', ShareNetwork]] as const).map(([id, label, Ic]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} data-testid={`host-tab-${id}`} className="seg-b">
                <Ic size={16} weight={tab === id ? 'fill' : 'regular'} aria-hidden="true" /><span>{label}</span>{id === 'tools' && eng.active && !eng.active.closed && <i className="seg-live" aria-label="On air" />}
              </button>
            ))}
          </div>
        </div>

        {pane}
      </div>
      {wide && <ChatPanel msgs={r.chat} selfName={team ? 'Control room' : 'Host'} onSend={r.sendChat} placeholder="Reply to the room" className="h-[620px] xl:sticky xl:top-6" />}

      {builder}
    </div>
  )
}

function StatsPanel({ r, secs, hist }: { r: RoomApi; secs: number; hist: number[] }) {
  const paid = r.chat.map((m) => ({ m, p: parsePaid(m.text) })).filter((x) => x.p) as { m: (typeof r.chat)[number]; p: { coins: number; text: string } }[]
  const coins = paid.reduce((n, x) => n + x.p.coins, 0)
  const people = new Set(r.chat.filter((m) => m.kind === 'chat').map((m) => m.user)).size
  const series = hist.length > 1 ? hist : [0, r.info.viewers]
  const peak = Math.max(r.info.viewers, ...series)
  const max = Math.max(1, peak)
  const pts = series.map((v, i) => `${(i / Math.max(1, series.length - 1)) * 100},${34 - (v / max) * 30}`).join(' ')
  const tiles: [string, string, typeof Eye][] = [
    ['Watching now', String(r.info.viewers), Eye], ['Peak', String(peak), Users], ['Time live', clock(secs), Timer],
    ['Chat messages', String(r.chat.filter((m) => m.kind === 'chat' && !parsePaid(m.text)).length), ChatsCircle], ['Chatters', String(people), UsersThree], ['Paid messages', `${paid.length} · ${usd(coins)}`, CurrencyDollar],
  ]
  return (
    <div className="flex flex-col gap-3" data-testid="stats-panel">
      <div className="grid grid-cols-2 gap-2">
        {tiles.map(([k, v, Ic], i) => (
          <div key={k} className="stat-tile rounded-2xl border border-line bg-ink-800 p-3" style={{ animationDelay: `${i * 45}ms` }}>
            <span className="flex items-center gap-1.5 text-[12px] text-fg-muted"><Ic size={14} aria-hidden="true" />{k}</span>
            <b className="mt-1 block font-display text-xl tabular-nums">{v}</b>
          </div>
        ))}
      </div>
      <section className="rounded-2xl border border-line bg-ink-800 p-3" aria-label="Viewers over time">
        <p className="mb-1 flex items-center justify-between text-[12px] text-fg-muted"><span>Viewers over time</span><span className="tabular-nums">last {Math.max(1, Math.round(series.length * 5 / 60))} min</span></p>
        <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="h-20 w-full" aria-hidden="true">
          <defs><linearGradient id="vgrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="rgb(var(--sun-rgb))" stopOpacity=".45" /><stop offset="1" stopColor="rgb(var(--sun-rgb))" stopOpacity="0" /></linearGradient></defs>
          <polyline points={`0,36 ${pts} 100,36`} fill="url(#vgrad)" stroke="none" />
          <polyline points={pts} fill="none" stroke="rgb(var(--sun-rgb))" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
      </section>
      <section className="rounded-2xl border border-line bg-ink-800 p-3" aria-label="Paid messages">
        <p className="mb-2 text-[12px] text-fg-muted">Paid messages</p>
        {paid.length ? <ul className="flex flex-col gap-1.5">{paid.slice(-5).reverse().map(({ m, p }) => (
          <li key={m.id} className="flex items-start gap-2 text-[13px]"><span className="rounded-pill bg-sun px-2 py-px text-[11px] font-bold tabular-nums text-ink-950">{usd(p.coins)}</span><span className="min-w-0"><b>{m.user}</b> <span className="text-fg-muted">{p.text}</span></span></li>
        ))}</ul> : <p className="text-sm text-fg-muted">None yet. Viewers can pay from $0.50 to have a message read on your live.</p>}
      </section>
    </div>
  )
}

function InvitePanel({ l, room, team, camHere, copied, copy, error }: {
  l: ReturnType<typeof links>; room: string; team: boolean; camHere: boolean; copied: string; copy: (k: string, t: string) => void; error: string
}) {
  const row = (key: string, label: string, url: string, hint: string) => (
    <li className="flex flex-col gap-1.5">
      <span className="text-xs text-fg-muted">{hint}</span>
      <span className="flex items-center gap-2 rounded-full border border-line bg-ink-900/40 py-1 pl-4 pr-1">
        <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-sky-soft" title={url} aria-label={label}>{url.replace(/^https?:\/\//, '')}</span>
        <button type="button" onClick={() => copy(key, url)} className="shrink-0 rounded-full bg-sun px-3.5 py-1.5 text-xs font-bold text-ink-950 active:scale-95">{copied === key ? 'Copied' : 'Copy link'}</button>
      </span>
    </li>
  )
  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-4" aria-label="Invite">
      <div className="flex items-center justify-between gap-2"><h2 className="font-display text-base font-bold">Invite your room</h2><span className="rounded-full border border-line px-3 py-1 font-mono text-sm font-semibold tracking-[.18em]" data-testid="invite-code" title="Room code">{room}</span></div>
      <ul className="flex flex-col gap-3">
        {row('watch', 'Viewers', l.watch, 'Anyone with this link or the code can watch.')}
        {team && (
          <li className="flex flex-wrap items-center gap-4 rounded-xl border border-line px-3.5 py-2.5">
            <Qr text={l.camera} size={96} />
            <div className="min-w-0 flex-1 basis-[200px]">
              <p className="font-semibold">Camera <span className={`ml-1 text-xs font-semibold ${camHere ? 'text-[color:var(--ok)]' : 'text-fg-muted'}`} data-testid="camera-state">{camHere ? 'Connected' : 'Waiting for a phone'}</span></p>
              <p className="text-xs text-fg-muted">The person who films scans this on their phone and allows the camera.</p>
              <button type="button" onClick={() => copy('cam', l.camera)} className="mt-2 rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink-950 active:scale-95">{copied === 'cam' ? 'Copied' : 'Copy camera link'}</button>
              <span className="mt-1.5 block break-all font-mono text-[11px] text-sky-soft">{l.camera}</span>
            </div>
          </li>
        )}
        {team && row('mod', 'Moderator (optional)', l.moderator, 'Can chat in the room. Share only with someone you trust.')}
      </ul>
      <ErrorLine text={error} />
    </section>
  )
}

/* ---------------- camera (a phone that only films) ---------------- */
export function CameraRoom({ room, camKey, onLeave }: { room: string; camKey: string; onLeave: () => void }) {
  const r = useRoom({ room, role: 'camera', key: camKey, name: 'Camera' })
  const [paused, setPaused] = useState(false)
  const [starting, setStarting] = useState(false)
  const [err, setErr] = useState('')
  const secs = useSeconds(r.phase === 'in')
  useWakeLock(r.phase === 'in')
  const controlHere = r.info.people.some((p) => p.role === 'control' || p.role === 'host')
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => { const el = video.current; if (el) { el.srcObject = r.info.local; void el.play().catch(() => undefined) } }, [r.info.local])

  const start = async () => {
    setStarting(true); setErr('')
    try { await r.join(); await r.publish({ video: true, audio: true, facing: 'environment' }) }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not start the camera') }
    finally { setStarting(false) }
  }
  const retry = async () => {
    setErr('')
    try { await r.publish({ video: true, audio: true, facing: 'environment' }) } catch (e) { setErr(e instanceof Error ? e.message : 'Could not start the camera') }
  }
  if (r.phase !== 'in') {
    return (
      <div className="mx-auto flex w-full max-w-[460px] flex-col gap-4 rounded-card border border-line bg-ink-800 p-5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sun-soft">Camera role</p>
        <h1 className="font-display text-3xl font-bold tracking-wider" data-testid="room-code">{room}</h1>
        <p className="text-sm text-fg-muted">You only film. The control room runs the tools and the chat. Allow the camera and the microphone when asked, then keep this screen on.</p>
        <button type="button" disabled={starting || r.phase === 'joining'} onClick={start} className={primary} data-testid="start-camera">{starting || r.phase === 'joining' ? 'Starting…' : 'Start the camera'}</button>
        <ErrorLine text={r.error || err} />
        <button type="button" onClick={onLeave} className={ghost}>Back</button>
      </div>
    )
  }
  return (
    <div className="fixed inset-0 z-50 bg-black">
      <video ref={video} className="absolute inset-0 h-full w-full object-cover" autoPlay muted playsInline />
      <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 rounded-full bg-ink-950/80 px-3 py-1.5 text-xs font-semibold backdrop-blur" data-testid="camera-status"><span className="h-2 w-2 rounded-full" style={{ background: paused ? 'var(--fg-muted)' : 'var(--ok)' }} />{paused ? 'Paused' : controlHere ? 'Connected to the control room' : 'Live, waiting for the control room'}</span>
        <span className="rounded-full bg-ink-950/80 px-2.5 py-1 text-xs font-semibold tabular-nums backdrop-blur">{clock(secs)}</span>
      </div>
      {err && (
        <div role="alert" className="absolute inset-x-3 top-16 z-10 flex flex-col gap-2 rounded-xl border border-sun bg-ink-950/90 p-3 text-sm backdrop-blur">
          <span>{err}</span>
          <button type="button" onClick={retry} className="rounded-full bg-sun py-2 font-bold text-ink-950 active:scale-95">Retry camera</button>
        </div>
      )}
      <div className="absolute inset-x-3 bottom-5 z-10 flex flex-col gap-3">
        <button type="button" onClick={() => { const p = !paused; setPaused(p); void r.setPaused(p) }} className={`rounded-full py-4 font-display text-lg font-bold active:scale-[.98] ${paused ? 'bg-sky text-ink-950' : 'bg-sun text-ink-950'}`}>{paused ? 'Resume' : 'Pause'}</button>
        <div className="flex gap-3">
          <button type="button" onClick={() => void r.flip()} className="flex-1 rounded-full border border-line bg-ink-950/60 py-2.5 text-sm font-semibold backdrop-blur">Flip camera</button>
          <button type="button" onClick={() => { r.leave(); onLeave() }} className="flex-1 rounded-full border border-line bg-ink-950/60 py-2.5 text-sm font-semibold backdrop-blur">Leave</button>
        </div>
      </div>
    </div>
  )
}

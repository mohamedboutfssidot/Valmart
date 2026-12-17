import { useHostLive } from '../../hostLive'
import { useEffect, useRef, useState } from 'react'
import { Check, Eye, FloppyDisk, X } from '@phosphor-icons/react'
import { FILTERS, useEdit } from '../../live/edit/adjust'
import { useAutoScreens, useOverlay } from '../../live/overlay/templates'
import { CATEGORIES, CITIES, STREAMS, type Category, type Stream } from '../../data/mock'
import { useLiveSim } from '../../hooks/useLiveSim'
import { Link, useSearchParams } from 'react-router-dom'
import { countdown, startsAt } from '../../trips/schedule'
import { Button, Chip, LiveBadge } from '../../components/ui'
import { useDemo } from '../../store'
import { giftUsd } from '../../data/demo'
import { VideoSlot } from '../../components/VideoSlot'
import { ChatPanel } from '../../components/ChatPanel'
import { VoteCard } from '../../components/VoteCard'
import { kitFor, KITS, TOOLS } from '../../live/tools'
import { useToolEngine } from '../../live/useToolEngine'
import { useMode } from '../../live/store'
import { delayFloor, useDelay } from '../../live/delay'
import { DelayDial } from '../../live/DelayUI'
import { TemplatePanel } from '../../live/overlay/TemplatePanel'
import { ClipTool } from '../../live/clip/ClipTool'
import { PinLayer, ToolCard, VideoEffects, GiftToast } from '../../live/ui'
import { ToolBuilder, ToolLauncher } from '../../live/host'
import { HOST_MODES, HostModePicker, OneButton, TeamPanel, WalkingSwitch, useSuggestion, type HostMode } from '../../live/director'
import { PRIVATE_LIVE, createRoom, pushThumb } from '../../rooms/api'
import { saveThumb } from '../../rooms/thumb'
import { CoverPicker, DEFAULT_COVER, makeCover, type Cover } from './CoverPicker'
import { CatIcon } from '../../components/icons2'
import { Dropdown } from '../../components/Dropdown'
import { GROUPS } from '../app/Categories'
import { HostRoom } from '../../rooms/screens'
import { useResultVoice, useVoice, VoiceBadge, VoiceToggle } from '../../live/tts'

interface Config { noCity?: boolean; cityId: string; title: string; place: string; category: Category; hostMode: HostMode }
interface Summary { seconds: number; peak: number; gifts: number; coins: number }

const usd = (coins: number) => `$${giftUsd(coins).toFixed(2)}`
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

const POLICY: Record<'exact' | 'area' | 'secret', { note: string }> = {
  exact: { note: 'Exact places, route sketch and photos are on.' },
  area: { note: 'Only the area is named. Exact spot kept for safety.' },
  secret: { note: 'The spot stays secret: no map, no exact place, no photos.' },
}

const ideas = (cat: string, city: string, place: string) => [`${cat}, live with the room`, `A real day: ${cat.toLowerCase()}`, place ? `${cat} at ${place}` : city ? `${cat} in ${city}` : `${cat}, live`, 'Ask me anything while I work']
const PKEY = 'valmart-golive-presets'
const DRAFT = 'valmart-golive-draft'
const field = 'w-full rounded-xl border border-line bg-ink-900 px-4 py-2.5 text-[15px] placeholder:text-fg-muted focus:border-sky focus:outline-none'

export default function GoLive() {
  const user = useDemo((st) => st.user)
  if (!user?.isHost) return <BecomeHost />
  return <Setup defaultCity={user.hostCity ?? 'paris'} />
}

function BecomeHost() {
  const becomeHost = useDemo((st) => st.becomeHost)
  const [city, setCity] = useState('paris')
  const [langs, setLangs] = useState<string[]>(['English'])
  const ALL = ['English', 'French', 'Spanish', 'Arabic', 'Japanese', 'Italian', 'Turkish', 'Portuguese']
  return (
    <div className="flex max-w-[620px] flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold sm:text-[28px]">Set up your host profile</h1>
        <p className="text-fg-muted">Choose where you stream and the languages you speak. Then you can go live.</p>
      </header>
      <form className="flex flex-col gap-5 rounded-card border border-line bg-ink-800 p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); becomeHost(city, langs.length ? langs : ['English']) }}>
        <div className="flex flex-col gap-2">
          <label htmlFor="bh-city" className="text-sm font-medium">Your city</label>
          <select id="bh-city" className={field} value={city} onChange={(e) => setCity(e.target.value)}>
            {CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.country}</option>)}
          </select>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Languages</legend>
          <div className="flex flex-wrap gap-2">
            {ALL.map((l) => <Chip key={l} active={langs.includes(l)} onClick={() => setLangs((x) => (x.includes(l) ? x.filter((y) => y !== l) : [...x, l]))}>{l}</Chip>)}
          </div>
        </fieldset>
        <button type="submit" className="rounded-full bg-sun px-6 py-3 font-display text-base font-bold text-ink-950 hover:bg-sun-soft">Become a host</button>
        <p className="text-sm text-fg-muted">Free to join. All you need is a camera.</p>
      </form>
    </div>
  )
}

function Setup({ defaultCity }: { defaultCity: string }) {
  const endSession = useDemo((st) => st.endSession)
  const openSession = useDemo((st) => st.openSession)
  const sessionId = useRef('')
  const sessions = useDemo((st) => st.sessions)
  const user = useDemo((st) => st.user)
  const [phase, setPhase] = useState<'setup' | 'live' | 'ended'>('setup')
  const live = useHostLive((st) => st.active)
  const restore = useHostLive((st) => st.restore)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [cfg, setCfg] = useState<Config>(() => { const base: Config = { cityId: defaultCity, title: 'Evening walk along the Seine', place: 'Pont de l’Alma', category: 'Discovery', hostMode: 'auto' }; try { return { ...base, ...(JSON.parse(localStorage.getItem(DRAFT) || '{}') as Partial<Config>) } } catch { return base } })
  const [summary, setSummary] = useState<Summary | null>(null)
  const [step, setStep] = useState(0)
  const edit = useEdit((e) => e.edit)
  const ov = useOverlay()
  const [presets, setPresets] = useState<(Config & { name: string })[]>(() => { try { return JSON.parse(localStorage.getItem(PKEY) || '[]') } catch { return [] } })
  const [saved, setSaved] = useState(false)
  const [cover, setCover] = useState<Cover>(DEFAULT_COVER)
  // opened from a request: the live is for that traveler, and the request goes live when it starts
  const [qs] = useSearchParams()
  const requestId = qs.get('request')
  const trip = useDemo((st) => st.requests.find((x) => x.id === requestId && x.acceptedBy === user?.name))
  const startRequest = useDemo((st) => st.startRequest)
  useEffect(() => { if (trip) setCfg((c) => ({ ...c, title: trip.title.slice(0, 80), cityId: trip.cityId })) }, [trip?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // the draft is kept on this device, so a walk can be prepared in several visits
  useEffect(() => {
    const t = window.setTimeout(() => { try { localStorage.setItem(DRAFT, JSON.stringify(cfg)); setSaved(true); window.setTimeout(() => setSaved(false), 1600) } catch { /* private mode */ } }, 600)
    return () => window.clearTimeout(t)
  }, [cfg])

  // real live: the room is created with the details above, then it appears in "Live now" for every viewer
  const startReal = async () => {
    const c0 = CITIES.find((x) => x.id === cfg.cityId)!
    const c = cfg.noCity ? { ...c0, name: '', country: '' } : c0
    setBusy(true); setErr('')
    try {
      const made = await createRoom({ title: cfg.title, city: c.name, country: c.country, category: trip ? PRIVATE_LIVE : cfg.category, host: user?.name || 'Host' })
      const team = cfg.hostMode === 'team'
      const still = makeCover(cover, cfg.title, [cfg.place, c.name].filter(Boolean).join(', '))
      if (still) { saveThumb(made.room, still); void pushThumb(made.room, made.keys.host, still) }
      if (trip) startRequest(trip.id, made.room)
      const sid = openSession({ title: cfg.title, cityId: cfg.cityId, room: made.room })
      useHostLive.getState().start({ sid, room: made.room, key: team ? made.keys.control : made.keys.host, team, keepCover: !!still, title: cfg.title, place: cfg.place, cityId: cfg.cityId, category: cfg.category, hostMode: cfg.hostMode, surface: 'web', trip: !!trip })
    } catch (e) { setErr(e instanceof Error ? e.message : 'Could not start the live') }
    finally { setBusy(false) }
  }

  if (live && live.surface === 'web') {
    return (
      <div className="flex max-w-[560px] flex-col gap-3 rounded-2xl border border-red-500/60 p-5" data-testid="golive-running">
        <h1 className="text-xl font-bold">You are live</h1>
        <p className="text-fg-muted">{live.title}. You can browse the platform while it runs: use “Browse the platform” on the live screen, then “Return” at the bottom.</p>
        <button type="button" onClick={restore} className="self-start rounded-full bg-sun px-5 py-2.5 font-bold text-ink-950">Return to my live</button>
      </div>
    )
  }
  if (phase === 'live') {
    if (!sessionId.current) sessionId.current = openSession({ title: cfg.title, cityId: cfg.cityId })
    return <Studio cfg={cfg} onEnd={(s) => { endSession({ id: sessionId.current, title: cfg.title, cityId: cfg.cityId, seconds: s.seconds, peak: s.peak, gifts: s.gifts, coins: s.coins }); sessionId.current = ''; setSummary(s); setPhase('ended') }} />
  }
  if (phase === 'ended' && summary) {
    return (
      <div className="flex max-w-[640px] flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold sm:text-[28px]">Session complete</h1>
          <p className="text-fg-muted">Here is how your walk went.</p>
        </header>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Duration', clock(summary.seconds)],
            ['Peak audience', String(summary.peak)],
            ['Gifts received', String(summary.gifts)],
            ['You earned', usd(summary.coins)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-card border border-line bg-ink-800 p-4">
              <dt className="text-sm text-fg-muted">{k}</dt>
              <dd className="mt-1 font-display text-2xl font-bold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="rounded-card border border-line bg-ink-800 px-4 py-3 text-sm" data-testid="replay-made"><b>Your replay is ready.</b> Viewers can watch it for 48 hours. Add a note or pin it from Replays.</p>
        <p className="text-sm text-fg-muted">Added to your earnings. Sample rate: 100 coins equal $1 and you keep 70%.</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setPhase('setup')}>Plan another session</Button>
          <Button to="/studio/earnings" variant="ghost">Open earnings</Button>
        </div>
      </div>
    )
  }

  const city = CITIES.find((c) => c.id === cfg.cityId)!
  const kit = kitFor(cfg.category)
  const policy = kit === 'hidden' ? 'secret' : kit === 'fear' || kit === 'adventure' || kit === 'nature' ? 'area' : 'exact'

  const STEPS = [{ id: 'experience', label: 'Experience' }, { id: 'story', label: 'Story' }, { id: 'look', label: 'Look' }, { id: 'run', label: 'Run' }] as const
  const last = STEPS.length - 1
  const next = () => setStep((x) => Math.min(last, x + 1))
  const ready: { ok: boolean; text: string; go: number }[] = [
    { ok: cfg.title.trim().length > 2, text: 'Session title', go: 1 },
    { ok: true, text: cfg.place.trim().length > 1 ? 'Setting shared' : 'Setting optional', go: 1 },
    { ok: cover.mode !== 'photo' || !!cover.photo, text: 'Live card picture', go: 1 },
    { ok: true, text: 'Location verified', go: 1 },
    { ok: true, text: 'Microphone on', go: 2 },
    { ok: true, text: 'Connection strong', go: 2 },
  ]
  const nReady = ready.filter((r) => r.ok).length
  const fname = edit.filter === 'custom' ? 'Custom' : FILTERS.find((f) => f.id === edit.filter)?.name ?? 'Natural'
  const lookRows: [string, string][] = [['Filter', fname], ['Shape', edit.frame.aspect], ['Quality', `${edit.quality.height}p · ${edit.quality.fps} fps`], ['Graphics', ov.on ? 'On' : 'Off']]
  const savePreset = () => { const n = [{ ...cfg, name: cfg.title.slice(0, 28) }, ...presets.filter((x) => x.name !== cfg.title.slice(0, 28))].slice(0, 5); setPresets(n); try { localStorage.setItem(PKEY, JSON.stringify(n)) } catch { /* private mode */ } }
  const dropPreset = (name: string) => { const n = presets.filter((x) => x.name !== name); setPresets(n); try { localStorage.setItem(PKEY, JSON.stringify(n)) } catch { /* private mode */ } }

  return (
    <div className="flex flex-col gap-8" data-testid="golive-page">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold sm:text-[28px]">Go live</h1>
          <p className="max-w-[60ch] text-fg-muted">Pick the experience, tell its story, check your picture, then run it. Your answers are kept as a draft.</p>
        </div>
        <span key={saved ? 'on' : 'off'} className={`flex items-center gap-1.5 rounded-pill border border-line px-3 py-1 text-xs font-semibold text-fg-muted ${saved ? 'fade-in' : ''}`} data-testid="draft-state"><FloppyDisk size={13} aria-hidden="true" />{saved ? 'Draft saved' : 'Draft'}</span>
      </header>

      {trip && (
        <div className="flex flex-wrap items-center gap-3 rounded-card border border-sun bg-ink-800 px-4 py-3 text-sm" data-testid="trip-banner">
          <span className="min-w-0 flex-1"><b>Trip for {trip.byName}</b> · {trip.title}<span className="block text-xs text-fg-muted">{countdown(startsAt(trip) - Date.now())}. This live is private: only {trip.byName} can join.</span></span>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <form className="flex min-w-0 flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (step < last) next(); else void startReal() }}>
          <nav aria-label="Steps" className="relative grid grid-cols-4 gap-1 rounded-2xl border border-line bg-ink-900 p-1" data-testid="steps">
            <span aria-hidden="true" className="absolute inset-y-1 left-1 rounded-xl bg-sun transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ width: 'calc((100% - 0.5rem) / 4)', transform: `translateX(${step * 100}%)` }} />
            {STEPS.map((x, i) => {
              const done = i < step
              return (
                <button key={x.id} type="button" onClick={() => setStep(i)} aria-current={step === i ? 'step' : undefined} data-testid={`step-${x.id}`}
                  className={`relative z-10 flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-sm font-bold transition-colors duration-200 ${step === i ? 'text-ink-950' : done ? 'text-fg' : 'text-fg-muted hover:text-fg'}`}>
                  <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${step === i ? 'bg-ink-950/15' : done ? 'bg-[color:var(--ok)] text-ink-950' : 'bg-ink-700'}`}>{done ? <Check size={11} weight="bold" aria-hidden="true" /> : i + 1}</span>
                  <span className="hidden sm:inline">{x.label}</span>
                </button>
              )
            })}
          </nav>

          <div key={step} className="ed-panel flex min-h-[360px] flex-col gap-5 rounded-card border border-line bg-ink-800 p-5 sm:p-6" data-testid={`panel-${STEPS[step]!.id}`}>
            {step === 0 && <>
              <div className="flex flex-col gap-1"><h2 className="text-base font-semibold">What experience will the room live?</h2><p className="text-sm text-fg-muted">Pick the kind of experience. Your tools and title ideas adapt to it.</p></div>
              <div className="flex flex-col gap-4" data-testid="experience-picker">
                {GROUPS.map((g) => (
                  <div key={g.title} className="flex flex-col gap-2">
                    <p className="text-xs font-semibold text-fg-muted">{g.title}</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {g.items.map((c) => (
                        <button key={c} type="button" aria-pressed={cfg.category === c} onClick={() => setCfg({ ...cfg, category: c })} className={`exp-card flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-semibold transition-all duration-200 active:scale-[.97] ${cfg.category === c ? 'border-sun bg-sun/10' : 'border-line hover:border-sky'}`}>
                          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${cfg.category === c ? 'bg-sun text-ink-950' : 'bg-ink-700'}`}><CatIcon c={c} size={17} /></span>
                          <span className="min-w-0 leading-tight">{c}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-2 rounded-xl border border-line px-3.5 py-3" data-testid="kit-hint">
                <p className="text-sm"><b>The room will be able to</b> <span className="text-fg-muted">· {KITS.find((k) => k.id === kit)?.label}</span></p>
                <div className="stagger flex flex-wrap gap-1.5">{TOOLS.filter((t) => t.kit === 'base' || t.kit === kit).slice(0, 8).map((t) => <span key={t.id} className="rounded-full bg-ink-700 px-2.5 py-1 text-xs font-semibold">{t.name}</span>)}</div>
              </div>
            </>}
            {step === 1 && <>
              <div className="flex flex-col gap-2">
                <label htmlFor="host-title" className="text-sm font-medium">Name your experience</label>
                <input id="host-title" className={field} value={cfg.title} maxLength={80} onChange={(e) => setCfg({ ...cfg, title: e.target.value })} placeholder="What will the room live with you?" required />
                <div className="flex flex-wrap gap-1.5" data-testid="title-ideas">
                  {ideas(cfg.category, cfg.noCity ? '' : city.name, cfg.place).map((t) => <button key={t} type="button" onClick={() => setCfg({ ...cfg, title: t.slice(0, 80) })} className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-fg-muted transition-all duration-150 hover:border-sky hover:text-fg active:scale-95">{t}</button>)}
                </div>
              </div>
              <div className="flex flex-col gap-3 rounded-xl border border-line p-3.5">
                <p className="text-sm font-medium">Setting <span className="font-normal text-fg-muted">· optional, it only helps viewers picture it</span></p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Dropdown label="City" testId="dd-city" searchable value={cfg.noCity ? 'none' : cfg.cityId} onChange={(v) => setCfg(v === 'none' ? { ...cfg, noCity: true } : { ...cfg, noCity: false, cityId: v })} options={[{ value: 'none', label: 'None', hint: 'No city shown' }, ...CITIES.map((c) => ({ value: c.id, label: c.name, hint: c.country }))]} />
                  <div className="flex flex-col gap-2">
                    <label htmlFor="host-place" className="text-sm font-medium">Where it happens</label>
                    <input id="host-place" className={field} value={cfg.place} maxLength={60} onChange={(e) => setCfg({ ...cfg, place: e.target.value })} placeholder="A kitchen, a street, a harbour" />
                  </div>
                </div>
                <p className="flex items-start gap-2 rounded-xl bg-ink-700/60 px-3 py-2 text-sm" data-testid="place-preview">
                  <Eye size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span><b>Viewers will see:</b> {cfg.noCity ? (cfg.place || 'No place') : policy === 'exact' ? `${cfg.place ? cfg.place + ', ' : ''}${city.name}` : policy === 'area' ? `${city.name}, ${city.country}` : city.country}. <span className="text-fg-muted">{POLICY[policy].note}</span></span>
                </p>
              </div>
              <CoverPicker value={cover} onChange={setCover} title={cfg.title} place={cfg.noCity ? (cfg.place || cfg.category) : `${cfg.place || cfg.category}, ${city.name}`} />
            </>}
            {step === 2 && <>
              <div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold">Your picture</h2><Link to="/studio/editing" className="rounded-pill border border-line px-3.5 py-1.5 text-sm font-semibold transition-all duration-150 hover:border-sky active:scale-95" data-testid="open-editing">Open Editing</Link></div>
              <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" data-testid="look-summary">
                {lookRows.map(([k, v]) => <div key={k} className="rounded-xl border border-line bg-ink-900 px-3 py-2.5"><dt className="text-xs text-fg-muted">{k}</dt><dd className="mt-0.5 truncate text-sm font-bold">{v}</dd></div>)}
              </dl>
              <ul className="grid gap-2 text-sm sm:grid-cols-3">
                {['Location verified', 'Microphone on', 'Connection strong'].map((t) => (
                  <li key={t} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2"><span className="h-2 w-2 rounded-full" style={{ background: 'var(--ok)' }} />{t}</li>
                ))}
              </ul>
              <p className="text-xs text-fg-muted">Filter, colour, shape, quality and graphics come from the Editing page. Change them there, then come back.</p>
            </>}
            {step === 3 && <>
              <Dropdown label="How do you run this live?" testId="dd-mode" value={cfg.hostMode} onChange={(v) => setCfg({ ...cfg, hostMode: v })}
                options={HOST_MODES.map((m) => ({ value: m.id, label: m.label, hint: `${m.who}. ${m.line}` }))} />
              <div className="flex flex-col gap-2 rounded-xl border border-line px-3.5 py-3" data-testid="kit-preview">
                <p className="text-sm"><b>Tools for this type</b> <span className="text-fg-muted">· {KITS.find((k) => k.id === kit)?.label}</span></p>
                <div className="stagger flex flex-wrap gap-1.5">{TOOLS.filter((t) => t.kit === 'base' || t.kit === kit).map((t) => <span key={t.id} className="rounded-full bg-ink-700 px-2.5 py-1 text-xs font-semibold">{t.name}</span>)}</div>
                <p className="text-xs text-fg-muted">{POLICY[policy].note} <Link to="/studio/tools" className="font-semibold text-sky hover:underline">Manage tools</Link></p>
              </div>
            </>}
          </div>

          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={() => setStep((x) => Math.max(0, x - 1))} disabled={step === 0} data-testid="step-back" className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold transition-all duration-150 hover:border-sky active:scale-95 disabled:pointer-events-none disabled:opacity-35">Back</button>
            {step < last
              ? <button type="submit" data-testid="step-next" className="rounded-full bg-sun px-6 py-2.5 font-display text-sm font-bold text-ink-950 transition-all duration-150 hover:-translate-y-0.5 hover:bg-sun-soft active:scale-95">Next: {STEPS[step + 1]!.label}</button>
              : <button type="submit" disabled={busy || nReady < 3} data-testid="start-session" className="inline-flex items-center justify-center rounded-full bg-sun px-6 py-3 font-display text-base font-bold text-ink-950 transition-all duration-150 hover:-translate-y-0.5 hover:bg-sun-soft active:scale-95 disabled:opacity-60">
                {busy ? 'Starting…' : <>{cfg.hostMode === 'team' ? 'Open the control room' : 'Start session'}{cfg.noCity ? '' : ` in ${city.name}`}</>}
              </button>}
          </div>
          {err && (
            <div role="alert" className="flex flex-col gap-2 rounded-xl border border-sun px-3.5 py-3 text-sm" data-testid="golive-error">
              <span>{err}</span>
              <button type="button" onClick={() => { setErr(''); if (trip) startRequest(trip.id); setPhase('live') }} className="self-start rounded-full border border-line px-3.5 py-1.5 font-semibold hover:border-sky">Start the demo session instead</button>
            </div>
          )}
        </form>

        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[72px]" aria-label="Preview and checks">
          <VideoSlot stream={previewStream(cfg)} label="Camera preview" className="rounded-[20px] ring-1 ring-line" />
          <section className="rounded-card border border-line bg-ink-800 p-4" data-testid="readiness">
            <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-semibold">Ready to go live</h2><span className="text-xs font-bold tabular-nums text-fg-muted">{nReady} of {ready.length}</span></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-700"><div className="h-full rounded-full bg-[color:var(--ok)] transition-all duration-500" style={{ width: `${(nReady / ready.length) * 100}%` }} /></div>
            <ul className="mt-3 grid gap-1.5">
              {ready.map((r) => (
                <li key={r.text}><button type="button" onClick={() => setStep(r.go)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-ink-700/60">
                  <span className={`grid h-4.5 w-4.5 h-[18px] w-[18px] place-items-center rounded-full transition-colors duration-300 ${r.ok ? 'bg-[color:var(--ok)] text-ink-950' : 'border border-sun text-sun'}`}>{r.ok ? <Check size={11} weight="bold" aria-hidden="true" /> : <span className="h-1.5 w-1.5 rounded-full bg-sun" />}</span>
                  <span className={r.ok ? 'text-fg' : 'font-semibold text-sun-soft'}>{r.text}</span>{!r.ok && <span className="ml-auto text-xs text-fg-muted">Fix</span>}
                </button></li>
              ))}
            </ul>
          </section>
          <section className="rounded-card border border-line bg-ink-800 p-4" data-testid="presets">
            <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-semibold">Saved set-ups</h2><button type="button" onClick={savePreset} data-testid="preset-save" className="rounded-pill border border-line px-3 py-1 text-xs font-semibold transition-all duration-150 hover:border-sky active:scale-95">Save this one</button></div>
            {presets.length ? <ul className="stagger mt-2.5 flex flex-wrap gap-1.5">{presets.map((x) => (
              <li key={x.name} className="flex items-center overflow-hidden rounded-pill border border-line text-xs font-semibold">
                <button type="button" onClick={() => { setCfg({ cityId: x.cityId, title: x.title, place: x.place, category: x.category, hostMode: x.hostMode }); setStep(0) }} className="px-3 py-1 transition-colors hover:bg-ink-700">{x.name}</button>
                <button type="button" aria-label={`Remove ${x.name}`} onClick={() => dropPreset(x.name)} className="border-l border-line px-2 py-1 text-fg-muted transition-colors hover:text-fg"><X size={11} /></button>
              </li>))}</ul> : <p className="mt-2 text-xs text-fg-muted">Save a set-up to reuse it for your next walk.</p>}
          </section>
        </aside>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Recent sessions</h2>
          <Link to="/studio/earnings" className="text-sm text-sky hover:underline">All earnings</Link>
        </div>
        {sessions.length ? (
          <ul className="stagger grid gap-2.5 sm:grid-cols-2">
            {sessions.slice(0, 4).map((x) => (
              <li key={x.id} className="flex min-w-0 items-center justify-between gap-4 rounded-card border border-line bg-ink-800 px-4 py-3 transition-colors hover:border-sky/60">
                <span className="min-w-0 truncate">{x.title}{x.live && <span className="ml-2 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">Live now</span>}</span>
                <span className="shrink-0 text-sm text-fg-muted tabular-nums">{x.peak} peak · {usd(x.coins)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-fg-muted">Your sessions will appear here.</p>}
      </section>
    </div>
  )
}

function previewStream(cfg: Config): Stream {
  const art = (STREAMS.find((s) => s.cityId === cfg.cityId) ?? STREAMS[0]).art
  return { id: 'host-preview', cityId: cfg.cityId, hostId: 'h1', title: cfg.title, place: cfg.place, category: cfg.category, viewers: 0, startedMinAgo: 0, language: 'English', art }
}

function Studio({ cfg, onEnd }: { cfg: Config; onEnd: (s: Summary) => void }) {
  useAutoScreens()
  const sim = useLiveSim(cfg.cityId, 'You')
  const [mode] = useMode('web')
  const delaySecs = Math.max(useDelay((d) => d.seconds), delayFloor(cfg.category))
  const eng = useToolEngine({ seedKey: cfg.title, category: cfg.category, role: 'host', mode, delay: delaySecs })
  const [hostMode, setHostMode] = useState<HostMode>(cfg.hostMode)
  const [walking, setWalking] = useState(false)
  const [camera, setCamera] = useState(false)
  const [more, setMore] = useState(false)
  const [tab, setTab] = useState<'tools' | 'look' | 'route'>('tools')
  const hostVoice = useVoice((v) => v.host)
  useResultVoice(eng, hostVoice)
  const sug = useSuggestion(eng, hostMode === 'auto', walking)
  const [building, setBuilding] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [viewers, setViewers] = useState(14)
  const [peak, setPeak] = useState(14)

  const current = useRef(14)
  useEffect(() => {
    const t = window.setInterval(() => {
      const next = Math.max(8, current.current + Math.floor(Math.random() * 9) - 2)
      current.current = next
      setSeconds((n) => n + 1)
      setViewers(next)
      setPeak((p) => Math.max(p, next))
    }, 1000)
    return () => window.clearInterval(t)
  }, [])

  const lastChoice = [...sim.msgs].reverse().find((m) => m.kind === 'system' && m.text.startsWith('The room chose'))
  const lead = sim.round.votes[0] >= sim.round.votes[1] ? 0 : 1

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-5">
        <VideoSlot stream={previewStream(cfg)} label={hostMode === 'team' ? (camera ? 'Camera feed: Sam’s phone' : 'No camera yet') : 'Your camera'} className="rounded-[20px] ring-1 ring-line">
          <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
            <LiveBadge viewers={String(viewers)} />
            <span className="rounded-full bg-ink-950/75 px-3 py-1 text-xs font-semibold tabular-nums backdrop-blur">{clock(seconds)}</span>
          </div>
          <GiftToast bursts={sim.bursts} />
          <VideoEffects e={eng} />
          <PinLayer e={eng} armed={false} />
          <span className="absolute right-4 top-4 z-10 rounded-full bg-ink-950/75 px-3 py-1 text-xs font-semibold backdrop-blur">Viewers see this 4 s later</span>
          <VoiceBadge className="absolute bottom-4 left-4 z-10" />
        </VideoSlot>

        <div className="flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-3.5 sm:p-4" data-testid="live-strip">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-xl font-bold leading-tight sm:text-2xl">{cfg.title}</h1>
              <p className="truncate text-sm text-fg-muted">{[cfg.place, cfg.noCity ? '' : CITIES.find((c) => c.id === cfg.cityId)?.name].filter(Boolean).join(', ')}</p>
            </div>
            <button
              type="button"
              onClick={() => onEnd({ seconds, peak, gifts: sim.giftCount, coins: sim.giftCoins })}
              className="shrink-0 whitespace-nowrap rounded-full border border-sun px-5 py-2.5 font-display text-sm font-bold text-sun-soft transition-colors hover:bg-sun hover:text-ink-950"
            >
              End session
            </button>
          </div>
          <dl className="grid grid-cols-3 gap-2" aria-label="Live numbers">
            {([['Watching', String(viewers)], ['Gifts', String(sim.giftCount)], ['Earned', usd(sim.giftCoins)]] as const).map(([k, v]) => (
              <div key={k} className="live-stat min-w-0 rounded-xl border border-line px-3 py-2">
                <dt className="text-[11px] text-fg-muted">{k}</dt>
                <dd key={v} className="live-num font-display text-xl font-bold leading-tight tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {hostMode === 'team' && <TeamPanel camera={camera} onCamera={setCamera} />}

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="seg" role="tablist" aria-label="Live controls" style={{ ['--n' as string]: 3, ['--k' as string]: ['tools', 'look', 'route'].indexOf(tab) }}>
            <span className="seg-dot" aria-hidden="true" />
            {([['tools', 'Tools'], ['look', 'Look'], ['route', 'Route']] as const).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} data-testid={`live-tab-${id}`} className="seg-b">
                {label}{id === 'tools' && eng.active && !eng.active.closed && <i className="seg-live" aria-label="On air" />}
              </button>
            ))}
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {(['auto', 'manual', 'team'] as const).map((m) => (
              <button key={m} type="button" aria-pressed={hostMode === m} onClick={() => setHostMode(m)} className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-200 active:scale-95 ${hostMode === m ? 'border-sun bg-sun text-ink-950' : 'border-line hover:border-sky'}`}>{m === 'auto' ? 'Solo, automatic' : m === 'manual' ? 'Solo, manual' : 'Team'}</button>
            ))}
            <VoiceToggle who="host" label="Sounds" />
          </div>
        </div>

        <div key={tab} className="pane-in flex flex-col gap-4" role="tabpanel">
          {tab === 'tools' && (
            <>
              <ToolCard e={eng} variant="host" className="tg-host" />
              {hostMode === 'auto' && (
                <section className="flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-4" aria-label="One button">
                  <OneButton s={sug} e={eng} />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <WalkingSwitch on={walking} onChange={setWalking} />
                    <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} className="rounded-full border border-line px-3.5 py-1.5 text-[13px] font-semibold transition-colors hover:border-sky">{more ? 'Hide' : 'More'} tools</button>
                  </div>
                </section>
              )}
              {(hostMode !== 'auto' || more) && <ToolLauncher e={eng} category={cfg.category} onBuild={() => setBuilding(true)} manageHref="#/studio/tools" />}
            </>
          )}
          {tab === 'look' && (
            <div className="grid gap-4 xl:grid-cols-2">
              <DelayDial category={cfg.category} />
              <ClipTool />
              <div className="xl:col-span-2"><TemplatePanel /></div>
            </div>
          )}
          {tab === 'route' && (
            <>
              <VoteCard round={sim.round} mode="host" />
              <div className="rounded-card border border-line bg-ink-800 p-4 sm:p-5">
                <h2 className="font-display text-lg font-bold">Route guidance</h2>
                <p className="mt-1 text-fg-muted">
                  {sim.round.resolved === null
                    ? <>The room is leaning toward <b className="text-fg">{sim.round.options[lead]}</b>.</>
                    : <>Head to <b className="text-fg">{sim.round.options[sim.round.resolved]}</b>. A new vote opens in a few seconds.</>}
                </p>
                {lastChoice && <p className="mt-2 text-sm text-fg-muted">Last decision: {lastChoice.text.replace('The room chose ', '').replace(' The host is heading there.', '')}</p>}
              </div>
            </>
          )}
        </div>
      </div>

      <ChatPanel
        msgs={sim.msgs}
        selfName="You, host"
        onSend={(t) => sim.send(t, 'You', 'host')}
        placeholder="Reply to the room"
        className="h-[560px] lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)] lg:max-h-[780px]"
      />

      {building && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/70 p-4 sm:p-8" role="dialog" aria-label="Tool builder" aria-modal="true">
          <button type="button" aria-label="Close" onClick={() => setBuilding(false)} className="fixed inset-0 cursor-default" />
          <div className="pop-in relative my-auto w-full max-w-[560px] rounded-card border border-line bg-ink-800 p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-xl font-bold">Tool builder</h2><button type="button" onClick={() => setBuilding(false)} className="rounded-full border border-line px-3 py-1 text-sm hover:border-sky">Close</button></div>
            <ToolBuilder category={cfg.category} onDone={() => setBuilding(false)} onLaunch={eng.launch} />
          </div>
        </div>
      )}
    </div>
  )
}

// The web Lives page: every live is a complete player. Watch, react, gift and chat without leaving the page.
import { useEffect, useState } from 'react'
import { ArrowsOut, ChatCircleDots, ClosedCaptioning, X } from '@phosphor-icons/react'
import { DotsIcon, MoreMenu, type Quality } from './LiveMenu'
import { VoiceToggle } from './tts'
import { VmPause } from './Pause'
import { cityOf, formatCount, hostOf, type Stream } from '../data/mock'
import { hasCues, useCues } from './useCues'
import { narrationOf } from '../data/live'
import { useExtra } from '../extra'
import { useDemo } from '../store'
import { useLiveSim } from '../hooks/useLiveSim'
import { VideoSlot } from '../components/VideoSlot'
import { ChatPanel } from '../components/ChatPanel'
import { Avatar } from '../components/ui'
import { VolumeControl } from '../video/sound'
import { useToolEngine } from './useToolEngine'
import { delayFloor, useDelay } from './delay'
import { useMode } from './store'
import { planOf } from '../data/plans'
import { GiftToast, PinLayer, VideoEffects } from './ui'
import { Gesture, LiveTheme } from './theme'
import { Cinema, CinemaTool } from './Cinema'
import { GlassCoins } from './CoinButton'
import { LikePill } from './Like'
import { isSensitive } from './swipe'

export function WebLive({ s, active, preload }: { s: Stream; active: boolean; preload: boolean }) {
  const host = hostOf(s.hostId)
  const [shown, setShown] = useState(!isSensitive(s))
  return (
    <section className="lives-item relative flex h-full w-full shrink-0 snap-start snap-always items-center justify-center [container-type:size]" data-testid="lives-item" data-live={s.id} aria-label={s.title}>
      <div className="flex flex-col gap-2" style={{ width: 'min(100cqw, max(300px, calc((100cqh - 76px) * 16 / 9)))' }}>
        {shown && active ? <Player s={s} /> : (
          <>
            <div className="relative overflow-hidden rounded-[18px] bg-black ring-1 ring-line">
              {shown ? <VideoSlot stream={s} player={preload} showLabel={false} soundButton={false} fit="contain" /> : (
                <div className="grid aspect-video w-full place-items-center bg-ink-950 px-6 text-center" data-testid="sensitive-gate">
                  <div><p className="text-lg font-bold">Sensitive live</p><p className="mt-1 text-sm text-fg-muted">{s.category}. Adults only.</p>
                    <button type="button" onClick={() => setShown(true)} className="mt-3 rounded-pill bg-sky px-5 py-2 text-sm font-bold text-ink-950" data-testid="sensitive-open">Watch anyway</button></div>
                </div>
              )}
            </div>
            <p className="truncate px-1 text-sm font-semibold">{s.title} <span className="font-normal text-fg-muted">· {host.name}</span></p>
          </>
        )}
      </div>
    </section>
  )
}

function Player({ s }: { s: Stream }) {
  const host = hostOf(s.hostId)
  const city = cityOf(s.cityId)
  const { coins, plan, spend, logGift, visit } = useDemo()
  const { followHosts, toggleHost } = useExtra()
  const following = followHosts.includes(host.id)
  useEffect(() => { visit(s.id) }, [visit, s.id])
  const cued = hasCues(s.id)
  const sim = useLiveSim(city.id, host.name, cued)
  const [mode] = useMode('web')
  const delaySecs = Math.max(useDelay((d) => d.seconds), delayFloor(s.category))
  const eng = useToolEngine({ seedKey: s.id, category: s.category, role: 'viewer', mode, simAudience: true, delay: cued ? 0 : delaySecs, auto: !cued })
  const cue = useCues(s.id, { host: host.name, sim, eng })
  const [chat, setChat] = useState(false)
  const [look, setLook] = useState(false)
  const [looks, setLooks] = useState(0)
  const [note, setNote] = useState('')
  const lookMax = planOf(plan).looks
  const toggleLook = () => { if (!look && looks >= lookMax) { setNote(lookMax === 0 ? 'Look here starts with Plus.' : `${planOf(plan).name} plan: ${lookMax} Look here per live.`); return } setLook((v) => !v) }
  const [cc, setCc] = useState(() => { try { return localStorage.getItem('valmart-cc') !== 'off' } catch { return true } })
  const toggleCc = () => setCc((v) => { try { localStorage.setItem('valmart-cc', v ? 'off' : 'on') } catch { /* private window */ } return !v })
  const [cap, setCap] = useState(0)
  useEffect(() => { const t = window.setInterval(() => setCap((n) => n + 1), 7000); return () => window.clearInterval(t) }, [])
  const lines = narrationOf(city.id)
  const line = cued ? { orig: cue.line ?? '', en: cue.line ?? '' } : lines[cap % lines.length]
  const [cinema, setCinema] = useState(false)
  const [menu, setMenu] = useState(false)
  const [fsMenu, setFsMenu] = useState(false)
  const [quality, setQuality] = useState<Quality>('Auto')
  const [capSize, setCapSize] = useState<'S' | 'M' | 'L'>(() => { try { return (localStorage.getItem('valmart-cc-size') as 'S' | 'M' | 'L') || 'M' } catch { return 'M' } })
  const setSize = (v: 'S' | 'M' | 'L') => { setCapSize(v); try { localStorage.setItem('valmart-cc-size', v) } catch { /* private window */ } }
  const cycleSize = () => setSize(capSize === 'S' ? 'M' : capSize === 'M' ? 'L' : 'S')
  const capText = capSize === 'S' ? 'text-[13px]' : capSize === 'L' ? 'text-[19px]' : 'text-[15px]'
  const moreMenu = (close: () => void) => <MoreMenu capSize={capSize} setSize={setSize} plan={plan} quality={quality} setQuality={setQuality} onClose={close} />
  const fsBtn = 'inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-md hover:border-sky'
  const onGift = (g: { id: string; name: string; emoji: string; cost: number }) => {
    if (!spend(g.cost)) return 'Not enough demo coins.'
    sim.sendGift(g, 'You'); logGift({ streamId: s.id, name: g.name, emoji: g.emoji, cost: g.cost })
    return `Sent ${g.name} to ${host.name}.`
  }
  const icon = 'lt-icon'
  return (
    <LiveTheme stream={s} plan={plan} className="">
      <div className="lives-card relative rounded-[20px] border border-line bg-ink-800 shadow-[0_24px_60px_-28px_rgba(0,0,0,.7)]">
        <div className="relative w-full overflow-hidden rounded-t-[19px] bg-black" data-testid="lives-video">
          <VideoSlot stream={s} player={!cinema} audio soundButton={false} showLabel={false} fit="contain" className="!rounded-none">
            <VmPause />
            {cc && line.en && <p key={cued ? line.en : cap} className={`fade-in pointer-events-none absolute inset-x-0 bottom-3 z-10 mx-auto w-fit max-w-[60%] rounded-lg bg-black/70 px-3 py-1.5 text-center font-medium text-white ${capText}`}>{line.en}</p>}
            <GiftToast bursts={sim.bursts} />
            <VideoEffects e={eng} />
            <PinLayer e={eng} armed={look || eng.pinArmed} onDone={() => { setLook(false); setLooks((n) => n + 1) }} />
            {!chat && <div className="pointer-events-none absolute bottom-28 left-3 top-3 z-[12] flex w-[330px] max-w-[60%] flex-col justify-end [&>*]:pointer-events-auto [&>*]:!ml-0"><CinemaTool e={eng} stream={s} onDemand /></div>}
            {chat && (
              <div className="pop-in cine-dark absolute bottom-3 left-3 top-3 z-[13] flex w-[290px] max-w-[60%] flex-col overflow-hidden rounded-2xl border border-white/20 bg-black/35 text-white backdrop-blur-xl" role="dialog" aria-label="Chat" data-testid="lives-chat">
                <button type="button" onClick={() => setChat(false)} aria-label="Close the chat" className="absolute right-2 top-2 z-10 grid h-7 w-7 place-items-center rounded-full bg-black/50 hover:bg-black/70"><X size={15} /></button>
                <ChatPanel msgs={sim.msgs} selfName="You" coins={coins} onGift={onGift} onSend={(t) => sim.send(t, 'You')} locked={eng.chatLock} className="min-h-0 flex-1 !rounded-none !border-0 !bg-transparent" />
              </div>
            )}
            <GlassCoins coins={coins} onGift={onGift} />
          </VideoSlot>
        </div>

        <div className="relative flex flex-wrap items-center gap-2 px-3 py-2.5" role="toolbar" aria-label="Live controls">
          <Avatar name={host.name} size={32} />
          <div className="min-w-[160px] flex-1">
            <p className="truncate text-[13.5px] font-semibold">{s.title}</p>
            <p className="truncate text-xs text-fg-muted">{host.name} · {formatCount(s.viewers)} watching</p>
          </div>
          <button type="button" onClick={() => toggleHost(host.id)} aria-pressed={following} data-testid="lives-follow" className={`shrink-0 rounded-pill px-3 py-1.5 text-xs font-bold ${following ? 'bg-ink-700' : 'bg-fg text-ink-950'}`}>{following ? 'Following' : 'Follow'}</button>
          <LikePill s={s} />
          <span className="flex items-center gap-1.5">
            <button type="button" onClick={() => setChat((v) => !v)} aria-pressed={chat} aria-label="Chat" title="Chat" data-testid="chat-btn" className={`${icon} ${chat ? 'is-on' : ''}`}><ChatCircleDots size={20} weight={chat ? 'fill' : 'regular'} /></button>
            <button type="button" onClick={toggleLook} aria-pressed={look} aria-label="Look here" title="Look here: tap the video to point at something" className={`${icon} ${look ? 'is-on' : ''}`}><Gesture name="look" size={20} /></button>
            <button type="button" onClick={toggleCc} aria-pressed={cc} aria-label="Captions" title="Captions" data-testid="cc-toggle" className={`${icon} ${cc ? 'is-on' : ''}`}><ClosedCaptioning size={20} weight={cc ? 'fill' : 'regular'} /></button>
            <VoiceToggle who="viewer" label="Read aloud" icon className={icon} />
            <VolumeControl className={icon} />
            <button type="button" onClick={() => { setMenu(false); setCinema(true) }} aria-label="Full screen" title="Full screen" data-testid="lives-full" className={icon}><ArrowsOut size={20} /></button>
            <button type="button" onClick={() => setMenu((v) => !v)} aria-pressed={menu} aria-label="More" title="More" data-testid="lives-more" className={`${icon} ${menu ? 'is-on' : ''}`}><DotsIcon /></button>
          </span>
          {note && <p role="status" className="w-full text-xs text-fg-muted">{note}</p>}
          {menu && moreMenu(() => setMenu(false))}
        </div>
      </div>
      {cinema && (
        <Cinema toolOnDemand stream={s} eng={eng} viewers={formatCount(s.viewers)} hostName={host.name} onExit={() => { setCinema(false); setFsMenu(false) }}
          cc={{ on: cc, toggle: toggleCc, size: capSize, cycle: cycleSize }}
          extra={<><button type="button" onClick={() => setFsMenu((v) => !v)} aria-pressed={fsMenu} aria-label="More" title="More" data-testid="fs-more" className={fsBtn}><DotsIcon /></button>{fsMenu && moreMenu(() => setFsMenu(false))}</>}
          coins={<GlassCoins coins={coins} onGift={onGift} />}
          bursts={<GiftToast bursts={sim.bursts} />}
          captions={cc && line.en ? <p key={cap} className={`fade-in max-w-[56ch] rounded-xl bg-ink-950/75 px-5 py-2.5 text-center font-medium backdrop-blur ${capText}`}>{line.en}</p> : null}
          chat={<ChatPanel msgs={sim.msgs} selfName="You" coins={coins} onGift={onGift} onSend={(t) => sim.send(t, 'You')} locked={eng.chatLock} className="!h-full !rounded-none !border-0 !bg-transparent" />}
        />
      )}
    </LiveTheme>
  )
}

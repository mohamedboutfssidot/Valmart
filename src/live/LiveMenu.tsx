// The "More" menu of the live controls (page bar and full screen): caption size, read aloud, video quality, picture in picture.
import { useState } from 'react'
import { CaretLeft, CaretRight, Check, ClosedCaptioning, Clock, GearSix, PictureInPicture, SlidersHorizontal, TextAa } from '@phosphor-icons/react'
import { planOf, type PlanId } from '../data/plans'
import { MODE_INFO, fmtDelay, modeOf } from './delay'

export const QUALITIES = ['Auto', '360p', '480p', '720p', '1080p', '1440p', '4K'] as const
export type Quality = (typeof QUALITIES)[number]
const HEIGHT: Record<string, number> = { '360p': 360, '480p': 480, '720p': 720, '1080p': 1080, '1440p': 1440, '4K': 2160 }
const MAX_BY_PLAN: Record<string, number> = { free: 720, plus: 1080, premium: 2160 }

export const DotsIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
)

export const CinemaIcon = ({ size = 20, filled = false }: { size?: number; filled?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2" fill={filled ? 'currentColor' : 'none'} fillOpacity=".2" /></svg>
)

// YouTube-like settings panel: a short list of rows, each opens a small list with a check on the chosen item.
const FONT = 'Roboto, "Segoe UI", system-ui, -apple-system, Arial, sans-serif'
const rowCls = 'flex h-10 w-full cursor-pointer items-center gap-3 px-3 text-left hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none'
const SIZES: { k: 'S' | 'M' | 'L'; l: string }[] = [{ k: 'S', l: 'Small' }, { k: 'M', l: 'Medium' }, { k: 'L', l: 'Large' }]
const NEED: Record<number, string> = { 1080: 'Plus', 1440: 'Premium', 2160: 'Premium' }

const heightOf = (q: Quality, plan: string) => (q === 'Auto' ? parseInt(planOf(plan as PlanId).quality, 10) || 720 : HEIGHT[q] || 0)
export const qualityBadge = (q: Quality, plan: string) => { const h = heightOf(q, plan); return h >= 2160 ? '4K' : h >= 1440 ? '2K' : h >= 1080 ? 'FHD' : h >= 720 ? 'HD' : '' }

/** The settings button: a gear with the quality on its corner, as on YouTube. */
export function SettingsButton({ quality, plan, open, onClick, className = '', testId = 'layout-btn' }: { quality: Quality; plan: string; open: boolean; onClick: () => void; className?: string; testId?: string }) {
  const badge = qualityBadge(quality, plan)
  return (
    <button type="button" onClick={onClick} aria-pressed={open} aria-haspopup="menu" aria-label="Settings" title="Settings" data-testid={testId} className={`relative ${className} ${open ? 'is-on' : ''}`}>
      <GearSix size={20} weight={open ? 'fill' : 'regular'} className={`transition-transform duration-300 ${open ? 'rotate-45' : ''}`} aria-hidden="true" />
      {badge && <span className="absolute -right-1 -top-1 rounded bg-[#e91916] px-1 text-[9px] font-extrabold leading-[14px] text-white" aria-hidden="true">{badge}</span>}
    </button>
  )
}

/** What you are watching right now: live, how far behind the host, and the picture size. */
export function StateChip({ behind, quality, plan, className = '' }: { behind: number; quality: Quality; plan: string; className?: string }) {
  const q = quality === 'Auto' ? `${heightOf(quality, plan)}p` : quality
  const m = behind > 0 ? MODE_INFO[modeOf(behind)].label : 'Live'
  return (
    <span className={`inline-flex h-8 items-center gap-2 rounded-pill bg-black/45 px-3 text-[12px] font-semibold text-white ${className}`} data-testid="live-state" title={behind > 0 ? `${m}: you are ${fmtDelay(behind)} behind the host. Your taps reach the host now.` : 'You are watching live, with no delay.'} style={{ fontFamily: FONT }}>
      <span className="flex items-center gap-1.5"><span className="h-2 w-2 animate-pulse rounded-full bg-[#e91916]" aria-hidden="true" />{behind > 0 ? m : 'LIVE'}</span>
      {behind > 0 && <span className="text-white/75">{fmtDelay(behind)} behind</span>}
      <span className="text-white/75">{q}</span>
    </span>
  )
}

type View = 'main' | 'size' | 'quality'

export function MoreMenu({ capSize, setSize, plan, quality, setQuality, onClose, className = '', capOn, setCapOn, behind = 0 }: {
  capSize: 'S' | 'M' | 'L'; setSize: (v: 'S' | 'M' | 'L') => void; plan: string
  quality: Quality; setQuality: (q: Quality) => void; onClose: () => void; className?: string
  capOn?: boolean; setCapOn?: (v: boolean) => void; behind?: number
}) {
  const [view, setView] = useState<View>('main')
  const [pipNote, setPipNote] = useState('')
  const max = MAX_BY_PLAN[plan] || 720
  const pip = () => {
    const v = document.querySelector('video')
    if (v && document.pictureInPictureEnabled) {
      if (document.pictureInPictureElement) void document.exitPictureInPicture().catch(() => undefined)
      else v.requestPictureInPicture().then(onClose).catch(() => setPipNote('Picture in picture is blocked by your browser.'))
    } else setPipNote('Picture in picture needs a real video stream. Not available in this demo scene.')
  }
  const back = (t: string) => (
    <button type="button" onClick={() => setView('main')} className="flex h-10 w-full items-center gap-2 border-b border-white/15 px-2 text-left font-medium hover:bg-white/10"><CaretLeft size={18} aria-hidden="true" />{t}</button>
  )
  const check = (on: boolean) => <span className="grid h-5 w-5 shrink-0 place-items-center">{on && <Check size={16} weight="bold" aria-hidden="true" />}</span>
  const val = (t: string) => <span className="ml-auto flex items-center gap-1 text-white/70">{t}<CaretRight size={14} aria-hidden="true" /></span>
  return (
    <div className={`pop-in absolute bottom-full right-2 z-30 mb-2 w-[300px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl py-1 text-[13px] font-medium text-white shadow-2xl ${className}`} style={{ fontFamily: FONT, background: 'rgba(28,28,28,.94)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }} role="menu" aria-label="Settings" data-testid="layout-menu">
      {view === 'main' && (<>
        {setCapOn && (
          <button type="button" role="menuitemcheckbox" aria-checked={!!capOn} onClick={() => setCapOn(!capOn)} className={rowCls} data-testid="menu-cc">
            <ClosedCaptioning size={20} aria-hidden="true" /><span>Captions</span>
            <span className={`ml-auto flex h-4 w-8 items-center rounded-full p-0.5 transition-colors ${capOn ? 'bg-white' : 'bg-white/30'}`} aria-hidden="true"><span className={`h-3 w-3 rounded-full transition-transform ${capOn ? 'translate-x-4 bg-[#1c1c1c]' : 'bg-white'}`} /></span>
          </button>
        )}
        <button type="button" role="menuitem" onClick={() => setView('size')} className={rowCls} data-testid="menu-size"><TextAa size={20} aria-hidden="true" /><span>Caption size</span>{val(SIZES.find((x) => x.k === capSize)?.l ?? 'Medium')}</button>
        <button type="button" role="menuitem" onClick={() => setView('quality')} className={rowCls} data-testid="menu-quality"><SlidersHorizontal size={20} aria-hidden="true" /><span>Quality</span>{val(quality === 'Auto' ? `Auto (${heightOf(quality, plan)}p)` : quality)}</button>
        <button type="button" role="menuitem" className={rowCls} data-testid="pip-btn" onClick={pip}><PictureInPicture size={20} aria-hidden="true" /><span>Picture in picture</span><span className="ml-auto text-white/70">Open</span></button>
        {pipNote && <p className="px-3 pb-1 pt-0.5 text-xs text-white/70" data-testid="pip-note">{pipNote}</p>}
        <div className="mt-1 flex items-center gap-3 border-t border-white/15 px-3 pb-1.5 pt-2 text-xs text-white/70" data-testid="menu-state"><Clock size={16} aria-hidden="true" />{behind > 0 ? `${MODE_INFO[modeOf(behind)].label}: ${fmtDelay(behind)} behind the host` : 'Live, no delay'}</div>
      </>)}
      {view === 'size' && (<>
        {back('Caption size')}
        {SIZES.map((z) => <button key={z.k} type="button" role="menuitemradio" aria-checked={capSize === z.k} onClick={() => { setSize(z.k); setView('main') }} className={rowCls}>{check(capSize === z.k)}<span>{z.l}</span></button>)}
      </>)}
      {view === 'quality' && (<>
        {back('Quality')}
        {QUALITIES.slice().reverse().map((q) => {
          const h = HEIGHT[q] || 0, lock = h > max
          return (
            <button key={q} type="button" role="menuitemradio" aria-checked={quality === q} disabled={lock} data-testid={`q-${q}`} title={lock ? `${q} needs ${NEED[h] ?? 'Plus'}` : `Video quality ${q}`} onClick={() => { setQuality(q); setView('main') }} className={`${rowCls} disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent`}>
              {check(quality === q)}<span>{q === 'Auto' ? `Auto (${heightOf(q, plan)}p)` : q}</span>{lock && <span className="ml-auto rounded bg-white/15 px-1.5 text-[10px] font-bold">{NEED[h] ?? 'Plus'}</span>}
            </button>
          )
        })}
      </>)}
    </div>
  )
}

export const qualityLabel = (q: Quality, plan: string) => (q === 'Auto' ? planOf(plan as PlanId).quality : q)

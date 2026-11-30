// Phone tour. It starts the first time an account opens the app. Each step opens the screen it talks about
// and points at the block (the tab, the bell, the Go live button).
import { useEffect } from 'react'
import { create } from 'zustand'
import { useDemo } from '../store'
import { openStudioSection, type Sec } from './Studio'

export interface TourStep { tab: 'explore' | 'categories' | 'studio' | 'hub' | 'me'; title: string; text: string; target: string; section?: Sec; host?: boolean }
const nav = (t: string) => `nav[aria-label="Main"] [data-tab="${t}"]`
export const TOUR: TourStep[] = [
  { tab: 'explore', title: 'Explore', text: 'Lives happening now, replays and picks for you. Tap a live to watch it. Use the search and the filters to narrow down.', target: nav('explore') },
  { tab: 'explore', title: 'Notifications', text: 'Nothing pops up on screen. Tap the bell: trip reminders, group invitations, messages and live links are all in one small window.', target: '[data-testid="bell"]' },
  { tab: 'categories', title: 'Categories', text: 'Browse every type of live, from food to nature to night walks. This tab is always one tap away, from any page.', target: nav('categories') },
  { tab: 'studio', section: 'overview', host: true, title: 'Studio overview', text: 'Your balance, quick actions, key numbers and what is next. The icon bar under the title opens the other tools: swipe it or the page.', target: nav('studio') },
  { tab: 'studio', section: 'golive', host: true, title: 'Go live', text: 'Set the title, the starting point, the category and a cover. You see what viewers will see. Tap Start and your camera turns on. You can browse the app while you are live: a red bar brings you back.', target: '[data-testid="studio-golive"]' },
  { tab: 'hub', title: 'More', text: 'Your group and its chat, trip requests, Following, saved lives, wallet and settings. Tap Categories or any tab at any time to leave a page.', target: nav('hub') },
  { tab: 'me', title: 'Profile', text: 'Your account, your coins, and (for hosts) your past lives, saved as replays when you stop a live. Switch between viewer and host here.', target: nav('me') },
  { tab: 'explore', title: 'Watch and browse', text: 'In a live, tap the mini player button. The live shrinks to a small window while you keep browsing. Tap the window to expand it.', target: nav('explore') },
]
export const stepsFor = (host: boolean) => TOUR.filter((s) => !s.host || host)

const KEY = (uid: string) => `valmart-mtour:${uid}`
const done = (uid: string) => { try { return localStorage.getItem(KEY(uid)) === '1' } catch { return false } }
export const useMTour = create<{ step: number | null; start: () => void; go: (n: number | null) => void }>((set) => ({ step: null, start: () => set({ step: 0 }), go: (n) => set({ step: n }) }))
export const startPhoneTour = () => useMTour.getState().start()

export function PhoneTour() {
  const user = useDemo((s) => s.user)
  const { step, go } = useMTour()
  const steps = stepsFor(!!user?.isHost)
  const uid = user?.id ?? ''
  // first time this account opens the app
  useEffect(() => {
    if (!uid || done(uid)) return
    const t = window.setTimeout(() => useMTour.getState().start(), 1400)
    return () => window.clearTimeout(t)
  }, [uid])
  // point at the block of the current step, once its screen is open
  useEffect(() => {
    if (step === null) return
    const st = steps[step]; if (!st) return
    if (st.section) openStudioSection(st.section)
    let el: Element | null = null
    const t = window.setTimeout(() => { el = document.querySelector(st.target); el?.classList.add('vm-tip-target') }, 420)
    return () => { window.clearTimeout(t); el?.classList.remove('vm-tip-target') }
  }, [step, steps])
  if (step === null || !user) return null
  const st = steps[step]; if (!st) return null
  const finish = () => { try { localStorage.setItem(KEY(uid), '1') } catch { /* ignore */ } go(null) }
  const last = step === steps.length - 1
  return (
    <div role="dialog" aria-label="App tour" data-testid="m-tour" className="fade-in absolute inset-x-3 bottom-3 z-[90] rounded-3xl border border-sun/60 bg-ink-800 p-4 shadow-[0_18px_50px_rgba(0,0,0,.6)]">
      <div className="flex items-center gap-1.5" aria-hidden="true">{steps.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-sun' : 'w-1.5 bg-line'}`} />)}</div>
      <h2 className="mt-2.5 font-display text-lg font-bold">{st.title}</h2>
      <p className="mt-1 text-[14px] leading-snug text-fg-muted">{st.text}</p>
      <div className="mt-3.5 flex items-center gap-2 text-sm font-bold">
        <button type="button" onClick={finish} className="px-2 py-2 text-fg-muted">Skip</button>
        {step > 0 && <button type="button" onClick={() => go(step - 1)} className="rounded-full border border-line px-4 py-2">Back</button>}
        <button type="button" data-testid="m-tour-next" onClick={() => (last ? finish() : go(step + 1))} className="ml-auto rounded-full bg-sun px-5 py-2 text-ink-950 active:scale-95">{last ? 'Done' : 'Next'}</button>
      </div>
    </div>
  )
}

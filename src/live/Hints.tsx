import { useEffect, useState } from 'react'

// [title, text, where it is on the screen]: the tip points at that block while it is shown
const STEPS: [string, string, string][] = [
  ['Stay here / Move on', 'Tell the host whether you want to stay or move. Your vote counts the same on every plan.', 'button[aria-label="Stay here"]'],
  ['Look here', 'Point at something in the video. It starts with Plus (5 per live) and is unlimited on Premium.', 'button[aria-label="Look here"]'],
  ['Gift and Poll', 'Open them next to the chat box.', '[data-testid="gift-btn"]'],
  ['Watch and browse at the same time', 'Tap the mini player button. The live keeps playing in a small window while you look around the app. Tap the window to go back, or its X to close it.', '[data-testid="m-mini"],[data-testid="mini-btn"]'],
  ['Watching with a group?', 'On your phone, tap the chat bubble at the top right. A number shows new group messages. When the leader picks a live, you get a notification with a Join button.', '[data-testid="group-fab"]'],
  ['Move around, stay with the live', 'Leave the live page and a small floating player keeps the live going. Tap it to come back, or leave the live without leaving the group.', '[data-testid="group-mini"],[data-testid="mini-live"],[data-testid="m-mini-window"]'],
  ['Booked a private trip?', 'A live made for your trip request is only for you and your group. It never appears in Live now. Open it from your Notifications or from your request.', '[data-testid="bell"]'],
  ['Nothing pops up on screen', 'Every alert is in one small window: tap the bell at the top. Trip reminders, group invitations, new messages and live links wait there, each with a button to act. Use Mark all read to clear the number.', '[data-testid="bell"]'],
  ['Hosts: browse while you are live', 'During your live, tap Browse the app (or Browse the platform). Your camera keeps running. A red bar at the bottom brings you back with Return. Stop the live and it is saved as a replay in your Studio and on your profile.', '[data-testid="host-return"],[data-testid="studio-golive"]'],
  ['Hosts: your live, your way', 'In Studio, Go live: set the title (with ideas), starting point, category and cover. The page shows what viewers will see and the tools of your type. Your camera starts when you tap Start.', '[data-testid="studio-golive"],[data-testid="m-golive-start"]'],
]
const KEY = 'valmart-hints-done'
const seen = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }

export function Hints({ className = '' }: { className?: string }) {
  const [i, setI] = useState(0)
  const [on, setOn] = useState(() => !seen())
  // point at the block this tip is about
  useEffect(() => {
    if (!on) return
    let el: Element | null = null
    for (const q of STEPS[i]![2].split(',')) { const f = document.querySelector(q); if (f && (f as HTMLElement).offsetParent !== null) { el = f; break } }
    el?.classList.add('vm-tip-target')
    return () => el?.classList.remove('vm-tip-target')
  }, [i, on])
  if (!on) return null
  const done = () => { try { localStorage.setItem(KEY, '1') } catch { /* ignore */ } setOn(false) }
  const last = i === STEPS.length - 1
  return (
    <div role="dialog" aria-label="Quick tips" data-testid="hints" className={`fade-in absolute z-30 w-[min(290px,92%)] rounded-2xl border border-sky/40 bg-white p-3.5 text-[#0a1b2d] shadow-[0_18px_50px_-12px_rgba(36,177,244,.55)] ${className}`}>
      <p className="text-[11px] font-bold uppercase tracking-wide text-[#1a8fc7]">Tip {i + 1} of {STEPS.length}</p>
      <p className="mt-0.5 font-semibold">{STEPS[i]![0]}</p>
      <p className="mt-1 text-[13px] leading-snug text-[#3b5368]">{STEPS[i]![1]}</p>
      <div className="mt-3 flex items-center justify-between text-[13px] font-bold">
        <button type="button" onClick={done} className="text-[#4a6076]">Skip</button>
        <button type="button" onClick={() => (last ? done() : setI(i + 1))} data-testid="hints-next" className="rounded-pill bg-[#24B1F4] px-4 py-1.5 text-white">{last ? 'Got it' : 'Next'}</button>
      </div>
    </div>
  )
}

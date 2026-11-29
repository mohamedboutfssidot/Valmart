// A button to jump between the two demo accounts (viewer and host), on the web profile and in the account menu.
import { useNavigate } from 'react-router-dom'
import { ArrowsLeftRight } from '@phosphor-icons/react'
import { useDemo } from '../store'

export function useSwitch() {
  const user = useDemo((s) => s.user)
  const sw = useDemo((s) => s.switchAccount)
  const nav = useNavigate()
  if (!user?.demo) return null
  const toHost = user.demo !== 'host'
  return { toHost, label: toHost ? 'Switch to the host account (Léa)' : 'Switch to the viewer account (Nadia)', go: () => { const n = sw(); if (n) nav(n.isHost ? '/studio' : '/app') } }
}

export function SwitchAccountCard() {
  const s = useSwitch()
  if (!s) return null
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-ink-800 p-4" data-testid="switch-card">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink-900 text-sky"><ArrowsLeftRight size={20} /></span>
      <span className="min-w-0 flex-1"><b className="block">{s.toHost ? 'You are the viewer' : 'You are the host'}</b><span className="text-sm text-fg-muted">Try both sides: the viewer watches and asks, the host goes live and answers.</span></span>
      <button type="button" onClick={s.go} data-testid="switch-account" className="rounded-full bg-sun px-4 py-2 text-sm font-bold text-ink-950 hover:bg-sun-soft">{s.toHost ? 'Switch to host' : 'Switch to viewer'}</button>
    </section>
  )
}

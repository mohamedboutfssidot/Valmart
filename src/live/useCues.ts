import { useEffect, useRef } from 'react'
import { CUES, type Cue } from '../data/cues'
import { VIEWERS } from '../data/live'
import { useClock } from '../video/clock'
import { giftById } from './coins'
import { toolById } from './tools'
import { speak, useVoice } from './tts'
import type { ToolEngine } from './useToolEngine'
import type { useLiveSim } from '../hooks/useLiveSim'

/** True when a live has its own moments written for its video: random chat, gifts and tools are then turned off. */
export const hasCues = (id: string) => !!CUES[id]

/** Plays the moments of a recorded live as its video runs, and returns the caption on screen. */
export function useCues(id: string, { sim, eng, host, on = true }: { sim: ReturnType<typeof useLiveSim>; eng?: ToolEngine; host: string; on?: boolean }) {
  const cues = on ? CUES[id] : undefined
  const t = useClock((s) => s.at[id])
  const last = useRef(-1)
  const done = useRef(new Set<number>())
  const api = useRef({ sim, eng })
  api.current = { sim, eng }

  useEffect(() => {
    if (!cues || t === undefined) return
    if (t < last.current) last.current = -1 // the clip started again
    const due = cues.map((c, i) => [c, i] as [Cue, number]).filter(([c]) => c.at <= t && c.at > last.current)
    last.current = t
    for (const [c, i] of due) {
      if (c.say) { if (useVoice.getState().viewer) speak(c.say) ; continue }
      // tools, gifts and messages happen once per visit, so a looping clip does not repeat them
      if (done.current.has(i)) continue
      done.current.add(i)
      const who = VIEWERS[(i + id.length) % VIEWERS.length]
      if (c.gift) {
        api.current.sim.sendGift(giftById(c.gift), who.name, c.message)
        if (c.message && useVoice.getState().viewer) speak(`${who.name} says: ${c.message}`, 'en-US', { queue: true })
      }
      if (c.host) api.current.sim.send(c.host, host, 'host')
      if (c.hearts) api.current.sim.fireBurst('❤️', who.name, 'hearts')
      // three viewers point at the same spot, so the pin shows how many
      if (c.look) for (let k = 0; k < 3; k++) api.current.eng?.otherPin(c.look[0] + k, c.look[1] - k)
      if (c.chat) api.current.sim.send(c.chat, who.name)
      const base = c.tool ? toolById(c.tool) : undefined
      if (base && api.current.eng) {
        if (c.prompt && useVoice.getState().viewer) speak(c.prompt, 'en-US', { queue: true })
        api.current.eng.launch({
          ...base, prompt: c.prompt ?? base.prompt, options: c.options ?? base.options, seconds: 15,
          answers: undefined, sound: undefined, effect: c.effect ?? null,
          reveal: c.reveal ? { text: c.reveal } : undefined,
          lean: c.options ? c.options.map((_, k) => 3 - (k % 3)) : base.lean,
        }, true)
      }
    }
  }, [cues, id, t, host])

  const said = cues?.filter((c) => c.say && c.at <= (t ?? 0))
  return { line: said?.length ? said[said.length - 1].say! : null, has: !!cues }
}

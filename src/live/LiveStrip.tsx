import { useEffect, useState } from 'react'
import { cityOf, type Stream } from '../data/mock'
import { kitFor, type Kit } from './tools'

const PLACE: Partial<Record<Kit, 'secret' | 'area'>> = { hidden: 'secret', fear: 'area', adventure: 'area', nature: 'area' }
const TZ: Record<string, string> = { paris: 'Europe/Paris', nyc: 'America/New_York', tokyo: 'Asia/Tokyo', marrakech: 'Africa/Casablanca', rome: 'Europe/Rome', istanbul: 'Europe/Istanbul', rio: 'America/Sao_Paulo', kyoto: 'Asia/Tokyo' }
const localTime = (id: string) => { try { return new Date().toLocaleTimeString('en-GB', { timeZone: TZ[id], hour: '2-digit', minute: '2-digit' }) } catch { return '' } }

/** One mono line over the video: place, local time, viewers, signal. Secret lives hide the exact place. */
export function LiveStrip({ stream, viewers, className = '' }: { stream: Stream; viewers?: string; className?: string }) {
  const [, tick] = useState(0)
  useEffect(() => { const t = window.setInterval(() => tick((n) => n + 1), 30000); return () => window.clearInterval(t) }, [])
  const city = cityOf(stream.cityId)
  const place = PLACE[kitFor(stream.category)]
  const where = place === 'secret' ? 'Secret spot' : place === 'area' ? city.name : `${city.name} · ${stream.place}`
  return (
    <p className={`live-mono pointer-events-none !text-[11px] [text-shadow:0_1px_6px_rgba(0,0,0,.6)] ${className}`} data-testid="live-strip">
      {where}{place === 'secret' ? '' : ` · ${localTime(city.id)} local`}{viewers ? ` · ${viewers}` : ''} · Signal good
    </p>
  )
}

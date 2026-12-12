import type { Category } from '../../data/mock'
import { delayFloor } from '../delay'
import { useDelay } from '../delay'
import { useOverlay } from '../overlay/templates'
import { FILTERS, useEdit, type Aspect, type Quality } from './adjust'

/** A ready-made set-up: filter, picture shape, quality, delay and template in one tap. */
export interface Pack {
  id: string
  name: string
  blurb: string
  filter: string
  aspect: Aspect
  height: Quality['height']
  fps: Quality['fps']
  delay: number
  template: string
  tags: string[]
  /** categories this pack is best for */
  for: Category[]
  note?: string
}

export const PACKS: Pack[] = [
  { id: 'night-walk', name: 'Night city walk', blurb: 'Lifts dark streets, keeps a short safety delay.', filter: 'night', aspect: '16:9', height: 720, fps: 30, delay: 10, template: 'explorer', tags: ['Night boost', '16:9', '720p', '10 s'], for: ['Night Exploration', 'Urban Exploration', 'Hidden Places', 'Adventure'] },
  { id: 'haunted', name: 'Dark and eerie', blurb: 'Deep contrast and grain, with time to cover faces and plates.', filter: 'cinema', aspect: '16:9', height: 720, fps: 24, delay: 20, template: 'edge', tags: ['Cinema', '16:9', '720p', '20 s'], for: ['Horror', 'Haunted & Abandoned', 'Survival-Style'] },
  { id: 'street-food', name: 'Market and street food', blurb: 'Warm colour, no delay so people can order with you.', filter: 'warm', aspect: '16:9', height: 720, fps: 30, delay: 0, template: 'clean', tags: ['Golden hour', '16:9', '720p', 'Live'], for: ['Street Food Market', 'Food Journey', 'Kitchen & Restaurant', 'Travel Guide', 'A Day with a Local'] },
  { id: 'phone-first', name: 'Phone first', blurb: 'Vertical picture for viewers on a phone.', filter: 'vivid', aspect: '9:16', height: 720, fps: 30, delay: 0, template: 'glass', tags: ['Vivid', '9:16', '720p', 'Live'], for: ['Nightlife & Music', 'Sports & Fitness', 'Language & Lessons', 'Family Life'] },
  { id: 'nature', name: 'Nature and wildlife', blurb: 'Rich colour and sharp detail. Full HD if your upload allows.', filter: 'vivid', aspect: '16:9', height: 1080, fps: 30, delay: 0, template: 'safe', tags: ['Vivid', '16:9', '1080p', 'Live'], for: ['Wildlife & Safari', 'Nature Walk', 'Weather & Storms', 'Farm & Field Work', 'Luxury'] },
  { id: 'work-craft', name: 'Work and craft', blurb: 'Clean, honest colour with a short delay to protect people at work.', filter: 'cool', aspect: '16:9', height: 720, fps: 30, delay: 20, template: 'clean', tags: ['Fresh', '16:9', '720p', '20 s'], for: ['Working Lives', 'Craft & Workshop', 'Educational Tour', 'Cultural Tour'] },
  { id: 'gallery', name: 'Gallery and heritage', blurb: 'Soft colour and a calm frame for museums and old places.', filter: 'soft', aspect: '16:9', height: 720, fps: 24, delay: 10, template: 'glass', tags: ['Soft', '16:9', '720p', '10 s'], for: ['Art & Museums', 'History & Heritage', 'Relax / Ambient', 'Discovery'] },
  { id: 'event', name: 'Event stage', blurb: 'Sharp, colourful picture with a news-style template.', filter: 'vivid', aspect: '16:9', height: 1080, fps: 30, delay: 10, template: 'report', tags: ['Vivid', '16:9', '1080p', '10 s'], for: ['Festival / Event', 'Transport Journey'] },
  { id: 'emergency', name: 'Emergency and rescue', blurb: 'Light, steady picture. Minimum 30 s delay is enforced.', filter: 'natural', aspect: '16:9', height: 480, fps: 24, delay: 30, template: 'safe', tags: ['Natural', '16:9', '480p', '30 s'], for: ['Emergency & Rescue'], note: 'Cover faces, plates and screens before you start.' },
  { id: 'alone', name: 'Living alone', blurb: 'Gentle look, at least 10 s so your address never shows.', filter: 'soft', aspect: '16:9', height: 480, fps: 24, delay: 20, template: 'safe', tags: ['Soft', '16:9', '480p', '20 s'], for: ['Living Alone'], note: 'Cover windows and mail before you start.' },
  { id: 'low-data', name: 'Low data', blurb: 'Small upload for a weak connection. Works anywhere.', filter: 'natural', aspect: '16:9', height: 480, fps: 24, delay: 10, template: 'clean', tags: ['Natural', '16:9', '480p', '10 s'], for: [] },
  { id: 'cinematic', name: 'Cinematic', blurb: 'Film look for stories you want to remember.', filter: 'cinema', aspect: '16:9', height: 1080, fps: 24, delay: 20, template: 'glass', tags: ['Cinema', '16:9', '1080p', '20 s'], for: ['Adventure', 'Luxury', 'Hidden Places'] },
]

export const packFor = (cat: Category) => PACKS.filter((p) => p.for.includes(cat))

/** The delay this pack will really use: never under the category minimum. */
export const packDelay = (p: Pack, cat: Category) => Math.max(p.delay, delayFloor(cat))

export function applyPack(p: Pack, cat: Category) {
  const e = useEdit.getState()
  if (FILTERS.some((f) => f.id === p.filter)) e.applyFilter(p.filter)
  e.setFrame({ aspect: p.aspect })
  e.setQuality({ height: p.height, fps: p.fps })
  useDelay.getState().set(packDelay(p, cat))
  useOverlay.getState().patch({ templateId: p.template, on: true })
}

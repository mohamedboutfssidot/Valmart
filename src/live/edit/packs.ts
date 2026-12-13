import type { Category } from '../../data/mock'
import { useOverlay } from '../overlay/templates'
import { useDemo } from '../../store'
import { FILTERS, useEdit, type Aspect, type Quality } from './adjust'

/** A ready-made set-up: filter, picture shape, quality and template in one tap. */
export interface Pack {
  id: string
  name: string
  blurb: string
  filter: string
  aspect: Aspect
  height: Quality['height']
  fps: Quality['fps']
  template: string
  tags: string[]
  /** categories this pack is best for */
  for: Category[]
}

export const PACKS: Pack[] = [
  { id: 'night-walk', name: 'Night city walk', blurb: 'Lifts dark streets without noise.', filter: 'night', aspect: '16:9', height: 720, fps: 30, template: 'explorer', tags: ['Night boost', '16:9', '720p'], for: ['Night Exploration', 'Urban Exploration', 'Hidden Places', 'Adventure'] },
  { id: 'haunted', name: 'Dark and eerie', blurb: 'Deep contrast and a little grain for dark, tense places.', filter: 'cinema', aspect: '16:9', height: 720, fps: 24, template: 'edge', tags: ['Cinema', '16:9', '720p'], for: ['Horror', 'Haunted & Abandoned', 'Survival-Style'] },
  { id: 'street-food', name: 'Market and street food', blurb: 'Warm, appetising colour for stalls and kitchens.', filter: 'warm', aspect: '16:9', height: 720, fps: 30, template: 'clean', tags: ['Golden hour', '16:9', '720p'], for: ['Street Food Market', 'Food Journey', 'Kitchen & Restaurant', 'Travel Guide', 'A Day with a Local'] },
  { id: 'phone-first', name: 'Phone first', blurb: 'Vertical picture for viewers on a phone.', filter: 'vivid', aspect: '9:16', height: 720, fps: 30, template: 'glass', tags: ['Vivid', '9:16', '720p'], for: ['Nightlife & Music', 'Sports & Fitness', 'Language & Lessons', 'Family Life'] },
  { id: 'nature', name: 'Nature and wildlife', blurb: 'Rich colour and sharp detail. Full HD if your upload allows.', filter: 'vivid', aspect: '16:9', height: 1080, fps: 30, template: 'safe', tags: ['Vivid', '16:9', '1080p'], for: ['Wildlife & Safari', 'Nature Walk', 'Weather & Storms', 'Farm & Field Work', 'Luxury'] },
  { id: 'work-craft', name: 'Work and craft', blurb: 'Clean, honest colour for people at work.', filter: 'cool', aspect: '16:9', height: 720, fps: 30, template: 'clean', tags: ['Fresh', '16:9', '720p'], for: ['Working Lives', 'Craft & Workshop', 'Educational Tour', 'Cultural Tour'] },
  { id: 'gallery', name: 'Gallery and heritage', blurb: 'Soft colour and a calm frame for museums and old places.', filter: 'soft', aspect: '16:9', height: 720, fps: 24, template: 'glass', tags: ['Soft', '16:9', '720p'], for: ['Art & Museums', 'History & Heritage', 'Relax / Ambient', 'Discovery'] },
  { id: 'event', name: 'Event stage', blurb: 'Sharp, colourful picture with a news-style template.', filter: 'vivid', aspect: '16:9', height: 1080, fps: 30, template: 'report', tags: ['Vivid', '16:9', '1080p'], for: ['Festival / Event', 'Transport Journey'] },
  { id: 'emergency', name: 'Emergency and rescue', blurb: 'Light, steady picture that stays smooth on any connection.', filter: 'natural', aspect: '16:9', height: 480, fps: 24, template: 'safe', tags: ['Natural', '16:9', '480p'], for: ['Emergency & Rescue'] },
  { id: 'alone', name: 'Living alone', blurb: 'Gentle look for quiet, everyday moments.', filter: 'soft', aspect: '16:9', height: 480, fps: 24, template: 'safe', tags: ['Soft', '16:9', '480p'], for: ['Living Alone'] },
  { id: 'low-data', name: 'Low data', blurb: 'Small upload for a weak connection. Works anywhere.', filter: 'natural', aspect: '16:9', height: 480, fps: 24, template: 'clean', tags: ['Natural', '16:9', '480p'], for: [] },
  { id: 'cinematic', name: 'Cinematic', blurb: 'Film look for stories you want to remember.', filter: 'cinema', aspect: '16:9', height: 1080, fps: 24, template: 'glass', tags: ['Cinema', '16:9', '1080p'], for: ['Adventure', 'Luxury', 'Hidden Places'] },
]

export const packFor = (cat: Category) => PACKS.filter((p) => p.for.includes(cat))

export function applyPack(p: Pack) {
  const e = useEdit.getState()
  if (FILTERS.some((f) => f.id === p.filter)) e.applyFilter(p.filter)
  e.setFrame({ aspect: p.aspect })
  e.setQuality({ height: clampHeight(p.height, useDemo.getState().plan), fps: p.fps })
  useOverlay.getState().patch({ templateId: p.template, on: true })
}

/** Business rule: a Free host sends up to 720p. Plus and Premium unlock Full HD. */
export const hostMaxHeight = (plan: string): 720 | 1080 => (plan === 'free' ? 720 : 1080)
export const clampHeight = (h: Quality['height'], plan: string): Quality['height'] => (h > hostMaxHeight(plan) ? hostMaxHeight(plan) : h)

/** One favourite set-up per kind of live, kept on this device. */
const DKEY = 'valmart-pack-default'
export const getDefaults = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(DKEY) || '{}') as Record<string, string> } catch { return {} } }
export const setDefault = (cat: string, id: string | null) => { try { const d = getDefaults(); if (id) d[cat] = id; else delete d[cat]; localStorage.setItem(DKEY, JSON.stringify(d)) } catch { /* private mode */ } }

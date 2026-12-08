import type { Category } from './mock'

/**
 * How Valmart organises experiences. An experience is something real that is lived live, where the audience can take part.
 * It is not always about a person: it can be a place, a job, a life, an event, a challenge or a skill.
 * Every category belongs to exactly one family. Change the families here and every screen follows.
 */
export interface Family { id: string; title: string; short: string; about: string; examples: string; items: Category[] }

export const FAMILIES: Family[] = [
  { id: 'places', title: 'Places', short: 'A place', about: 'The place is the star. It can be famous, hidden or forgotten.', examples: 'A hidden courtyard, an old town, a night market',
    items: ['Discovery', 'Travel Guide', 'Hidden Places', 'Urban Exploration', 'History & Heritage', 'Art & Museums', 'Cultural Tour', 'Transport Journey', 'Luxury'] },
  { id: 'nature', title: 'Nature and weather', short: 'Nature', about: 'Wild spaces and the sky, live while they change.', examples: 'A forest at dawn, a safari, a storm coming in',
    items: ['Nature Walk', 'Wildlife & Safari', 'Weather & Storms', 'Relax / Ambient'] },
  { id: 'challenge', title: 'Adventure and fear', short: 'A challenge', about: 'Thrill, mystery and the unknown, with the room deciding what happens next.', examples: 'An abandoned hospital at night, a desert trail',
    items: ['Adventure', 'Survival-Style', 'Horror', 'Haunted & Abandoned', 'Night Exploration'] },
  { id: 'jobs', title: 'Jobs and work', short: 'A job', about: 'A working day, as it is really lived.', examples: 'A chef at midnight, a firefighter on call, a farmer, a potter',
    items: ['Emergency & Rescue', 'Kitchen & Restaurant', 'Farm & Field Work', 'Craft & Workshop'] },
  { id: 'lives', title: 'Real lives', short: 'A life', about: 'A day in someone else\u2019s life, anywhere in the world.', examples: 'Breaking stones in Pakistan, a young woman living alone in China',
    items: ['A Day with a Local', 'Working Lives', 'Living Alone', 'Family Life'] },
  { id: 'events', title: 'Food, culture and events', short: 'An event', about: 'Moments that happen once and bring people together.', examples: 'A festival, a street food market, a match, a concert',
    items: ['Food Journey', 'Street Food Market', 'Festival / Event', 'Nightlife & Music', 'Sports & Fitness'] },
  { id: 'learn', title: 'Learn', short: 'A skill', about: 'Learn by watching it done and asking questions.', examples: 'A language walk, a history tour, a lesson',
    items: ['Educational Tour', 'Language & Lessons'] },
]

export const familyOf = (c: Category) => FAMILIES.find((f) => f.items.includes(c))

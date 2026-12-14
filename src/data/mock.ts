// Mock data for the investor demo. Everything here is fictional.
// To plug a real clip into a live room later, set `video` on the stream
// (for example '/videos/paris-walk.mp4'). A stream without `video` shows the placeholder frame.

export const CATEGORIES = [
  'Discovery', 'Adventure', 'Horror', 'Night Exploration', 'Cultural Tour',
  'Food Journey', 'Nature Walk', 'Travel Guide', 'Hidden Places', 'Survival-Style',
  'Luxury', 'Urban Exploration', 'Festival / Event', 'Educational Tour', 'Relax / Ambient',
  // added in the November review: families that had no tools of their own
  'Street Food Market', 'Wildlife & Safari', 'Nightlife & Music', 'Art & Museums', 'History & Heritage',
  'Sports & Fitness', 'Weather & Storms', 'A Day with a Local', 'Transport Journey', 'Language & Lessons',
  // added in the December review: an experience is not only a place (jobs, real lives, mystery, making)
  'Haunted & Abandoned', 'Emergency & Rescue', 'Kitchen & Restaurant', 'Farm & Field Work', 'Craft & Workshop',
  'Working Lives', 'Living Alone', 'Family Life',
] as const
export type Category = (typeof CATEGORIES)[number]

export interface City { id: string; name: string; country: string; lat: number; lon: number }
export interface Host { id: string; name: string; cityId: string; languages: string[]; rating: number; sessions: number; founding?: boolean }
export interface Stream {
  id: string; cityId: string; hostId: string; title: string; place: string
  category: Category; viewers: number; startedMinAgo: number; language: string
  art: { from: string; to: string; seed: number }
  video?: string
}

export const CITIES: City[] = [
  { id: 'paris', name: 'Paris', country: 'France', lat: 48.86, lon: 2.35 },
  { id: 'nyc', name: 'New York', country: 'United States', lat: 40.71, lon: -74.0 },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', lat: 35.68, lon: 139.69 },
  { id: 'marrakech', name: 'Marrakech', country: 'Morocco', lat: 31.63, lon: -8.0 },
  { id: 'rome', name: 'Rome', country: 'Italy', lat: 41.9, lon: 12.5 },
  { id: 'istanbul', name: 'Istanbul', country: 'Türkiye', lat: 41.01, lon: 28.98 },
  { id: 'rio', name: 'Rio de Janeiro', country: 'Brazil', lat: -22.91, lon: -43.17 },
  { id: 'kyoto', name: 'Kyoto', country: 'Japan', lat: 35.01, lon: 135.77 },
  { id: 'lahore', name: 'Lahore', country: 'Pakistan', lat: 31.52, lon: 74.36 },
  { id: 'chengdu', name: 'Chengdu', country: 'China', lat: 30.57, lon: 104.07 },
]

export const HOSTS: Host[] = [
  { id: 'h1', name: 'Léa Marchand', cityId: 'paris', languages: ['French', 'English'], rating: 4.9, sessions: 212, founding: true },
  { id: 'h2', name: 'Marcus Reid', cityId: 'nyc', languages: ['English'], rating: 4.8, sessions: 168, founding: true },
  { id: 'h3', name: 'Aiko Tanaka', cityId: 'tokyo', languages: ['Japanese', 'English'], rating: 4.9, sessions: 304 },
  { id: 'h4', name: 'Yassine El Idrissi', cityId: 'marrakech', languages: ['Arabic', 'French', 'English'], rating: 4.8, sessions: 97, founding: true },
  { id: 'h5', name: 'Giulia Ferrante', cityId: 'rome', languages: ['Italian', 'English'], rating: 4.7, sessions: 141 },
  { id: 'h6', name: 'Mert Aydın', cityId: 'istanbul', languages: ['Turkish', 'English'], rating: 4.8, sessions: 120 },
  { id: 'h7', name: 'Camila Duarte', cityId: 'rio', languages: ['Portuguese', 'English'], rating: 4.9, sessions: 189 },
  { id: 'h8', name: 'Haruto Sato', cityId: 'kyoto', languages: ['Japanese', 'English'], rating: 5.0, sessions: 76 },
  { id: 'h9', name: 'Inès Duval', cityId: 'paris', languages: ['French', 'English'], rating: 4.8, sessions: 42 },
  { id: 'h10', name: 'Dan Okafor', cityId: 'nyc', languages: ['English'], rating: 4.9, sessions: 31 },
  { id: 'h11', name: 'Imran Qureshi', cityId: 'lahore', languages: ['Urdu', 'English'], rating: 4.9, sessions: 18 },
  { id: 'h12', name: 'Mei Lin', cityId: 'chengdu', languages: ['Mandarin', 'English'], rating: 4.8, sessions: 27 },
  { id: 'h13', name: 'Théo Girard', cityId: 'paris', languages: ['French', 'English'], rating: 4.9, sessions: 23 },
  { id: 'h14', name: 'Ana Beatriz Lima', cityId: 'rio', languages: ['Portuguese', 'English'], rating: 4.8, sessions: 29 },
  { id: 'h15', name: 'Kenji Mori', cityId: 'tokyo', languages: ['Japanese', 'English'], rating: 4.9, sessions: 35 },
  { id: 'h16', name: 'Selin Kaya', cityId: 'istanbul', languages: ['Turkish', 'English'], rating: 4.7, sessions: 21 },
  { id: 'h17', name: 'Carlos Mendez', cityId: 'nyc', languages: ['English', 'Spanish'], rating: 4.8, sessions: 26 },
  { id: 'h18', name: 'Hamid Berrada', cityId: 'marrakech', languages: ['Arabic', 'French'], rating: 4.8, sessions: 17 },
  { id: 'h19', name: 'Yuki Okada', cityId: 'kyoto', languages: ['Japanese', 'English'], rating: 4.9, sessions: 19 },
  { id: 'h20', name: 'Elena Rossi', cityId: 'rome', languages: ['Italian', 'English'], rating: 4.7, sessions: 24 },
]

export const ALL_STREAMS: Stream[] = [
  { id: 's1', cityId: 'paris', hostId: 'h1', title: 'Sunset walk from the Seine to the Eiffel Tower', place: 'Pont de l’Alma', category: 'Travel Guide', viewers: 1284, startedMinAgo: 34, language: 'English', art: { from: '#1c4a7a', to: '#f08a3c', seed: 3 } },
  { id: 's2', cityId: 'nyc', hostId: 'h2', title: 'Central Park, you pick the route', place: 'Bethesda Terrace', category: 'Discovery', viewers: 2310, startedMinAgo: 12, language: 'English', art: { from: '#14507a', to: '#5fc6b4', seed: 7 } },
  { id: 's3', cityId: 'tokyo', hostId: 'h3', title: 'Shibuya after midnight', place: 'Shibuya Crossing', category: 'Night Exploration', viewers: 3120, startedMinAgo: 51, language: 'Japanese', art: { from: '#2a1f5c', to: '#e0457b', seed: 11 } },
  { id: 's4', cityId: 'marrakech', hostId: 'h4', title: 'Jemaa el-Fna evening market and street food', place: 'Jemaa el-Fna', category: 'Food Journey', viewers: 876, startedMinAgo: 22, language: 'French', art: { from: '#7a3a1c', to: '#f2b24a', seed: 5 } },
  { id: 's5', cityId: 'rome', hostId: 'h5', title: 'Hidden courtyards behind the Pantheon', place: 'Rione Sant’Eustachio', category: 'Hidden Places', viewers: 642, startedMinAgo: 8, language: 'Italian', art: { from: '#5c3a2a', to: '#d9a066', seed: 9 } },
  { id: 's6', cityId: 'istanbul', hostId: 'h6', title: 'Ferry ride and the spice bazaar', place: 'Eminönü', category: 'Cultural Tour', viewers: 953, startedMinAgo: 41, language: 'English', art: { from: '#0f3d5e', to: '#e6704a', seed: 2 } },
  { id: 's7', cityId: 'rio', hostId: 'h7', title: 'Carnival rehearsal in Lapa', place: 'Arcos da Lapa', category: 'Festival / Event', viewers: 1740, startedMinAgo: 63, language: 'Portuguese', art: { from: '#0f5a4a', to: '#f2c94c', seed: 13 } },
  { id: 's8', cityId: 'kyoto', hostId: 'h8', title: 'Quiet morning in Gion', place: 'Hanamikoji Street', category: 'Relax / Ambient', viewers: 488, startedMinAgo: 17, language: 'English', art: { from: '#3a4a6a', to: '#f0b7c4', seed: 4 } },
  { id: 's9', cityId: 'paris', hostId: 'h1', title: 'Montmartre at golden hour', place: 'Sacré-Cœur steps', category: 'Discovery', viewers: 702, startedMinAgo: 19, language: 'French', art: { from: '#33406e', to: '#f4c07a', seed: 15 } },
  { id: 's10', cityId: 'nyc', hostId: 'h2', title: 'Brooklyn Bridge to DUMBO with street food stops', place: 'Brooklyn Bridge', category: 'Food Journey', viewers: 1190, startedMinAgo: 27, language: 'English', art: { from: '#1d3f6e', to: '#e8825a', seed: 17 } },
  { id: 's11', cityId: 'tokyo', hostId: 'h3', title: 'Quiet shrines of Yanaka', place: 'Yanaka Ginza', category: 'Cultural Tour', viewers: 540, startedMinAgo: 44, language: 'English', art: { from: '#3b3566', to: '#e9a0a8', seed: 19 } },
  { id: 's12', cityId: 'marrakech', hostId: 'h4', title: 'The souks at dawn, before the crowds', place: 'Souk Semmarine', category: 'Hidden Places', viewers: 310, startedMinAgo: 6, language: 'Arabic', art: { from: '#6a3322', to: '#f0a35a', seed: 21 } },
  { id: 's13', cityId: 'paris', hostId: 'h1', title: 'Catacombs district and the quiet streets above', place: 'Place Denfert-Rochereau', category: 'Horror', viewers: 486, startedMinAgo: 41, language: 'French', art: { from: '#1f2433', to: '#8a6f9e', seed: 46 } },
  { id: 's14', cityId: 'paris', hostId: 'h1', title: 'Luxury boutiques of Avenue Montaigne', place: 'Avenue Montaigne', category: 'Luxury', viewers: 933, startedMinAgo: 48, language: 'English', art: { from: '#2b2a4a', to: '#e3b86a', seed: 48 } },
  { id: 's15', cityId: 'paris', hostId: 'h1', title: 'Seine riverbanks, slow evening ambience', place: 'Quai de Montebello', category: 'Relax / Ambient', viewers: 620, startedMinAgo: 55, language: 'French', art: { from: '#254a6a', to: '#e9b5a0', seed: 50 } },
  { id: 's16', cityId: 'nyc', hostId: 'h2', title: 'Street art and rooftops of Bushwick', place: 'Bushwick Collective', category: 'Urban Exploration', viewers: 1470, startedMinAgo: 7, language: 'English', art: { from: '#2d3b52', to: '#ef7e5d', seed: 52 } },
  { id: 's17', cityId: 'nyc', hostId: 'h2', title: 'Skyline tour: how Manhattan was built', place: 'Battery Park', category: 'Educational Tour', viewers: 804, startedMinAgo: 14, language: 'English', art: { from: '#16466a', to: '#8fd0e8', seed: 54 } },
  { id: 's18', cityId: 'nyc', hostId: 'h2', title: 'Fall colors in Prospect Park', place: 'Prospect Park', category: 'Nature Walk', viewers: 402, startedMinAgo: 21, language: 'English', art: { from: '#3b5a2e', to: '#f0a34a', seed: 56 } },
  { id: 's19', cityId: 'tokyo', hostId: 'h3', title: 'Tsukiji outer market tasting walk', place: 'Tsukiji Outer Market', category: 'Food Journey', viewers: 2210, startedMinAgo: 28, language: 'Japanese', art: { from: '#5a2a3a', to: '#f2a65a', seed: 58 } },
  { id: 's20', cityId: 'tokyo', hostId: 'h3', title: 'Akihabara neon alleys, live Q&A', place: 'Akihabara Electric Town', category: 'Urban Exploration', viewers: 1860, startedMinAgo: 35, language: 'English', art: { from: '#2a1f5c', to: '#3fd0e0', seed: 60 } },
  { id: 's21', cityId: 'tokyo', hostId: 'h3', title: 'Mount Takao day hike, summit sunset', place: 'Takaosanguchi', category: 'Adventure', viewers: 730, startedMinAgo: 42, language: 'Japanese', art: { from: '#2f4a3a', to: '#f0b45a', seed: 62 } },
  { id: 's22', cityId: 'marrakech', hostId: 'h4', title: 'Atlas foothills by quad, first stop Agafay', place: 'Agafay Desert', category: 'Adventure', viewers: 512, startedMinAgo: 49, language: 'French', art: { from: '#7a4a22', to: '#f4cf7a', seed: 64 } },
  { id: 's23', cityId: 'marrakech', hostId: 'h4', title: 'Riad design and tile workshops', place: 'Bahia Palace', category: 'Educational Tour', viewers: 368, startedMinAgo: 56, language: 'English', art: { from: '#6a3a2a', to: '#e8b86a', seed: 66 } },
  { id: 's24', cityId: 'rome', hostId: 'h5', title: 'Colosseum underground, history in context', place: 'Colosseum', category: 'Educational Tour', viewers: 1380, startedMinAgo: 8, language: 'English', art: { from: '#5c3a2a', to: '#e3b27a', seed: 68 } },
  { id: 's25', cityId: 'rome', hostId: 'h5', title: 'Rome after dark, quiet piazzas', place: 'Piazza Navona', category: 'Night Exploration', viewers: 905, startedMinAgo: 15, language: 'Italian', art: { from: '#2a2440', to: '#e9a05a', seed: 70 } },
  { id: 's26', cityId: 'rome', hostId: 'h5', title: 'Villa Borghese gardens, slow morning', place: 'Villa Borghese', category: 'Nature Walk', viewers: 334, startedMinAgo: 22, language: 'Italian', art: { from: '#3b5a3a', to: '#f0d58a', seed: 72 } },
  { id: 's27', cityId: 'istanbul', hostId: 'h6', title: 'Basilica Cistern and old city stories', place: 'Sultanahmet', category: 'Horror', viewers: 771, startedMinAgo: 29, language: 'English', art: { from: '#1f2a3a', to: '#6a8fa0', seed: 74 } },
  { id: 's28', cityId: 'istanbul', hostId: 'h6', title: 'Grand Bazaar luxury jewelry hunt', place: 'Grand Bazaar', category: 'Luxury', viewers: 590, startedMinAgo: 36, language: 'Turkish', art: { from: '#4a2a2a', to: '#e8c26a', seed: 76 } },
  { id: 's29', cityId: 'rio', hostId: 'h7', title: 'Sugarloaf trail at sunrise', place: 'Urca Hill', category: 'Adventure', viewers: 1120, startedMinAgo: 43, language: 'Portuguese', art: { from: '#0f5a4a', to: '#f2e27a', seed: 78 } },
  { id: 's30', cityId: 'rio', hostId: 'h7', title: 'Favela rooftop murals, community walk', place: 'Santa Marta', category: 'Urban Exploration', viewers: 655, startedMinAgo: 50, language: 'Portuguese', art: { from: '#3a3a6a', to: '#ef8a5a', seed: 80 } },
  { id: 's31', cityId: 'kyoto', hostId: 'h8', title: 'Fushimi Inari at dawn, mountain trail', place: 'Fushimi Inari', category: 'Nature Walk', viewers: 1043, startedMinAgo: 57, language: 'English', art: { from: '#6a2a22', to: '#f0a05a', seed: 82 } },
  { id: 's32', cityId: 'kyoto', hostId: 'h8', title: 'Tea ceremony, ambient tatami room', place: 'Uji', category: 'Relax / Ambient', viewers: 276, startedMinAgo: 9, language: 'Japanese', art: { from: '#3a4a3a', to: '#d8e0a0', seed: 84 } },
  { id: 's33', cityId: 'kyoto', hostId: 'h8', title: 'Surviving Japan on a budget, practical tips', place: 'Kyoto Station', category: 'Survival-Style', viewers: 432, startedMinAgo: 16, language: 'English', art: { from: '#2a3a5a', to: '#9fd0b4', seed: 86 } },
  { id: 's34', cityId: 'paris', hostId: 'h1', title: 'Paris Marathon route preview, live run', place: 'Bastille', category: 'Festival / Event', viewers: 1590, startedMinAgo: 23, language: 'English', art: { from: '#3a1f4a', to: '#f06a8a', seed: 88 } },
  { id: 's35', cityId: 'nyc', hostId: 'h2', title: 'Hidden speakeasies of the Lower East Side', place: 'Orchard Street', category: 'Hidden Places', viewers: 840, startedMinAgo: 30, language: 'English', art: { from: '#2a2438', to: '#d0944a', seed: 90 } },
  // Experiences that are not only places: jobs, real lives, mystery, making. Sample data, shown with the host's consent.
  { id: 'n1', cityId: 'paris', hostId: 'h9', title: 'Night shift in a bistro kitchen', place: 'A bistro in Le Marais', category: 'Kitchen & Restaurant', viewers: 1120, startedMinAgo: 26, language: 'French', art: { from: '#3a2a22', to: '#f2a65a', seed: 23 } },
  { id: 'n2', cityId: 'nyc', hostId: 'h10', title: 'A 24-hour shift at the fire station', place: 'Fire station, Brooklyn', category: 'Emergency & Rescue', viewers: 2480, startedMinAgo: 74, language: 'English', art: { from: '#4a1c1c', to: '#ff7a45', seed: 25 } },
  { id: 'n3', cityId: 'lahore', hostId: 'h11', title: 'A day cutting stone in a quarry', place: 'Stone quarry near Lahore', category: 'Working Lives', viewers: 1530, startedMinAgo: 38, language: 'Urdu', art: { from: '#5a4a3a', to: '#d9b27a', seed: 27 } },
  { id: 'n4', cityId: 'chengdu', hostId: 'h12', title: 'Living alone in Chengdu: an ordinary evening', place: 'Her apartment', category: 'Living Alone', viewers: 1890, startedMinAgo: 19, language: 'Mandarin', art: { from: '#2a3a52', to: '#f0c0a0', seed: 29 } },
  { id: 'n5', cityId: 'kyoto', hostId: 'h8', title: 'Shaping a tea bowl from clay', place: 'Pottery workshop', category: 'Craft & Workshop', viewers: 410, startedMinAgo: 33, language: 'Japanese', art: { from: '#4a3a2a', to: '#c9a27a', seed: 31 } },
  { id: 'n6', cityId: 'rome', hostId: 'h5', title: 'An abandoned sanatorium at night', place: 'Disused hospital', category: 'Haunted & Abandoned', viewers: 1260, startedMinAgo: 47, language: 'Italian', art: { from: '#161a26', to: '#7a6a9a', seed: 33 } },
  { id: 'n7', cityId: 'marrakech', hostId: 'h4', title: 'Olive harvest at dawn with a farming family', place: 'Olive grove', category: 'Farm & Field Work', viewers: 360, startedMinAgo: 12, language: 'Arabic', art: { from: '#3a4a2a', to: '#c9d27a', seed: 35 } },
  { id: 'n8', cityId: 'istanbul', hostId: 'h6', title: 'Sunday dinner, three generations around one table', place: 'A family home', category: 'Family Life', viewers: 690, startedMinAgo: 58, language: 'Turkish', art: { from: '#5a2a2a', to: '#f2b27a', seed: 37 } },
  // More experiences, the four families of the pitch: rescue, working lives, living alone, nature and animals. Sample data.
  { id: 'n9', cityId: 'paris', hostId: 'h13', title: 'Ambulance night shift across Paris', place: 'SAMU base, 15th arrondissement', category: 'Emergency & Rescue', viewers: 1640, startedMinAgo: 31, language: 'French', art: { from: '#3a1c24', to: '#e05a4a', seed: 91 } },
  { id: 'n10', cityId: 'rio', hostId: 'h14', title: 'Lifeguards at Copacabana, a Sunday on the beach', place: 'Posto 5, Copacabana', category: 'Emergency & Rescue', viewers: 1220, startedMinAgo: 22, language: 'Portuguese', art: { from: '#0f4a6a', to: '#f2a65a', seed: 93 } },
  { id: 'n11', cityId: 'tokyo', hostId: 'h15', title: 'Mountain rescue team drill on Mount Takao', place: 'Takao rescue base', category: 'Emergency & Rescue', viewers: 570, startedMinAgo: 45, language: 'Japanese', art: { from: '#24402f', to: '#d9a05a', seed: 95 } },
  { id: 'n12', cityId: 'tokyo', hostId: 'h15', title: 'The tuna auction before dawn', place: 'Toyosu Market', category: 'Working Lives', viewers: 2040, startedMinAgo: 36, language: 'Japanese', art: { from: '#1c2a4a', to: '#6fc3d9', seed: 97 } },
  { id: 'n13', cityId: 'istanbul', hostId: 'h16', title: 'The baker’s night: simit before sunrise', place: 'A bakery in Fatih', category: 'Kitchen & Restaurant', viewers: 880, startedMinAgo: 18, language: 'Turkish', art: { from: '#5a3a1c', to: '#f0c070', seed: 99 } },
  { id: 'n14', cityId: 'nyc', hostId: 'h17', title: 'A taxi driver’s night in Queens', place: 'Queens, a yellow cab', category: 'Working Lives', viewers: 1310, startedMinAgo: 52, language: 'English', art: { from: '#2a2a3a', to: '#f2c230', seed: 101 } },
  { id: 'n15', cityId: 'marrakech', hostId: 'h18', title: 'Dyers and tanners of the Medina', place: 'Chouara Tannery', category: 'Craft & Workshop', viewers: 640, startedMinAgo: 27, language: 'Arabic', art: { from: '#6a3a22', to: '#d9a05a', seed: 103 } },
  { id: 'n16', cityId: 'paris', hostId: 'h13', title: 'Sunday evening alone in a Paris studio', place: 'A student studio, Belleville', category: 'Living Alone', viewers: 1450, startedMinAgo: 24, language: 'French', art: { from: '#2a2f4a', to: '#e9b5a0', seed: 105 } },
  { id: 'n17', cityId: 'tokyo', hostId: 'h15', title: 'Dinner for one in a tiny Tokyo apartment', place: 'A one-room flat, Nakano', category: 'Living Alone', viewers: 1770, startedMinAgo: 16, language: 'Japanese', art: { from: '#2a2440', to: '#f0a35a', seed: 107 } },
  { id: 'n18', cityId: 'nyc', hostId: 'h17', title: 'The first week alone in a Brooklyn walk-up', place: 'A fifth-floor flat, Bushwick', category: 'Living Alone', viewers: 980, startedMinAgo: 39, language: 'English', art: { from: '#33384a', to: '#ef9a6a', seed: 109 } },
  { id: 'n19', cityId: 'kyoto', hostId: 'h19', title: 'Deer of Nara at first light', place: 'Nara Park', category: 'Wildlife & Safari', viewers: 1120, startedMinAgo: 13, language: 'English', art: { from: '#3b5a3a', to: '#f0d59a', seed: 111 } },
  { id: 'n20', cityId: 'rio', hostId: 'h14', title: 'Toucans and monkeys in Tijuca Forest', place: 'Tijuca National Park', category: 'Wildlife & Safari', viewers: 760, startedMinAgo: 35, language: 'Portuguese', art: { from: '#0f4a3a', to: '#9fd86a', seed: 113 } },
  { id: 'n21', cityId: 'nyc', hostId: 'h17', title: 'Dawn bird walk in Central Park', place: 'The Ramble, Central Park', category: 'Nature Walk', viewers: 430, startedMinAgo: 11, language: 'English', art: { from: '#2f4a3a', to: '#f0b45a', seed: 115 } },
  { id: 'n22', cityId: 'rome', hostId: 'h20', title: 'A shepherd and his flock in the Roman countryside', place: 'Campagna Romana', category: 'Farm & Field Work', viewers: 350, startedMinAgo: 48, language: 'Italian', art: { from: '#4a4a2a', to: '#e8d08a', seed: 117 } },
]

// The demo shows 8 lives, one per city, so the idea is easy to read (the first 8 below).
// To bring back all the lives, set DEMO_ONLY to false. Nothing is deleted.
export const DEMO_ONLY = true
export const DEMO_IDS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10', 'n11', 'n12', 'n13', 'n14', 'n15', 'n16', 'n17', 'n18', 'n19', 'n20', 'n21', 'n22']
export const STREAMS: Stream[] = DEMO_ONLY ? ALL_STREAMS.filter((s) => DEMO_IDS.includes(s.id)) : ALL_STREAMS

/** Who a live suits: most are for everyone, a few are for adults only. */
export const audienceOf = (c: Category) => (c === 'Horror' || c === 'Night Exploration' || c === 'Survival-Style' || c === 'Haunted & Abandoned' || c === 'Emergency & Rescue' ? 'Adults' : 'All ages')
export const cityOf = (id: string) => CITIES.find((c) => c.id === id)!
export const hostOf = (id: string) => HOSTS.find((h) => h.id === id)!
export const streamById = (id: string) => STREAMS.find((s) => s.id === id)

export const formatCount = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n))
export const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('')

export const slugOf = (c: string) => c.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')
export const categoryBySlug = (slug?: string) => CATEGORIES.find((c) => slugOf(c) === slug)

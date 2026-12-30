// Temporary page (on your computer only, `npm run dev:all`): drop videos, set their properties, save.
// Each video is cut to 30 s under 25 MB and given to a creator, spread as evenly as possible.
import { useEffect, useState } from 'react'
import { CATEGORIES, CITIES, HOSTS, STREAMS, cityOf, type Category } from '../../data/mock'
import { EMPTY_LIB, clipUrl, sanitize, type Library } from '../../video/library'
import { field, ghost, primary } from '../../rooms/parts'

const LANGS = ['English', 'French', 'Spanish', 'Arabic', 'Japanese', 'Italian', 'Turkish', 'Portuguese', 'Urdu', 'Mandarin']

interface Item { key: string; name: string; file: string; mb: number; status: 'working' | 'ready' | 'error'; error: string; title: string; hostId: string; cityId: string; place: string; category: Category; language: string }

/** The creator with the fewest lives (in one city, or anywhere). */
function nextHost(items: Item[], lib: Library, cityId?: string) {
  const load = (id: string) => STREAMS.filter((s) => s.hostId === id && !s.id.startsWith('v')).length + lib.lives.filter((l) => l.hostId === id).length + items.filter((i) => i.hostId === id).length
  const pool = HOSTS.filter((h) => !cityId || h.cityId === cityId)
  return [...(pool.length ? pool : HOSTS)].sort((a, b) => load(a.id) - load(b.id))[0]
}

/** Gives every video to a creator again, one after the other, so that the shares stay even. */
function spread(items: Item[], lib: Library) {
  const done: Item[] = []
  for (const it of items) {
    const h = nextHost(done, lib)
    done.push({ ...it, hostId: h.id, cityId: h.cityId, language: h.languages[0] })
  }
  return done
}

const readLibrary = async () => sanitize(await fetch('/videos/library.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : EMPTY_LIB)).catch(() => EMPTY_LIB))

export default function Upload() {
  const [items, setItems] = useState<Item[]>([])
  const [lib, setLib] = useState<Library>(EMPTY_LIB)
  const [over, setOver] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => { void readLibrary().then(setLib) }, [])

  const set = (key: string, p: Partial<Item>) => setItems((all) => all.map((x) => (x.key === key ? { ...x, ...p } : x)))

  const add = async (files: FileList | null) => {
    const videos = [...(files ?? [])].filter((f) => f.type.startsWith('video/') || /\.(mp4|mov|webm|m4v|mkv)$/i.test(f.name))
    if (!videos.length) return setMsg('No video found in what you dropped.')
    setMsg('')
    const fresh: { item: Item; file: File }[] = []
    let all = items
    for (const f of videos) {
      const h = nextHost(all, lib)
      const item: Item = { key: `${Date.now()}-${all.length}`, name: f.name, file: '', mb: 0, status: 'working', error: '', title: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase()).slice(0, 90), hostId: h.id, cityId: h.cityId, place: '', category: 'Discovery', language: h.languages[0] }
      all = [...all, item]
      fresh.push({ item, file: f })
    }
    setItems(all)
    for (const { item, file } of fresh) {
      // one video at a time: compression uses the whole processor
      try {
        const r = await fetch(`/__lib/upload?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file })
        const j = (await r.json()) as { file?: string; mb?: number; error?: string }
        if (!r.ok || !j.file) throw new Error(j.error ?? 'Upload failed')
        set(item.key, { status: 'ready', file: j.file, mb: j.mb ?? 0 })
      } catch (e) { set(item.key, { status: 'error', error: e instanceof Error ? e.message : 'Upload failed. Is npm run dev:all running?' }) }
    }
  }

  const save = async () => {
    const ready = items.filter((i) => i.status === 'ready' && i.title.trim())
    const now = await readLibrary() // keep what is already there
    let n = 1
    const added = ready.map((i) => {
      while (now.lives.some((l) => l.id === `v${n}`)) n++
      return { id: `v${n++}`, file: i.file, title: i.title.trim(), cityId: i.cityId, place: i.place.trim(), category: i.category, language: i.language, hostId: i.hostId }
    })
    const next: Library = { ...now, lives: [...now.lives, ...added] }
    const res = await fetch('/__lib/save', { method: 'POST', body: JSON.stringify(next) }).catch(() => null)
    if (!res?.ok) return setMsg('Could not save. Is npm run dev:all running?')
    setLib(next)
    setItems((all) => all.filter((i) => !ready.some((r) => r.key === i.key)))
    setMsg(`${added.length} video(s) saved. Reload the app to see them.`)
  }

  const working = items.some((i) => i.status === 'working')
  const ready = items.filter((i) => i.status === 'ready').length

  return (
    <div className="mx-auto flex max-w-[980px] flex-col gap-5 px-4 py-8">
      <header className="flex flex-col gap-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sun-soft">Temporary page · on your computer</p>
        <h1 className="font-display text-3xl font-bold">Add videos</h1>
        <p className="text-fg-muted">Each video is cut to 30 seconds, kept under 25 MB and given to a creator.</p>
      </header>

      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void add(e.dataTransfer.files) }}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-card border-2 border-dashed p-10 text-center ${over ? 'border-sun bg-ink-900' : 'border-line bg-ink-800'}`}>
        <span className="text-lg font-semibold">Drop your videos here</span>
        <span className="text-sm text-fg-muted">or click to choose them</span>
        <input type="file" accept="video/*" multiple className="sr-only" disabled={working} onChange={(e) => { void add(e.target.files); e.target.value = '' }} />
      </label>

      {msg && <p role="status" className="rounded-xl border border-sun bg-ink-900 px-4 py-3 text-sm">{msg}</p>}

      <ul className="flex flex-col gap-4">
        {items.map((r) => (
          <li key={r.key} data-testid="up-row" className="flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-4 sm:flex-row">
            <div className="w-full shrink-0 sm:w-[240px]">
              {r.status === 'ready'
                ? <video src={clipUrl(r.file)} controls muted playsInline preload="metadata" className="aspect-video w-full rounded-xl bg-black object-cover" />
                : <div className="grid aspect-video w-full place-items-center rounded-xl bg-black px-3 text-center text-sm text-white">{r.status === 'working' ? 'Cutting and compressing…' : r.error}</div>}
              <p className="mt-1.5 break-all text-xs text-fg-muted">{r.name}{r.status === 'ready' ? ` · ${r.mb} MB` : ''}</p>
            </div>
            <div className="grid min-w-0 flex-1 gap-2.5 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm sm:col-span-2">Title<input className={field} value={r.title} maxLength={90} onChange={(e) => set(r.key, { title: e.target.value })} /></label>
              <label className="flex flex-col gap-1 text-sm">Category
                <select className={field} value={r.category} onChange={(e) => set(r.key, { category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
              </label>
              <label className="flex flex-col gap-1 text-sm">City
                <select className={field} value={r.cityId} onChange={(e) => set(r.key, { cityId: e.target.value, hostId: nextHost(items.filter((i) => i.key !== r.key), lib, e.target.value).id })}>{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.country}</option>)}</select>
              </label>
              <label className="flex flex-col gap-1 text-sm">Creator
                <select className={field} value={r.hostId} onChange={(e) => set(r.key, { hostId: e.target.value })}>{HOSTS.map((h) => <option key={h.id} value={h.id}>{h.name} ({cityOf(h.cityId).name})</option>)}</select>
              </label>
              <label className="flex flex-col gap-1 text-sm">Language
                <select className={field} value={r.language} onChange={(e) => set(r.key, { language: e.target.value })}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select>
              </label>
              <label className="flex flex-col gap-1 text-sm sm:col-span-2">Place<input className={field} value={r.place} maxLength={60} placeholder="A landmark or street" onChange={(e) => set(r.key, { place: e.target.value })} /></label>
              <button type="button" disabled={r.status === 'working'} className={`${ghost} justify-self-start`} onClick={() => setItems((all) => all.filter((x) => x.key !== r.key))}>Remove</button>
            </div>
          </li>
        ))}
      </ul>

      {items.length > 0 && (
        <div className="sticky bottom-3 flex flex-wrap items-center gap-3 rounded-card border border-line bg-ink-900/95 p-3 backdrop-blur">
          <button type="button" className={primary} disabled={working || !ready} onClick={save} data-testid="up-save">{working ? 'Preparing videos…' : `Save ${ready} video(s)`}</button>
          <button type="button" className={ghost} disabled={working} onClick={() => setItems((all) => spread(all, lib))}>Spread between creators</button>
        </div>
      )}
    </div>
  )
}

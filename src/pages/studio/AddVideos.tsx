// Add videos that are already prepared (30 s, under 25 MB): drag and drop, set the properties, publish.
// Publishing writes the files and public/videos/library.json to the GitHub repository in one commit;
// Cloudflare then updates the site. No cloud storage and no video processing here.
import { useEffect, useState } from 'react'
import { CATEGORIES, CITIES, HOSTS, STREAMS, cityOf, type Category } from '../../data/mock'
import { EMPTY_LIB, sanitize, type Library } from '../../video/library'
import { field, ghost, primary } from '../../rooms/parts'

const REPO = 'mohamedboutfssidot/Valmart'
const BRANCH = 'main'
const LIB_PATH = 'public/videos/library.json'
const MAX = 25 * 1024 * 1024
const LANGS = ['English', 'French', 'Spanish', 'Arabic', 'Japanese', 'Italian', 'Turkish', 'Portuguese', 'Urdu', 'Mandarin']

interface Item { key: string; file: File; url: string; seconds: number; title: string; hostId: string; cityId: string; place: string; category: Category; language: string }

/** The creator with the fewest lives (in one city, or anywhere). */
function nextHost(items: Item[], lib: Library, cityId?: string) {
  const load = (id: string) => STREAMS.filter((s) => s.hostId === id && !s.id.startsWith('v')).length + lib.lives.filter((l) => l.hostId === id).length + items.filter((i) => i.hostId === id).length
  const pool = HOSTS.filter((h) => !cityId || h.cityId === cityId)
  return [...(pool.length ? pool : HOSTS)].sort((a, b) => load(a.id) - load(b.id))[0]
}

function spread(items: Item[], lib: Library) {
  const done: Item[] = []
  for (const it of items) {
    const h = nextHost(done, lib)
    done.push({ ...it, hostId: h.id, cityId: h.cityId, language: h.languages[0] })
  }
  return done
}

const slug = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video'
const base64 = (f: Blob) => new Promise<string>((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] ?? ''); r.onerror = () => ko(new Error('Could not read the file')); r.readAsDataURL(f) })
const fromBase64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)))

async function gh<T>(token: string, path: string, method = 'GET', body?: unknown): Promise<T> {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, { method, cache: 'no-store', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }, body: body ? JSON.stringify(body) : undefined })
  if (r.status === 401) throw new Error('This access key is not valid or has expired.')
  if (r.status === 403 || r.status === 404) throw new Error('This access key cannot write to the repository.')
  if (!r.ok) throw new Error(`GitHub refused the request (${r.status}). Try again.`)
  return (await r.json()) as T
}

/** One commit with every video and the updated library. */
async function publish(token: string, items: Item[], step: (s: string) => void): Promise<Library> {
  const stamp = Date.now().toString(36)
  const files: { item: Item; path: string; sha: string }[] = []
  for (const [i, item] of items.entries()) {
    step(`Sending video ${i + 1} of ${items.length}…`)
    const ext = /\.webm$/i.test(item.file.name) ? 'webm' : 'mp4'
    const blob = await gh<{ sha: string }>(token, '/git/blobs', 'POST', { content: await base64(item.file), encoding: 'base64' })
    files.push({ item, path: `uploads/${slug(item.title)}-${stamp}-${i + 1}.${ext}`, sha: blob.sha })
  }
  step('Publishing…')
  const ref = await gh<{ object: { sha: string } }>(token, `/git/ref/heads/${BRANCH}`)
  const head = await gh<{ tree: { sha: string } }>(token, `/git/commits/${ref.object.sha}`)
  const current = await gh<{ content: string }>(token, `/contents/${LIB_PATH}?ref=${ref.object.sha}`)
  const lib = sanitize(JSON.parse(fromBase64(current.content)))
  let n = 1
  const added = files.map(({ item, path }) => {
    while (lib.lives.some((l) => l.id === `v${n}`)) n++
    return { id: `v${n++}`, file: path, title: item.title.trim(), cityId: item.cityId, place: item.place.trim(), category: item.category, language: item.language, hostId: item.hostId }
  })
  const next: Library = { ...lib, lives: [...lib.lives, ...added] }
  const tree = await gh<{ sha: string }>(token, '/git/trees', 'POST', {
    base_tree: head.tree.sha,
    tree: [
      ...files.map((f) => ({ path: `public/videos/${f.path}`, mode: '100644', type: 'blob', sha: f.sha })),
      { path: LIB_PATH, mode: '100644', type: 'blob', content: JSON.stringify(next, null, 2) + '\n' },
    ],
  })
  const commit = await gh<{ sha: string }>(token, '/git/commits', 'POST', { message: `Add ${files.length} video(s)`, tree: tree.sha, parents: [ref.object.sha] })
  await gh(token, `/git/refs/heads/${BRANCH}`, 'PATCH', { sha: commit.sha, force: false })
  return next
}

export default function AddVideos() {
  const [items, setItems] = useState<Item[]>([])
  const [lib, setLib] = useState<Library>(EMPTY_LIB)
  const [token, setToken] = useState(() => { try { return sessionStorage.getItem('valmart-gh') ?? '' } catch { return '' } })
  const [over, setOver] = useState(false)
  const [msg, setMsg] = useState('')
  const [step, setStep] = useState('')

  useEffect(() => {
    void fetch('/videos/library.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : EMPTY_LIB)).then((j) => setLib(sanitize(j))).catch(() => undefined)
  }, [])

  const set = (key: string, p: Partial<Item>) => setItems((all) => all.map((x) => (x.key === key ? { ...x, ...p } : x)))

  const add = (files: FileList | null) => {
    const list = [...(files ?? [])]
    const good = list.filter((f) => /\.(mp4|webm)$/i.test(f.name) && f.size < MAX)
    const bad = list.filter((f) => !good.includes(f))
    setMsg(bad.length ? `Not added (only .mp4 or .webm under 25 MB): ${bad.map((f) => f.name).join(', ')}` : '')
    setItems((current) => {
      let all = current
      for (const f of good) {
        const h = nextHost(all, lib)
        all = [...all, { key: `${f.name}-${f.size}-${Date.now()}-${all.length}`, file: f, url: URL.createObjectURL(f), seconds: 0, title: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase()).slice(0, 90), hostId: h.id, cityId: h.cityId, place: '', category: 'Discovery', language: h.languages[0] }]
      }
      return all
    })
  }

  const send = async () => {
    setMsg('')
    try {
      try { sessionStorage.setItem('valmart-gh', token.trim()) } catch { /* storage unavailable */ }
      const next = await publish(token.trim(), items, setStep)
      setLib(next)
      setMsg(`${items.length} video(s) published. The site updates in a few minutes, then reload it.`)
      setItems([])
    } catch (e) { setMsg(e instanceof Error ? e.message : 'Publishing failed. Check your connection.') }
    finally { setStep('') }
  }

  const busy = step !== ''
  const ready = items.length > 0 && items.every((i) => i.title.trim()) && token.trim() !== ''

  return (
    <div className="mx-auto flex w-full max-w-[980px] flex-col gap-5">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold sm:text-[28px]">Add videos</h1>
        <p className="text-fg-muted">Prepare each video first: about 30 seconds, .mp4, under 25 MB.</p>
      </header>

      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) add(e.dataTransfer.files) }}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-card border-2 border-dashed p-10 text-center ${over ? 'border-sun bg-ink-900' : 'border-line bg-ink-800'}`}>
        <span className="text-lg font-semibold">Drop your videos here</span>
        <span className="text-sm text-fg-muted">or click to choose them</span>
        <input type="file" accept="video/mp4,video/webm" multiple className="sr-only" disabled={busy} onChange={(e) => { add(e.target.files); e.target.value = '' }} />
      </label>

      <ul className="flex flex-col gap-4">
        {items.map((r) => (
          <li key={r.key} data-testid="up-row" className="flex flex-col gap-3 rounded-card border border-line bg-ink-800 p-4 sm:flex-row">
            <div className="w-full shrink-0 sm:w-[240px]">
              <video src={r.url} controls muted playsInline preload="metadata" onLoadedMetadata={(e) => set(r.key, { seconds: Math.round(e.currentTarget.duration) })} className="aspect-video w-full rounded-xl bg-black object-contain" />
              <p className="mt-1.5 break-all text-xs text-fg-muted">{r.file.name} · {(r.file.size / 1048576).toFixed(1)} MB · {r.seconds} s</p>
              {r.seconds > 31 && <p className="text-xs text-sun-soft">Longer than 30 seconds.</p>}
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
              <button type="button" disabled={busy} className={`${ghost} justify-self-start`} onClick={() => setItems((all) => all.filter((x) => x.key !== r.key))}>Remove</button>
            </div>
          </li>
        ))}
      </ul>

      {msg && <p role="status" className="rounded-xl border border-sun bg-ink-900 px-4 py-3 text-sm">{msg}</p>}

      {items.length > 0 && (
        <div className="flex flex-col gap-3 rounded-card border border-line bg-ink-900 p-4">
          <label className="flex flex-col gap-1 text-sm">Publishing key (GitHub access key, only for the owner)
            <input type="password" autoComplete="off" className={field} value={token} onChange={(e) => setToken(e.target.value)} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={primary} disabled={busy || !ready} onClick={() => void send()} data-testid="up-save">{busy ? step : `Publish ${items.length} video(s)`}</button>
            <button type="button" className={ghost} disabled={busy} onClick={() => setItems((all) => spread(all, lib))}>Spread between creators</button>
          </div>
        </div>
      )}
    </div>
  )
}

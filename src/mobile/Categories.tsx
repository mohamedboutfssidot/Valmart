import { useState } from 'react'
import { STREAMS } from '../data/mock'
import { FAMILIES } from '../data/taxonomy'
import { Page } from './Screens'
import { CatIcon } from '../components/icons2'

/** Category picked on the Categories tab, read once by Explore when it opens. */
export const pendingCategory: { value: string | null } = { value: null }

/** Categories tab: search, live counts, tap to open Explore on that category. */
export function CategoriesTab({ onPick }: { onPick: (category: string) => void }) {
  const [q, setQ] = useState('')
  const fams = FAMILIES.map((f) => ({ ...f, rows: f.items.map((c) => ({ c, n: STREAMS.filter((s) => s.category === c).length })).filter((x) => x.c.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => b.n - a.n) })).filter((f) => f.rows.length)
  const rowsCount = fams.reduce((n, f) => n + f.rows.length, 0)
  return (
    <Page title="Categories" sub={`${FAMILIES.reduce((n, f) => n + f.items.length, 0)} kinds of experience · ${STREAMS.length} live now`}>
      <div className="flex flex-col gap-4" data-testid="cats-tab">
        <label className="vm-cat-search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l5 5" /></svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a category" aria-label="Find a category" />
        </label>
        {rowsCount === 0 ? <p className="py-8 text-center text-sm text-fg-muted">No category matches.</p> : fams.map((f) => (
          <section key={f.id} className="flex flex-col gap-2" aria-label={f.title}>
            <div className="px-0.5"><h2 className="text-[15px] font-semibold">{f.title}</h2><p className="text-xs text-fg-muted">{f.about}</p></div>
            <div className="grid grid-cols-2 gap-2.5">
              {f.rows.map(({ c, n }) => (
                <button key={c} type="button" onClick={() => { pendingCategory.value = c; onPick(c) }} data-testid="cat-card" className={`vm-cat ${n ? 'vm-cat-live' : ''}`}>
                  <CatIcon c={c as never} size={24} className="vm-cat-ico" />
                  <span className="vm-cat-name">{c}</span>
                  <span className="vm-cat-n">{n ? <><i className="live-dot" style={{ width: 6, height: 6 }} />{n} live now</> : 'Replays only'}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Page>
  )
}

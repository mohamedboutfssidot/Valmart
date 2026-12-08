import { useState } from 'react'
import type { Category } from '../data/mock'
import { FAMILIES, familyOf } from '../data/taxonomy'
import { Chip } from './ui'

/** Two rows: the families first (Places, Jobs and work, Real lives…), then the categories inside the chosen family. */
export function CategoryChips({ cats, onCats, live, leading }: { cats: Category[]; onCats: (c: Category[]) => void; live?: Set<Category>; leading?: React.ReactNode }) {
  const [open, setOpen] = useState<string | null>(() => (cats.length ? familyOf(cats[0])?.id ?? null : null))
  const fam = FAMILIES.find((f) => f.id === open)
  const famOn = (id: string) => { const f = FAMILIES.find((x) => x.id === id)!; return cats.length === f.items.length && f.items.every((c) => cats.includes(c)) }
  return (
    <div className="flex flex-col gap-2" data-testid="category-chips">
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {leading}
        <Chip active={!cats.length} onClick={() => { setOpen(null); onCats([]) }}>All</Chip>
        {FAMILIES.map((f) => <Chip key={f.id} active={open === f.id} onClick={() => { setOpen(f.id); onCats(f.items) }}>{f.title}</Chip>)}
      </div>
      {fam && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" data-testid="category-chips-family">
          <Chip active={famOn(fam.id)} onClick={() => onCats(fam.items)}>All {fam.short.toLowerCase()}s</Chip>
          {fam.items.map((c) => <Chip key={c} active={cats.length === 1 && cats[0] === c} onClick={() => onCats([c])}>{c}{live && !live.has(c) && <span className="ml-1.5 text-xs opacity-60">0</span>}</Chip>)}
        </div>
      )}
    </div>
  )
}

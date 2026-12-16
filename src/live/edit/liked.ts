import { useState } from 'react'

const LKEY = 'valmart-liked-filters'
const readLiked = (): string[] => { try { return JSON.parse(localStorage.getItem(LKEY) || '[]') as string[] } catch { return [] } }

/** Filters the host hearted in Editing. Kept on this device. */
export function useLiked() {
  const [liked, setLiked] = useState<string[]>(readLiked)
  const toggle = (id: string) => { const n = liked.includes(id) ? liked.filter((x) => x !== id) : [...liked, id]; setLiked(n); try { localStorage.setItem(LKEY, JSON.stringify(n)) } catch { /* private mode */ } }
  return { liked, toggle }
}

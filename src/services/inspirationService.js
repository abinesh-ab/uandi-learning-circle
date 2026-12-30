// Dreamscape — Inspiration Station Service (Curated + Optional Unsplash/Pexels Search)
import { CURATED_INSPIRATION } from '../data/dreamscape/inspiration'

const UNSPLASH_KEY = import.meta.env.VITE_UNSPLASH_ACCESS_KEY || ''
const PEXELS_KEY = import.meta.env.VITE_PEXELS_API_KEY || ''
const LS_FAVS = 'dreamscape_fav_inspiration'

export function getSavedInspirationIds() {
  try {
    const raw = localStorage.getItem(LS_FAVS)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function toggleSavedInspirationId(id) {
  const current = new Set(getSavedInspirationIds())
  if (current.has(id)) current.delete(id)
  else current.add(id)
  const list = Array.from(current)
  try {
    localStorage.setItem(LS_FAVS, JSON.stringify(list))
  } catch {}
  return list
}

export async function searchInspiration({ query = '', category = 'All' }) {
  const q = query.trim().toLowerCase()

  const curated = CURATED_INSPIRATION.filter((item) => {
    const matchCat = category === 'All' || item.category === category
    const matchQ =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    return matchCat && matchQ
  })

  if (!q) return curated

  // Optional live search when API key is configured
  if (UNSPLASH_KEY) {
    try {
      const res = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=8`,
        { headers: { Authorization: `Client-ID ${UNSPLASH_KEY}` } }
      )
      if (res.ok) {
        const json = await res.json()
        const remote = (json.results || []).map((p) => ({
          id: `unsplash-${p.id}`,
          title: p.alt_description || q,
          description: `Photo by ${p.user?.name || 'Unsplash creator'}`,
          category: category === 'All' ? 'New Experiences' : category,
          image_url: p.urls?.regular || p.urls?.small,
          credit: p.user?.name ? `${p.user.name} / Unsplash` : 'Unsplash',
          accent: '#F8F5ED',
        }))
        return [...remote, ...curated]
      }
    } catch {}
  }

  if (PEXELS_KEY) {
    try {
      const res = await fetch(
        `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=8`,
        { headers: { Authorization: PEXELS_KEY } }
      )
      if (res.ok) {
        const json = await res.json()
        const remote = (json.photos || []).map((p) => ({
          id: `pexels-${p.id}`,
          title: p.alt || q,
          description: `Photo by ${p.photographer || 'Pexels creator'}`,
          category: category === 'All' ? 'New Experiences' : category,
          image_url: p.src?.large || p.src?.medium,
          credit: p.photographer ? `${p.photographer} / Pexels` : 'Pexels',
          accent: '#F8F5ED',
        }))
        return [...remote, ...curated]
      }
    } catch {}
  }

  return curated
}

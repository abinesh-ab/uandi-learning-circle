import { useState, useEffect } from 'react'
import { Search, Sparkles, Heart, Plus, X } from 'lucide-react'
import { INSPIRATION_CATEGORIES } from '../../../data/dreamscape/inspiration'
import {
  searchInspiration,
  getSavedInspirationIds,
  toggleSavedInspirationId,
} from '../../../services/inspirationService'

export default function InspirationStation({ onAddToBoard, compact = false, onClose }) {
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [items, setItems] = useState([])
  const [savedIds, setSavedIds] = useState(() => getSavedInspirationIds())
  const [surprise, setSurprise] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    const t = setTimeout(async () => {
      const list = await searchInspiration({ query, category })
      if (active) {
        setItems(list)
        setLoading(false)
      }
    }, 180)
    return () => {
      active = false
      clearTimeout(t)
    }
  }, [query, category])

  const handleSurprise = () => {
    if (items.length === 0) return
    const next = items[Math.floor(Math.random() * items.length)]
    setSurprise(next)
  }

  const handleToggleFav = (id) => {
    setSavedIds(toggleSavedInspirationId(id))
  }

  return (
    <div className={compact ? 'space-y-4' : 'max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6'}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#6FBE4B]">
            Inspiration Station
          </p>
          <h2 className={`dreamscape-display font-bold text-[#213D62] ${compact ? 'text-xl' : 'text-3xl'}`}>
            Discover what lights you up
          </h2>
          {!compact && (
            <p className="text-sm text-[#30343B]/75 mt-1">
              Not sure where to start? Browse possibilities, save favorites, or hit “Surprise me”.
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleSurprise}
            className="px-4 py-2 rounded-full bg-[#F5E6A8] hover:bg-[#ecd88b] border border-[#213D62]/15 text-[#213D62] text-xs font-bold flex items-center gap-1.5 transition-all hover:scale-105"
          >
            <Sparkles className="w-3.5 h-3.5" /> Surprise me ✨
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-[#213D62]/10 text-[#213D62]"
              aria-label="Close inspiration"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Surprise Spotlight */}
      {surprise && (
        <div className="dreamscape-paper-card rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4 bg-[#FFFDF7] border-2 border-[#6FBE4B]/40">
          <img
            src={surprise.image_url}
            alt={surprise.title}
            className="w-full sm:w-36 h-28 object-cover rounded-xl shrink-0"
          />
          <div className="flex-1 min-w-0 text-center sm:text-left">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#6FBE4B]">
              ✨ Spark of the moment · {surprise.category}
            </span>
            <h3 className="dreamscape-display text-lg font-bold text-[#213D62]">{surprise.title}</h3>
            <p className="text-xs text-[#30343B]/75 mt-0.5">{surprise.description}</p>
          </div>
          {onAddToBoard && (
            <button
              onClick={() => onAddToBoard(surprise)}
              className="px-4 py-2.5 rounded-xl bg-[#213D62] text-[#FFFDF7] text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add to board
            </button>
          )}
        </div>
      )}

      {/* Search & Category Pills */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#213D62]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dreams, places, hobbies, moods..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFFDF7] border border-[#213D62]/15 text-xs font-medium text-[#30343B] focus:outline-none focus:border-[#213D62]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
          {INSPIRATION_CATEGORIES.map((cat) => {
            const active = category === cat
            return (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all border ${
                  active
                    ? 'bg-[#213D62] text-[#FFFDF7] border-[#213D62]'
                    : 'bg-[#FFFDF7] text-[#30343B]/75 border-[#213D62]/15 hover:border-[#213D62]/40'
                }`}
              >
                {cat}
              </button>
            )
          })}
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 rounded-2xl bg-[#213D62]/5 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="dreamscape-paper-card rounded-2xl p-8 text-center">
          <p className="dreamscape-hand text-2xl text-[#213D62]">Nothing matched that just yet.</p>
          <p className="text-xs text-[#30343B]/65 mt-1">Try another word or pick “All” categories.</p>
        </div>
      ) : (
        <div className={`grid gap-4 ${compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
          {items.map((item) => {
            const saved = savedIds.includes(item.id)
            return (
              <div
                key={item.id}
                className="dreamscape-paper-card rounded-2xl overflow-hidden flex flex-col group"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#F8F5ED]">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <button
                    onClick={() => handleToggleFav(item.id)}
                    aria-label={saved ? 'Remove from favorites' : 'Save inspiration'}
                    className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm transition-all ${
                      saved ? 'bg-rose-500 text-white' : 'bg-[#FFFDF7]/85 text-[#213D62] hover:bg-white'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${saved ? 'fill-white' : ''}`} />
                  </button>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold text-[#213D62]/55 uppercase tracking-wider truncate">
                      {item.category}
                    </p>
                    <h4 className="dreamscape-display text-base font-bold text-[#213D62] leading-snug mt-0.5">
                      {item.title}
                    </h4>
                    <p className="text-[11px] text-[#30343B]/75 mt-1 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                  {onAddToBoard && (
                    <button
                      onClick={() => onAddToBoard(item)}
                      className="w-full py-2 rounded-xl bg-[#213D62]/8 hover:bg-[#213D62] hover:text-[#FFFDF7] text-[#213D62] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add to board
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

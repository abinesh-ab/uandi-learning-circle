import { Plus, Lock, Users, Link2, Trash2, Clock, Sparkles } from 'lucide-react'

const VIS_META = {
  private: { label: 'Private', icon: Lock, cls: 'bg-[#F8F5ED] text-[#213D62]' },
  team: { label: 'X Factors', icon: Users, cls: 'bg-[#E3F0DC] text-[#213D62]' },
  link: { label: 'Shared Link', icon: Link2, cls: 'bg-[#DCD5EF] text-[#213D62]' },
}

export default function MyVision({ boards, isLoading, onCreateNew, onOpenBoard, onDeleteBoard }) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#6FBE4B]">
            My Vision
          </p>
          <h1 className="dreamscape-display text-3xl sm:text-4xl font-bold text-[#213D62]">
            Your scrapbook of possibilities
          </h1>
          <p className="text-sm text-[#30343B]/75 mt-1">
            Create as many boards as you like — every board starts Private by default.
          </p>
        </div>

        <button
          onClick={() => onCreateNew('choose')}
          className="px-5 py-3 rounded-2xl bg-[#213D62] hover:bg-[#1a3150] text-[#FFFDF7] text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#213D62]/15 transition-all hover:-translate-y-0.5 shrink-0"
        >
          <Plus className="w-4 h-4" /> New vision board
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-2xl bg-[#213D62]/5 animate-pulse" />
          ))}
        </div>
      ) : boards.length === 0 ? (
        <div className="dreamscape-paper-card rounded-3xl p-10 sm:p-14 text-center max-w-xl mx-auto space-y-5 relative">
          <div className="dreamscape-washi w-24 h-6 absolute -top-3 left-1/2 -translate-x-1/2 -rotate-2" />
          <div className="text-5xl">🎨</div>
          <div className="space-y-2">
            <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">
              Your canvas is waiting.
            </h2>
            <p className="text-sm text-[#30343B]/75">
              What would you love to see in your future? Start with a template, a blank sheet, or a spark of inspiration.
            </p>
          </div>
          <button
            onClick={() => onCreateNew('choose')}
            className="px-6 py-3 rounded-2xl bg-[#6FBE4B] hover:bg-[#5ea73e] text-white text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-[#6FBE4B]/25"
          >
            <Sparkles className="w-4 h-4" /> Start creating
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {boards.map((board, idx) => {
            const vis = VIS_META[board.visibility] || VIS_META.private
            const VisIcon = vis.icon
            const tilt = idx % 3 === 0 ? '-rotate-1' : idx % 3 === 1 ? 'rotate-[0.8deg]' : '-rotate-[0.5deg]'

            return (
              <div
                key={board.id}
                onClick={() => onOpenBoard(board)}
                className={`dreamscape-polaroid rounded-sm cursor-pointer group ${tilt} hover:rotate-0 hover:-translate-y-1 transition-all duration-200 flex flex-col`}
              >
                <div className="relative aspect-[3/2] bg-[#F8F5ED] overflow-hidden border border-[#213D62]/10 flex items-center justify-center">
                  {board.thumbnail_url ? (
                    <img
                      src={board.thumbnail_url}
                      alt={board.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center p-4 text-center"
                      style={{ backgroundColor: board.background_config?.color || '#F8F5ED' }}
                    >
                      <span className="dreamscape-hand text-2xl font-bold text-[#213D62]/80">
                        {board.title}
                      </span>
                    </div>
                  )}

                  <span
                    className={`absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border border-[#213D62]/10 ${vis.cls}`}
                  >
                    <VisIcon className="w-2.5 h-2.5" /> {vis.label}
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (window.confirm(`Delete "${board.title}"? This cannot be undone.`)) {
                        onDeleteBoard(board.id)
                      }
                    }}
                    title="Delete board"
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-white/85 text-[#30343B]/60 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="pt-3 px-1 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="dreamscape-display text-lg font-bold text-[#213D62] leading-tight truncate">
                      {board.title}
                    </h3>
                    {board.theme && (
                      <p className="text-[11px] font-semibold text-[#6FBE4B] mt-0.5">{board.theme}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#30343B]/55 pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(board.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <span className="font-bold text-[#213D62]">{board.year}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

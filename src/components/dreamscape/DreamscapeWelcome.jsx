import { ArrowRight, Compass, Plus, Sparkles, Clock } from 'lucide-react'

export default function DreamscapeWelcome({
  user,
  latestBoard,
  onStartDreaming,
  onExploreInspiration,
  onContinueBoard,
  onOpenMyVision,
}) {
  const isReturning = Boolean(latestBoard)

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      {/* Main Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
          <p className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFFDF7] border border-[#213D62]/15 text-[#213D62] text-[11px] font-bold uppercase tracking-[0.18em]">
            <Sparkles className="w-3.5 h-3.5 text-[#6FBE4B]" />
            The X Factors · Dreamscape
          </p>

          <div className="space-y-3">
            <h1 className="dreamscape-display text-4xl sm:text-6xl font-bold text-[#213D62] leading-[1.06] tracking-tight">
              {isReturning ? 'Welcome back, dreamer! ✨' : 'Hey, dreamer! ✨'}
            </h1>
            <h2 className="dreamscape-display text-xl sm:text-2xl italic font-medium text-[#30343B]/85">
              {isReturning
                ? 'Ready to add one more little piece to your story?'
                : 'What would your best life look like?'}
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#30343B]/80 leading-relaxed max-w-xl mx-auto lg:mx-0">
            {isReturning
              ? 'Pick up right where you left off, explore fresh inspiration, or start a brand-new chapter.'
              : 'You don’t need to have everything figured out. Explore what excites you, discover what you want to experience and create a picture of the life you’re working towards.'}
          </p>

          <p className="dreamscape-hand text-2xl text-[#6FBE4B] font-bold">
            Your dreams deserve a space of their own.
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
            {isReturning ? (
              <>
                <button
                  onClick={() => onContinueBoard(latestBoard)}
                  className="px-6 py-3.5 rounded-2xl bg-[#213D62] hover:bg-[#1a3150] text-[#FFFDF7] font-bold text-sm shadow-lg shadow-[#213D62]/20 flex items-center gap-2 transition-all hover:-translate-y-0.5"
                >
                  Continue editing <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={onStartDreaming}
                  className="px-5 py-3.5 rounded-2xl bg-[#FFFDF7] hover:bg-[#F5E6A8]/50 border border-[#213D62]/20 text-[#213D62] font-bold text-sm flex items-center gap-2 transition-all"
                >
                  <Plus className="w-4 h-4" /> Create another board
                </button>
                <button
                  onClick={onExploreInspiration}
                  className="px-4 py-3 text-xs font-bold text-[#213D62]/80 hover:text-[#6FBE4B] flex items-center gap-1.5 transition-colors"
                >
                  <Compass className="w-4 h-4" /> Explore inspiration
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={onStartDreaming}
                  className="px-7 py-3.5 rounded-2xl bg-[#213D62] hover:bg-[#1a3150] text-[#FFFDF7] font-bold text-sm shadow-lg shadow-[#213D62]/20 flex items-center gap-2 transition-all hover:-translate-y-0.5"
                >
                  Start dreaming <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={onExploreInspiration}
                  className="px-6 py-3.5 rounded-2xl bg-[#FFFDF7] hover:bg-[#DCD5EF]/50 border border-[#213D62]/20 text-[#213D62] font-bold text-sm flex items-center gap-2 transition-all"
                >
                  <Compass className="w-4 h-4" /> Explore inspiration
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right: Layered Scrapbook Collage Preview (or Returning Board Preview) */}
        <div className="lg:col-span-6 relative min-h-[340px] sm:min-h-[390px] flex items-center justify-center">
          {isReturning ? (
            <button
              onClick={() => onContinueBoard(latestBoard)}
              className="group dreamscape-polaroid w-full max-w-md -rotate-1 hover:rotate-0 transition-transform duration-300 rounded-sm text-left relative"
            >
              <div className="dreamscape-washi dreamscape-washi-pink w-24 h-6 absolute -top-3 left-10 -rotate-3 rounded-[2px]" />
              <div className="dreamscape-washi w-20 h-6 absolute -top-3 right-10 rotate-3 rounded-[2px]" />
              <div className="aspect-[3/2] bg-[#F8F5ED] overflow-hidden border border-[#213D62]/10 flex items-center justify-center">
                {latestBoard.thumbnail_url ? (
                  <img
                    src={latestBoard.thumbnail_url}
                    alt={latestBoard.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                  />
                ) : (
                  <div className="text-center space-y-2 p-6">
                    <span className="text-4xl block">✨</span>
                    <p className="dreamscape-hand text-2xl text-[#213D62]">Your canvas is ready</p>
                  </div>
                )}
              </div>
              <div className="pt-3 flex items-center justify-between gap-2">
                <div>
                  <p className="dreamscape-display text-lg font-bold text-[#213D62] leading-tight">
                    {latestBoard.title}
                  </p>
                  <p className="text-[11px] text-[#30343B]/60 flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" />
                    Last edited{' '}
                    {new Date(latestBoard.updated_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <span
                  onClick={(e) => { e.stopPropagation(); onOpenMyVision() }}
                  className="text-xs font-bold text-[#6FBE4B] hover:underline"
                >
                  All boards →
                </span>
              </div>
            </button>
          ) : (
            <div className="relative w-full max-w-md h-[340px] sm:h-[380px]">
              {/* Back board sheet */}
              <div className="dreamscape-paper-card absolute inset-4 rounded-sm rotate-1 bg-[#FFFDF7] overflow-hidden">
                <div className="dreamscape-washi dreamscape-washi-lavender w-24 h-6 absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-2" />
              </div>

              {/* Polaroid 1 */}
              <div className="dreamscape-polaroid w-44 sm:w-48 absolute top-2 left-2 -rotate-6 rounded-sm z-10">
                <img
                  src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=500&q=80"
                  alt="Explore somewhere new"
                  className="w-full h-32 object-cover"
                />
                <p className="dreamscape-hand text-lg text-[#213D62] text-center mt-1.5">somewhere new</p>
              </div>

              {/* Polaroid 2 */}
              <div className="dreamscape-polaroid w-44 sm:w-48 absolute top-10 right-0 rotate-6 rounded-sm z-20">
                <div className="dreamscape-washi dreamscape-washi-pink w-16 h-5 absolute -top-2.5 left-12 -rotate-6" />
                <img
                  src="https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=500&q=80"
                  alt="Books to read"
                  className="w-full h-32 object-cover"
                />
                <p className="dreamscape-hand text-lg text-[#213D62] text-center mt-1.5">read deeply</p>
              </div>

              {/* Sticky note */}
              <div className="dreamscape-paper-card absolute bottom-6 left-10 w-52 p-4 bg-[#F5E6A8] -rotate-2 z-30 rounded-sm">
                <p className="dreamscape-note text-lg text-[#213D62] leading-snug">
                  This year, I want to be brave enough to try ✨
                </p>
              </div>

              {/* Lavender pill */}
              <div className="dreamscape-paper-card absolute bottom-12 right-6 px-4 py-2.5 bg-[#DCD5EF] rotate-3 z-30 rounded-sm">
                <p className="dreamscape-hand text-xl font-bold text-[#213D62]">Dream · Visualise · Own it</p>
              </div>

              {/* Floating doodles */}
              <span className="absolute -top-2 right-12 text-3xl rotate-12 select-none">🌻</span>
              <span className="absolute bottom-2 left-2 text-2xl -rotate-12 select-none">🌱</span>
            </div>
          )}
        </div>
      </div>

      {/* Supporting Philosophy Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#213D62]/10">
        {[
          { step: '01', label: 'Dream it', desc: 'Explore what genuinely excites you', tint: 'bg-[#F5E6A8]/55' },
          { step: '02', label: 'Visualise it', desc: 'Build a board that feels like you', tint: 'bg-[#DCD5EF]/55' },
          { step: '03', label: 'Own it', desc: 'Private by default, shared by choice', tint: 'bg-[#EBCFD4]/55' },
          { step: '04', label: 'Work towards it', desc: 'Turn chosen dreams into small steps', tint: 'bg-[#E3F0DC]/65' },
        ].map((item) => (
          <div key={item.step} className={`${item.tint} rounded-2xl p-4 border border-[#213D62]/10`}>
            <span className="text-[10px] font-bold tracking-widest text-[#213D62]/55">{item.step}</span>
            <p className="dreamscape-display text-lg font-bold text-[#213D62] mt-0.5">{item.label}</p>
            <p className="text-xs text-[#30343B]/75 mt-0.5 leading-snug">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

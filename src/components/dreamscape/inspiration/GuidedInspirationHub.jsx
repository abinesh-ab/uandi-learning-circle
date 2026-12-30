import { useState } from 'react'
import { Plus, Sparkles, ArrowRight, CheckSquare, Compass } from 'lucide-react'
import {
  CREATIVE_CATEGORIES,
  THINGS_TO_TRY,
  DREAM_BREAKDOWNS,
  BUCKET_LIST_IDEAS,
  FUTURE_SELF_PROMPTS,
  SAMPLE_BOARDS,
} from '../../../data/dreamscape/categories'
import {
  ROLE_MODELS,
  CHALLENGE_LIBRARY,
  REFLECTION_PROMPTS_2,
} from '../../../data/dreamscape/greatsAndChallenges'

export default function GuidedInspirationHub({ onAddItem, onOpenCanvas, compact = false }) {
  const [selectedCatId, setSelectedCatId] = useState(CREATIVE_CATEGORIES[0].id)
  const activeCat = CREATIVE_CATEGORIES.find((c) => c.id === selectedCatId) || CREATIVE_CATEGORIES[0]

  return (
    <div className={compact ? 'space-y-4' : 'max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10'}>
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#6FBE4B] inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" /> Help Me Get Inspired
            </p>
            <h1 className="dreamscape-display text-3xl sm:text-5xl font-bold text-[#213D62] leading-tight">
              Not sure where to begin? That’s okay! ✨
            </h1>
            <p className="text-sm text-[#30343B]/80 max-w-2xl">
              Your vision doesn’t have to be figured out today. Tap anything that sparks a feeling and add it straight to your canvas.
            </p>
          </div>
          {onOpenCanvas && (
            <button
              onClick={onOpenCanvas}
              className="px-5 py-3 rounded-2xl bg-[#213D62] hover:bg-[#1a3150] text-[#FFFDF7] text-xs font-bold flex items-center gap-2 shrink-0 shadow-md"
            >
              Open my canvas <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* A. 8 Creative Categories */}
      <section className="space-y-4">
        {!compact && (
          <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">
            A. Explore different areas of life
          </h2>
        )}
        <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-1">
          {CREATIVE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCatId(cat.id)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all border ${
                selectedCatId === cat.id
                  ? 'bg-[#213D62] text-[#FFFDF7] border-[#213D62]'
                  : 'bg-[#FFFDF7] text-[#30343B]/80 border-[#213D62]/15 hover:border-[#213D62]/40'
              }`}
            >
              {cat.emoji} {cat.shortTitle}
            </button>
          ))}
        </div>

        <div
          className="dreamscape-paper-card rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12"
          style={{ backgroundColor: '#FFFDF7' }}
        >
          {!compact && (
            <div className="md:col-span-4 relative min-h-[200px]">
              <img
                src={activeCat.image_url}
                alt={activeCat.title}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => onAddItem?.({ type: 'image', source: activeCat.image_url, caption: activeCat.shortTitle })}
                className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full bg-[#FFFDF7]/95 hover:bg-[#213D62] hover:text-white text-[#213D62] text-[11px] font-bold flex items-center gap-1 shadow-md transition-colors"
              >
                <Plus className="w-3 h-3" /> Add photo
              </button>
            </div>
          )}

          <div className={`${compact ? 'col-span-12 p-4' : 'md:col-span-8 p-6'} space-y-4`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="dreamscape-display text-xl font-bold text-[#213D62]">
                  {activeCat.emoji} {activeCat.title}
                </h3>
                <p className="dreamscape-hand text-xl text-[#213D62]/80 mt-0.5">“{activeCat.quote}”</p>
              </div>
              <button
                onClick={() => onAddItem?.({ type: 'quote', text: activeCat.quote })}
                className="px-2.5 py-1.5 rounded-xl bg-[#F5E6A8]/70 hover:bg-[#F5E6A8] text-[#213D62] text-[10px] font-bold shrink-0"
              >
                + Quote
              </button>
            </div>

            {/* Individual ideas */}
            <div className="flex flex-wrap gap-1.5">
              {activeCat.ideas.map((idea) => (
                <button
                  key={idea}
                  onClick={() => onAddItem?.({ type: 'note', text: idea, bgColor: activeCat.tint })}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F8F5ED] hover:bg-[#213D62] hover:text-white text-[#213D62] border border-[#213D62]/12 transition-colors"
                >
                  + {idea}
                </button>
              ))}
            </div>

            {/* Ready-made checklist */}
            <div className="p-3.5 rounded-2xl border border-[#213D62]/12 space-y-2" style={{ backgroundColor: activeCat.tint + '55' }}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#213D62] flex items-center gap-1.5">
                  <CheckSquare className="w-3.5 h-3.5 text-[#6FBE4B]" />
                  {activeCat.checklist.title}
                </p>
                <button
                  onClick={() =>
                    onAddItem?.({
                      type: 'checklist',
                      title: activeCat.checklist.title,
                      items: activeCat.checklist.items,
                      bgColor: activeCat.tint,
                    })
                  }
                  className="px-3 py-1 rounded-full bg-[#213D62] text-[#FFFDF7] text-[10px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add checklist
                </button>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-[#30343B]/85">
                {activeCat.checklist.items.map((it) => (
                  <li key={it}>☐ {it}</li>
                ))}
              </ul>
            </div>

            {/* Prompts */}
            {activeCat.prompts?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {activeCat.prompts.map((p) => (
                  <button
                    key={p}
                    onClick={() => onAddItem?.({ type: 'note', text: p, bgColor: '#FFFDF7' })}
                    className="text-[11px] italic text-[#213D62]/80 hover:text-[#6FBE4B] underline decoration-dotted underline-offset-4"
                  >
                    + “{p}”
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {!compact && (
        <>
          {/* B. Things you could try */}
          <section className="space-y-3">
            <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">B. Things you could try</h2>
            <div className="flex flex-wrap gap-2">
              {THINGS_TO_TRY.map((t) => (
                <button
                  key={t}
                  onClick={() => onAddItem?.({ type: 'note', text: t, bgColor: '#F5E6A8' })}
                  className="px-3.5 py-2 rounded-2xl dreamscape-paper-card text-xs font-bold text-[#213D62] hover:bg-[#F5E6A8] transition-colors flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-[#6FBE4B]" /> {t}
                </button>
              ))}
            </div>
          </section>

          {/* C. Break a big dream into smaller goals */}
          <section className="space-y-3">
            <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">
              C. Break a big dream into smaller goals
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DREAM_BREAKDOWNS.map((bd) => (
                <div key={bd.id} className="dreamscape-paper-card rounded-3xl p-5 space-y-3 bg-[#FFFDF7]">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#6FBE4B]">Big dream</span>
                    <h3 className="dreamscape-display text-xl font-bold text-[#213D62]">“{bd.bigDream}”</h3>
                    <p className="text-xs text-[#30343B]/75 mt-0.5">Long-term: {bd.longTerm}</p>
                  </div>
                  <div className="space-y-1 text-xs text-[#30343B]">
                    <p className="font-bold text-[#213D62]">Short-term goals:</p>
                    <ol className="list-decimal list-inside space-y-0.5 text-[11px]">
                      {bd.shortTerm.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ol>
                  </div>
                  <button
                    onClick={() =>
                      onAddItem?.({
                        type: 'checklist',
                        title: bd.bigDream,
                        items: bd.checklist,
                        bgColor: '#E3F0DC',
                      })
                    }
                    className="w-full py-2.5 rounded-xl bg-[#213D62] hover:bg-[#1a3150] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add to My Vision
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* D. Bucket list & E. Future self */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="space-y-3">
              <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">D. My bucket list</h2>
              <div className="dreamscape-paper-card rounded-3xl p-5 space-y-2 bg-[#FFFDF7]">
                {BUCKET_LIST_IDEAS.map((b) => (
                  <button
                    key={b.text}
                    onClick={() => onAddItem?.({ type: 'note', text: `${b.area}: ${b.text}`, bgColor: '#DCD5EF' })}
                    className="w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-[#F8F5ED] text-xs"
                  >
                    <span>
                      <strong className="text-[#213D62]">{b.area}:</strong> {b.text}
                    </span>
                    <Plus className="w-3.5 h-3.5 text-[#6FBE4B] shrink-0" />
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">E. My future self</h2>
              <div className="dreamscape-paper-card rounded-3xl p-5 space-y-2 bg-[#F5E6A8]/35">
                {FUTURE_SELF_PROMPTS.map((q) => (
                  <button
                    key={q}
                    onClick={() => onAddItem?.({ type: 'note', text: q, bgColor: '#F5E6A8' })}
                    className="w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#FFFDF7]/80 hover:bg-[#FFFDF7] text-xs font-semibold text-[#213D62]"
                  >
                    <span>{q}</span>
                    <Plus className="w-3.5 h-3.5 text-[#6FBE4B] shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* F. Sample vision boards (pick individual elements, not rigid templates) */}
          <section className="space-y-3">
            <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">
              F. Sample vision boards (borrow any piece)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SAMPLE_BOARDS.map((smp) => (
                <div
                  key={smp.id}
                  className="dreamscape-paper-card rounded-2xl p-4 space-y-3"
                  style={{ backgroundColor: smp.accent + '66' }}
                >
                  <p className="dreamscape-display text-base font-bold text-[#213D62] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#6FBE4B]" /> {smp.name}
                  </p>
                  {smp.items.map((it, i) => (
                    <button
                      key={i}
                      onClick={() =>
                        it.kind === 'checklist'
                          ? onAddItem?.({ type: 'checklist', title: it.title, items: it.items, bgColor: '#FFFDF7' })
                          : onAddItem?.({ type: 'quote', text: it.label })
                      }
                      className="w-full text-left px-3 py-2 rounded-xl bg-[#FFFDF7] hover:bg-[#213D62] hover:text-white text-[11px] font-bold text-[#213D62] transition-colors"
                    >
                      + {it.kind === 'checklist' ? `${it.title} (${it.items.length} items)` : it.label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </section>

          {/* G. Learn from the Greats / Habits Worth Exploring */}
          <section className="space-y-3">
            <div>
              <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">
                G. Learn from the Greats — Habits Worth Exploring
              </h2>
              <p className="text-xs text-[#30343B]/70 mt-0.5">
                Documented habits and lessons from diverse fields — adapt what fits your life.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ROLE_MODELS.map((rm) => (
                <div key={rm.id} className="dreamscape-paper-card rounded-3xl p-5 bg-[#FFFDF7] space-y-2.5 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6FBE4B]">{rm.field}</span>
                    <h3 className="dreamscape-display text-lg font-bold text-[#213D62]">{rm.name}</h3>
                    <p className="text-[11px] text-[#30343B]/80">{rm.knownFor}</p>
                    <p className="text-[11px] text-[#213D62] bg-[#F8F5ED] p-2.5 rounded-xl">
                      <strong>Habit:</strong> {rm.habit}
                    </p>
                    <p className="text-[11px] text-[#30343B]/75">
                      <strong>Try this week:</strong> {rm.experiment}
                    </p>
                    <p className="text-[10px] text-[#30343B]/50 italic">{rm.source}</p>
                  </div>
                  <button
                    onClick={() => onAddItem?.({ type: 'note', text: `${rm.name}: ${rm.experiment}`, bgColor: '#F5E6A8' })}
                    className="w-full py-2 rounded-xl bg-[#213D62]/8 hover:bg-[#213D62] hover:text-white text-[#213D62] text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add habit to board
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* H. Challenges & Experiences + Reflection Prompts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="space-y-3">
              <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">H. Challenges &amp; Experiences</h2>
              <div className="space-y-3">
                {CHALLENGE_LIBRARY.map((grp) => (
                  <div key={grp.area} className="dreamscape-paper-card rounded-2xl p-4 bg-[#FFFDF7] space-y-2">
                    <p className="text-xs font-bold text-[#213D62]">{grp.emoji} {grp.area}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {grp.items.map((ch) => (
                        <button
                          key={ch.title}
                          onClick={() => onAddItem?.({ type: 'note', text: `${ch.title} (${ch.effort})`, bgColor: '#E3F0DC' })}
                          className="px-2.5 py-1 rounded-full bg-[#F8F5ED] hover:bg-[#6FBE4B] hover:text-white text-[11px] font-semibold text-[#213D62] border border-[#213D62]/10 transition-colors"
                        >
                          + {ch.title}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">I. Reflection &amp; Dream Prompts</h2>
              <div className="dreamscape-paper-card rounded-3xl p-5 bg-[#DCD5EF]/30 space-y-2">
                {REFLECTION_PROMPTS_2.map((q) => (
                  <button
                    key={q}
                    onClick={() => onAddItem?.({ type: 'note', text: q, bgColor: '#FFFDF7' })}
                    className="w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FFFDF7]/90 hover:bg-[#FFFDF7] text-xs font-semibold text-[#213D62]"
                  >
                    <span>{q}</span>
                    <Plus className="w-3.5 h-3.5 text-[#6FBE4B] shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  )
}

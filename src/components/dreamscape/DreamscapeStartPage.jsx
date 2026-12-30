import { Sparkles, Compass, ArrowRight, Palette } from 'lucide-react'

export default function DreamscapeStartPage({ onCreateVision, onInspireMe }) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <p className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFFDF7] border border-[#213D62]/15 text-[11px] font-bold uppercase tracking-[0.2em] text-[#6FBE4B]">
          <Sparkles className="w-3.5 h-3.5" /> The X Factors · Dreamscape
        </p>
        <h1 className="dreamscape-display text-4xl sm:text-5xl font-bold text-[#213D62] leading-tight">
          Imagine your future. Build what excites you. ✨
        </h1>
        <p className="text-sm sm:text-base text-[#30343B]/80 leading-relaxed">
          Whether you already have a clear picture or you’re still figuring it out, start wherever feels right.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Option A: Create Your Vision */}
        <button
          onClick={onCreateVision}
          className="dreamscape-paper-card rounded-3xl p-7 sm:p-8 text-left space-y-5 bg-[#FFFDF7] hover:border-[#213D62] transition-all hover:-translate-y-1 group"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#213D62] text-[#FFFDF7] flex items-center justify-center">
            <Palette className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#6FBE4B]">Option A</span>
            <h2 className="dreamscape-display text-2xl sm:text-3xl font-bold text-[#213D62]">
              Create Your Vision
            </h2>
            <p className="text-xs sm:text-sm text-[#30343B]/80 leading-relaxed">
              Already know what you want? Jump into your Vision Board Studio, start with a blank canvas, or pick a sample board anytime.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 text-xs font-bold text-[#213D62] group-hover:translate-x-1 transition-transform">
            Open My Vision &amp; Studio <ArrowRight className="w-4 h-4" />
          </span>
        </button>

        {/* Option B: Inspire Me */}
        <button
          onClick={onInspireMe}
          className="dreamscape-paper-card rounded-3xl p-7 sm:p-8 text-left space-y-5 bg-[#F5E6A8]/40 hover:border-[#213D62] transition-all hover:-translate-y-1 group"
        >
          <div className="w-14 h-14 rounded-2xl bg-[#6FBE4B] text-white flex items-center justify-center">
            <Compass className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#213D62]">Option B</span>
            <h2 className="dreamscape-display text-2xl sm:text-3xl font-bold text-[#213D62]">
              Inspire Me — I’m Not Sure Where to Start
            </h2>
            <p className="text-xs sm:text-sm text-[#30343B]/80 leading-relaxed">
              Explore life possibilities, habits of great thinkers &amp; athletes, challenges, reflection prompts, and sample boards — then add anything you like to your board.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 text-xs font-bold text-[#213D62] group-hover:translate-x-1 transition-transform">
            Explore Inspiration <ArrowRight className="w-4 h-4" />
          </span>
        </button>
      </div>
    </div>
  )
}

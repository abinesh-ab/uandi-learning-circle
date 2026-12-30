import { useState, useRef, useCallback, lazy, Suspense } from 'react'
import confetti from 'canvas-confetti'
import { jamQuestions, activitiesList } from '../../data/activitiesData'
import { Lock } from 'lucide-react'
import CineClueArena from './cineclue/CineClueArena'

const DreamscapeLayout = lazy(() => import('../dreamscape/DreamscapeLayout'))

const TABS = [
  { id: 'spin-jam',  label: '🎡 Spin & Jam' },
  { id: 'cineclue',  label: '🎬 CineClue' },
  { id: 'dreamscape', label: '✨ Vision Board Builder' },
]

export default function ActivitiesPage({ spinJamUnlocked = false, onRequestUnlockSpinJam }) {
  const [activeTab, setActiveTab] = useState('spin-jam')
  const [spinning, setSpinning] = useState(false)
  const [selectedQuestion, setSelectedQuestion] = useState(null)
  const wheelRef = useRef(null)

  const spinWheel = useCallback(() => {
    if (!spinJamUnlocked) {
      if (onRequestUnlockSpinJam) onRequestUnlockSpinJam()
      return
    }
    if (spinning) return
    setSpinning(true)
    setSelectedQuestion(null)

    const wheel = wheelRef.current
    if (wheel) {
      wheel.style.transition = 'transform 4.5s cubic-bezier(0.15, 0.85, 0.35, 1)'
      const randomDeg = 1440 + Math.floor(Math.random() * 360)
      wheel.style.transform = `rotate(${randomDeg}deg)`
    }

    setTimeout(() => {
      const chosen = jamQuestions[Math.floor(Math.random() * jamQuestions.length)]
      setSelectedQuestion(chosen)
      setSpinning(false)
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } })
    }, 4600)
  }, [spinning, spinJamUnlocked, onRequestUnlockSpinJam])

  const resetSpin = useCallback(() => {
    setSelectedQuestion(null)
    setSpinning(false)
  }, [])

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="text-center space-y-2 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-violet-700 text-xs font-bold uppercase tracking-wider shadow-sm">
          🎯 LC Activities
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-slate-900 font-heading">
          Learn, Play & <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-amber-500">Think Together</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Interactive activities for team calls, openers, and deep perspective building.
        </p>
      </div>

      {/* Activity Cards List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {activitiesList.map(({ id, title, icon, desc, isLocked, badge }) => (
          <button
            key={id}
            onClick={() => !isLocked && TABS.find(t => t.id === id) && setActiveTab(id)}
            className={`glass-card p-4 rounded-3xl border text-left transition-all ${
              isLocked
                ? 'border-slate-200 opacity-70 cursor-default'
                : id === activeTab
                  ? 'border-violet-400 bg-gradient-to-br from-violet-50 to-white shadow-lg ring-2 ring-violet-200 -translate-y-0.5'
                  : 'border-violet-200 bg-gradient-to-br from-violet-50/40 to-white shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer'
            } flex flex-col gap-2 relative overflow-hidden`}
          >
            <div className="flex items-center justify-between">
              <span className="text-2xl">{icon}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase flex items-center gap-1 ${
                  isLocked ? 'bg-slate-100 text-slate-500 border border-slate-200' : 'bg-violet-100 text-violet-700'
                }`}
              >
                {isLocked && <Lock className="w-2.5 h-2.5 text-slate-400" />}
                <span>{badge}</span>
              </span>
            </div>
            <h3 className="text-xs font-bold text-slate-900 font-heading leading-tight">{title}</h3>
            <p className="text-[10px] text-slate-500 leading-relaxed">{desc}</p>
          </button>
        ))}
      </div>

      {/* ── Tab Switcher ── */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-0">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-xs font-black rounded-t-xl transition-all border-b-2 ${
              activeTab === tab.id
                ? 'border-violet-600 text-violet-700 bg-violet-50'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}
      {activeTab === 'spin-jam' && (
        <div className="glass-card p-6 sm:p-10 rounded-3xl border-2 border-violet-300 bg-gradient-to-br from-violet-50/50 via-white to-blue-50/30 shadow-xl max-w-3xl mx-auto text-center space-y-6 relative overflow-hidden">
          <div className="space-y-1">
            <span className="text-xs font-black text-violet-600 uppercase tracking-widest block">FEATURED GAME</span>
            <h2 className="text-3xl font-black text-slate-900 font-heading">🎡 SPIN &amp; JAM</h2>
            <p className="text-xs sm:text-sm text-slate-600">Spin the wheel. Get a question. Let&apos;s jam.</p>
          </div>

          {!spinJamUnlocked ? (
            <div className="p-8 bg-slate-900/90 backdrop-blur-md rounded-3xl border border-slate-700 text-white space-y-4 max-w-md mx-auto shadow-2xl my-4 animate-fade-in">
              <div className="w-14 h-14 rounded-full bg-violet-500/20 border border-violet-500/40 text-violet-400 flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-black font-heading text-white">Spin &amp; Jam Locked</h3>
                <p className="text-xs text-slate-300">Enter passcode to unlock the wheel and play.</p>
              </div>
              <button
                onClick={onRequestUnlockSpinJam}
                className="w-full py-3.5 bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-xl shadow-violet-600/40 transition-all hover:scale-105"
              >
                Unlock Spin &amp; Jam 🎲
              </button>
            </div>
          ) : (
            <>
              <div className="relative flex justify-center py-4">
                <div
                  className="absolute top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0"
                  style={{
                    borderLeft: '14px solid transparent',
                    borderRight: '14px solid transparent',
                    borderTop: '22px solid #7C3AED',
                  }}
                />
                <div
                  ref={wheelRef}
                  onClick={spinWheel}
                  className="w-60 h-60 sm:w-64 sm:h-64 rounded-full border-4 border-white shadow-2xl relative flex items-center justify-center cursor-pointer select-none bg-gradient-to-tr from-violet-600 via-blue-600 to-amber-500"
                  title="Click to spin!"
                >
                  <div className="w-28 h-28 rounded-full bg-white shadow-inner flex flex-col items-center justify-center z-10 p-2">
                    <span className="text-3xl">🎲</span>
                    <span className="text-xs font-black text-slate-800 uppercase tracking-wide mt-1">
                      {spinning ? 'SPINNING...' : 'SPIN'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={spinWheel}
                disabled={spinning}
                className="px-10 py-4 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-black text-base rounded-2xl shadow-lg shadow-violet-600/30 hover:scale-105 transition-all inline-flex items-center gap-2"
              >
                {spinning ? '🌀 Spinning Wheel (4s)...' : '🎲 SPIN THE WHEEL'}
              </button>

              {selectedQuestion && (
                <div className="p-6 bg-white rounded-3xl border-2 border-violet-400 space-y-4 shadow-xl text-center max-w-xl mx-auto animate-fade-in">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-100 text-violet-800 text-[10px] font-black uppercase tracking-wider">
                    ✨ YOUR JAM TOPIC • {selectedQuestion.tag}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 font-heading leading-snug">
                    &ldquo;{selectedQuestion.question}&rdquo;
                  </h3>
                  <p className="text-xs font-bold text-brand-blue pt-1">🎤 Your turn. Take it away.</p>
                  <button
                    onClick={resetSpin}
                    className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl shadow-sm transition-all"
                  >
                    🔄 Spin Again
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'cineclue' && (
        <div className="max-w-4xl mx-auto">
          <CineClueArena />
        </div>
      )}

      {activeTab === 'dreamscape' && (
        <div className="-mx-4 sm:-mx-6 rounded-3xl overflow-hidden border border-[#213D62]/12 shadow-sm">
          <Suspense
            fallback={
              <div className="py-20 text-center text-sm font-bold text-[#213D62] bg-[#F8F5ED]">
                Opening Dreamscape…
              </div>
            }
          >
            <DreamscapeLayout />
          </Suspense>
        </div>
      )}
    </div>
  )
}

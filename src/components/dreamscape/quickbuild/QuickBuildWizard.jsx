import { useState, useMemo, useRef } from 'react'
import confetti from 'canvas-confetti'
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Check,
  Shuffle,
  Sliders,
  Download,
  Lock,
  Globe,
  X,
  Flame,
  Heart,
} from 'lucide-react'
import { BOARD_FORMATS, getFormatById } from '../../../data/dreamscape/formats'
import { WORDS_OF_2027, LIFE_AREAS_2, DREAM_DECK_CARDS } from '../../../data/dreamscape/lifeAreas2'
import { SAMPLE_BOARDS_2 } from '../../../data/dreamscape/sampleBoards2'
import { autoArrangeMagicBoard } from '../../../utils/magicBoardArrange'
import { savePersonalBoard } from '../../../services/dreamscapeOpenService'
import { exportStageAsPNG, exportStageAsPDF, captureStageThumbnail } from '../../../utils/canvasExport'
import CanvasStage from '../editor/CanvasStage'

export default function QuickBuildWizard({
  member,
  lcSlug = 'the-x-factors',
  onBack,
  onOpenStudio,
  onSaved,
}) {
  const stageRef = useRef(null)
  const [step, setStep] = useState(1) // 1..8
  const [formatId, setFormatId] = useState('a4')
  const [wordOfYear, setWordOfYear] = useState('Brave')
  const [customWord, setCustomWord] = useState('')
  const [selectedAreas, setSelectedAreas] = useState(['courage', 'firsts', 'career-launch'])
  const [deckIndex, setDeckIndex] = useState(0)
  const [picks, setPicks] = useState([])
  const [shuffleSeed, setShuffleSeed] = useState(0)
  const [commitment, setCommitment] = useState({ dream: '', firstStep: '', date: 'This Saturday' })

  // Save & privacy (with separate edit key!)
  const [protect, setProtect] = useState(false)
  const [viewPassword, setViewPassword] = useState('')
  const [editKey, setEditKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [savedDone, setSavedDone] = useState(false)
  const [showSamples, setShowSamples] = useState(false)

  const activeWord = customWord.trim() || wordOfYear
  const fmt = getFormatById(formatId)

  const deckCards = useMemo(() => {
    const filtered = DREAM_DECK_CARDS.filter((c) => selectedAreas.includes(c.areaId))
    return filtered.length >= 4 ? filtered : DREAM_DECK_CARDS
  }, [selectedAreas])

  const currentCard = deckCards[deckIndex] || null

  const magicElements = useMemo(
    () =>
      autoArrangeMagicBoard({
        formatId,
        wordOfYear: activeWord,
        picks,
        commitment: step >= 7 ? commitment : null,
        shuffleSeed,
      }),
    [formatId, activeWord, picks, commitment, shuffleSeed, step]
  )

  const toggleArea = (id) => {
    setSelectedAreas((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 5 ? [...prev, id] : prev
    )
  }

  const handleSwipe = (action) => {
    if (!currentCard) return
    if (action === 'want' || action === 'wild') {
      setPicks((prev) => {
        if (prev.some((p) => p.id === currentCard.id)) return prev
        return [...prev, { ...currentCard, isWild: action === 'wild' }]
      })
    }
    if (deckIndex + 1 >= deckCards.length) {
      setStep(5)
    } else {
      setDeckIndex((i) => i + 1)
    }
  }

  const handleFinishCelebrate = async () => {
    setSaveError('')
    if (protect && viewPassword.length < 4) {
      setSaveError('Viewing password must be at least 4 characters.')
      return
    }
    if (editKey && editKey.length < 4) {
      setSaveError('Edit key must be at least 4 characters.')
      return
    }
    setSaving(true)
    try {
      const thumb = protect ? '' : captureStageThumbnail(stageRef)
      const res = await savePersonalBoard({
        memberKey: member?.id,
        memberName: member?.name,
        lcSlug,
        title: `${activeWord} 2027`,
        format: formatId,
        wordOfYear: activeWord,
        lifeAreas: selectedAreas,
        commitment,
        thumbnailUrl: thumb,
        elements: magicElements,
        protect,
        newPassword: protect ? viewPassword : '',
        newEditKey: editKey,
      })
      if (!res.ok) {
        setSaveError(res.error || 'Could not save board.')
        return
      }
      setSavedDone(true)
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.55 } })
      onSaved?.(res)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Progress Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={step === 1 ? onBack : () => setStep((s) => Math.max(1, s - 1))}
          className="flex items-center gap-1 text-xs font-bold text-[#213D62] hover:text-[#6FBE4B]"
        >
          <ArrowLeft className="w-4 h-4" /> {step === 1 ? 'Back' : 'Previous'}
        </button>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <span
              key={n}
              className={`h-1.5 rounded-full transition-all ${
                n === step ? 'w-7 bg-[#213D62]' : n < step ? 'w-3 bg-[#6FBE4B]' : 'w-3 bg-[#213D62]/15'
              }`}
            />
          ))}
        </div>
        <button
          onClick={() =>
            onOpenStudio({
              board: {
                id: null,
                title: `${activeWord} 2027`,
                format: formatId,
                is_protected: false,
                background_config: { type: 'paper', color: '#F8F5ED', pattern: 'dots' },
              },
              elements: magicElements,
            })
          }
          className="text-xs font-bold text-[#213D62] hover:text-[#6FBE4B] flex items-center gap-1"
        >
          <Sliders className="w-3.5 h-3.5" /> Studio Mode
        </button>
      </div>

      {/* STEP 1: Pick a Size */}
      {step === 1 && (
        <div className="space-y-6 text-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#6FBE4B]">Step 1 · 15 sec</p>
            <h1 className="dreamscape-display text-3xl sm:text-4xl font-bold text-[#213D62]">
              Where will you see your board?
            </h1>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
            {BOARD_FORMATS.map((f) => {
              const active = formatId === f.id
              return (
                <button
                  key={f.id}
                  onClick={() => setFormatId(f.id)}
                  className={`dreamscape-paper-card rounded-2xl p-5 space-y-2 border-2 transition-all ${
                    active ? 'border-[#213D62] bg-[#F5E6A8]/35' : 'border-transparent bg-[#FFFDF7]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{f.emoji}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#213D62]/8 text-[#213D62]">
                      {f.exportWidth}×{f.exportHeight}
                    </span>
                  </div>
                  <h3 className="dreamscape-display text-lg font-bold text-[#213D62]">{f.name}</h3>
                  <p className="text-xs font-semibold text-[#6FBE4B]">{f.bestFor}</p>
                  <p className="text-[11px] text-[#30343B]/70">{f.guide}</p>
                </button>
              )
            })}
          </div>
          <button
            onClick={() => setStep(2)}
            className="px-7 py-3.5 rounded-2xl bg-[#213D62] text-white text-sm font-bold inline-flex items-center gap-2"
          >
            Next: Pick your word <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STEP 2: Pick a Word */}
      {step === 2 && (
        <div className="space-y-6 text-center max-w-2xl mx-auto">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#6FBE4B]">Step 2 · 30 sec</p>
            <h1 className="dreamscape-display text-3xl sm:text-4xl font-bold text-[#213D62]">
              Pick one word for 2027
            </h1>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {WORDS_OF_2027.map((w) => {
              const active = !customWord && wordOfYear === w.word
              return (
                <button
                  key={w.word}
                  onClick={() => { setWordOfYear(w.word); setCustomWord('') }}
                  className={`dreamscape-paper-card rounded-2xl p-4 text-left border-2 transition-all ${
                    active ? 'border-[#213D62] bg-[#F5E6A8]/55' : 'border-transparent bg-[#FFFDF7]'
                  }`}
                >
                  <span className="text-2xl">{w.emoji}</span>
                  <p className="dreamscape-display text-xl font-bold text-[#213D62] mt-1">{w.word}</p>
                  <p className="text-[11px] text-[#30343B]/70">{w.vibe}</p>
                </button>
              )
            })}
          </div>
          <input
            type="text"
            value={customWord}
            onChange={(e) => setCustomWord(e.target.value)}
            placeholder="Or type your own word..."
            className="w-full max-w-sm mx-auto px-4 py-3 rounded-xl bg-[#FFFDF7] border border-[#213D62]/20 text-sm font-bold text-center text-[#213D62]"
          />
          <div>
            <button
              onClick={() => setStep(3)}
              className="px-7 py-3.5 rounded-2xl bg-[#213D62] text-white text-sm font-bold inline-flex items-center gap-2"
            >
              Next: Life areas <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Pick 3 to 5 Life Areas */}
      {step === 3 && (
        <div className="space-y-6 text-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#6FBE4B]">
              Step 3 · Pick 3 to 5 ({selectedAreas.length}/5)
            </p>
            <h1 className="dreamscape-display text-3xl sm:text-4xl font-bold text-[#213D62]">
              Which areas matter most this year?
            </h1>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-left">
            {LIFE_AREAS_2.map((area) => {
              const active = selectedAreas.includes(area.id)
              return (
                <button
                  key={area.id}
                  onClick={() => toggleArea(area.id)}
                  className={`dreamscape-paper-card rounded-2xl p-4 border-2 transition-all space-y-1.5 ${
                    active ? 'border-[#6FBE4B] bg-[#E3F0DC]/50' : 'border-transparent bg-[#FFFDF7]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl">{area.emoji}</span>
                    {active && <Check className="w-4 h-4 text-[#6FBE4B]" />}
                  </div>
                  <h3 className="dreamscape-display text-base font-bold text-[#213D62]">{area.title}</h3>
                  <p className="text-[11px] text-[#30343B]/75">
                    <strong>Start:</strong> {area.comfortable} · <strong>Bigger:</strong> {area.dreamBigger}
                  </p>
                </button>
              )
            })}
          </div>
          <button
            onClick={() => { setDeckIndex(0); setStep(4) }}
            disabled={selectedAreas.length < 1}
            className="px-7 py-3.5 rounded-2xl bg-[#213D62] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center gap-2"
          >
            Start swiping dreams <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STEP 4: Swipe Dreams */}
      {step === 4 && currentCard && (
        <div className="max-w-md mx-auto space-y-5 text-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#6FBE4B]">
              Step 4 · {deckIndex + 1} of {deckCards.length} · {picks.length} picked
            </p>
            <h1 className="dreamscape-display text-2xl sm:text-3xl font-bold text-[#213D62]">
              Swipe what excites you
            </h1>
          </div>

          <div className="dreamscape-polaroid rounded-sm bg-[#FFFDF7] text-left space-y-3">
            <img
              src={currentCard.image_url}
              alt={currentCard.title}
              className="w-full h-56 object-cover rounded-sm"
            />
            <div className="px-2 space-y-1">
              <h3 className="dreamscape-display text-xl font-bold text-[#213D62]">{currentCard.title}</h3>
              <p className="text-xs text-[#30343B]/80">{currentCard.line}</p>
              <p className="text-[11px] font-semibold text-[#6FBE4B]">
                This week: {currentCard.firstStep}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              onClick={() => handleSwipe('skip')}
              className="py-3 rounded-2xl bg-[#FFFDF7] border border-[#213D62]/15 text-xs font-bold text-[#30343B]/70 hover:bg-rose-50 flex items-center justify-center gap-1"
            >
              <X className="w-4 h-4" /> Skip
            </button>
            <button
              onClick={() => handleSwipe('wild')}
              className="py-3 rounded-2xl bg-[#F5E6A8] border border-[#213D62]/15 text-xs font-bold text-[#213D62] hover:bg-[#ebd888] flex items-center justify-center gap-1"
            >
              <Flame className="w-4 h-4 text-amber-600" /> Wow, one day
            </button>
            <button
              onClick={() => handleSwipe('want')}
              className="py-3 rounded-2xl bg-[#6FBE4B] text-white text-xs font-bold hover:bg-[#5ea73e] flex items-center justify-center gap-1"
            >
              <Heart className="w-4 h-4" /> I want this
            </button>
          </div>

          <button onClick={() => setStep(5)} className="text-xs font-bold text-[#213D62]/70 underline">
            Build Magic Board now ({picks.length} picked)
          </button>
        </div>
      )}

      {/* STEP 5 & 6: Magic Board + Make It Yours */}
      {(step === 5 || step === 6) && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#6FBE4B]">
                Magic Board · {fmt.name}
              </p>
              <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">
                Your 2027, taking shape ✨
              </h2>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setShuffleSeed((s) => s + 1)}
                className="px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#213D62]/15 text-xs font-bold text-[#213D62] flex items-center gap-1.5"
              >
                <Shuffle className="w-3.5 h-3.5" /> Shuffle
              </button>
              <button
                onClick={() => setShowSamples((s) => !s)}
                className="px-3.5 py-2 rounded-xl bg-[#DCD5EF]/60 text-xs font-bold text-[#213D62]"
              >
                Sample Boards
              </button>
              <button
                onClick={() =>
                  onOpenStudio({
                    board: {
                      id: null,
                      title: `${activeWord} 2027`,
                      format: formatId,
                      is_protected: false,
                      background_config: { type: 'paper', color: '#F8F5ED', pattern: 'dots' },
                    },
                    elements: magicElements,
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#213D62]/15 text-xs font-bold text-[#213D62] flex items-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5" /> Open in Studio
              </button>
              <button
                onClick={() => {
                  if (!commitment.dream && picks[0]) {
                    setCommitment({
                      dream: picks[0].title,
                      firstStep: picks[0].firstStep,
                      date: 'This Saturday',
                    })
                  }
                  setStep(7)
                }}
                className="px-5 py-2 rounded-xl bg-[#213D62] text-white text-xs font-bold flex items-center gap-1.5"
              >
                Commit to 1 step <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {showSamples && (
            <div className="dreamscape-paper-card rounded-2xl p-4 bg-[#FFFDF7] space-y-3">
              <p className="text-xs font-bold text-[#213D62]">
                Borrow any single dream from our example boards:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {SAMPLE_BOARDS_2.map((smp) => (
                  <div key={smp.id} className="p-3 rounded-xl bg-[#F8F5ED] space-y-2">
                    <p className="dreamscape-display text-sm font-bold text-[#213D62]">
                      {smp.name} · <span className="text-[#6FBE4B]">{smp.word}</span>
                    </p>
                    {smp.dreams.map((d) => (
                      <button
                        key={d.title}
                        onClick={() =>
                          setPicks((prev) => [
                            ...prev,
                            { id: `smp-${Date.now()}-${d.title}`, title: d.title, line: d.why, firstStep: smp.firstStep, image_url: d.image_url },
                          ])
                        }
                        className="w-full text-left text-[11px] px-2 py-1.5 rounded-lg bg-white hover:bg-[#213D62] hover:text-white font-semibold text-[#213D62]"
                      >
                        + {d.title} ({d.deadline})
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="h-[58vh] min-h-[380px] rounded-2xl overflow-hidden bg-[#EFEAE0] border border-[#213D62]/15">
            <CanvasStage
              stageRef={stageRef}
              elements={magicElements}
              backgroundConfig={{ type: 'paper', color: '#F8F5ED', pattern: 'dots' }}
              readOnly
            />
          </div>
        </div>
      )}

      {/* STEP 7: Commit */}
      {step === 7 && (
        <div className="max-w-lg mx-auto dreamscape-paper-card rounded-3xl p-6 sm:p-8 bg-[#FFFDF7] space-y-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#6FBE4B]">Step 7 · 1 min</p>
            <h1 className="dreamscape-display text-3xl font-bold text-[#213D62]">
              One dream. One first step.
            </h1>
            <p className="text-xs text-[#30343B]/75 mt-1">
              Dream huge, start tiny. Pick one step that fits into this week.
            </p>
          </div>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#213D62]">Chosen dream</label>
              <input
                type="text"
                value={commitment.dream}
                onChange={(e) => setCommitment({ ...commitment, dream: e.target.value })}
                placeholder="e.g. Give a 5-minute talk"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#213D62]">First tiny step this week</label>
              <input
                type="text"
                value={commitment.firstStep}
                onChange={(e) => setCommitment({ ...commitment, firstStep: e.target.value })}
                placeholder="e.g. Ask one question in Saturday's session"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs font-semibold"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#213D62]">Target date</label>
              <input
                type="text"
                value={commitment.date}
                onChange={(e) => setCommitment({ ...commitment, date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs font-semibold"
              />
            </div>
          </div>
          <button
            onClick={() => setStep(8)}
            className="w-full py-3.5 rounded-2xl bg-[#6FBE4B] hover:bg-[#5ea73e] text-white text-sm font-bold flex items-center justify-center gap-2"
          >
            Continue to Save &amp; Celebrate <Sparkles className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STEP 8: Celebrate, Privacy (View Password + Separate Edit Key) & Export */}
      {step === 8 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 h-[55vh] min-h-[360px] rounded-2xl overflow-hidden bg-[#EFEAE0] border border-[#213D62]/15">
            <CanvasStage
              stageRef={stageRef}
              elements={magicElements}
              backgroundConfig={{ type: 'paper', color: '#F8F5ED', pattern: 'dots' }}
              readOnly
            />
          </div>

          <div className="lg:col-span-5 dreamscape-paper-card rounded-3xl p-6 bg-[#FFFDF7] space-y-4">
            <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">
              {savedDone ? 'Your 2027 Vision is Saved! ✨' : 'Save & Protect Your Vision'}
            </h2>

            {!savedDone ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setProtect(false)}
                    className={`p-3 rounded-xl border text-left ${!protect ? 'border-[#6FBE4B] bg-[#E3F0DC]/50' : 'border-[#213D62]/15 bg-[#F8F5ED]'}`}
                  >
                    <Globe className="w-4 h-4 text-[#6FBE4B] mb-1" />
                    <p className="text-xs font-bold text-[#213D62]">Open</p>
                    <p className="text-[10px] text-[#30343B]/70">Anyone can view</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProtect(true)}
                    className={`p-3 rounded-xl border text-left ${protect ? 'border-[#213D62] bg-[#DCD5EF]/45' : 'border-[#213D62]/15 bg-[#F8F5ED]'}`}
                  >
                    <Lock className="w-4 h-4 text-[#213D62] mb-1" />
                    <p className="text-xs font-bold text-[#213D62]">Password</p>
                    <p className="text-[10px] text-[#30343B]/70">Locked to viewers</p>
                  </button>
                </div>

                {protect && (
                  <input
                    type="password"
                    value={viewPassword}
                    onChange={(e) => setViewPassword(e.target.value)}
                    placeholder="Viewing password (min 4 chars)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs"
                  />
                )}

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#213D62]">
                    Separate Edit Key (recommended)
                  </label>
                  <input
                    type="password"
                    value={editKey}
                    onChange={(e) => setEditKey(e.target.value)}
                    placeholder="So friends who view cannot edit"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs"
                  />
                </div>

                {saveError && <p className="text-xs font-bold text-rose-700">{saveError}</p>}

                <button
                  onClick={handleFinishCelebrate}
                  disabled={saving}
                  className="w-full py-3 rounded-2xl bg-[#213D62] text-white text-sm font-bold"
                >
                  {saving ? 'Saving...' : 'Save My Vision ✨'}
                </button>
              </>
            ) : (
              <div className="space-y-2.5">
                <button
                  onClick={() => exportStageAsPNG(stageRef, `${activeWord}-2027`, formatId)}
                  className="w-full py-2.5 rounded-xl bg-[#F5E6A8] text-[#213D62] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download {fmt.name} PNG
                </button>
                <button
                  onClick={() => exportStageAsPDF(stageRef, `${activeWord}-2027`, formatId)}
                  className="w-full py-2.5 rounded-xl bg-[#DCD5EF] text-[#213D62] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download {fmt.name} PDF
                </button>
                <button
                  onClick={onBack}
                  className="w-full py-2.5 rounded-xl bg-[#213D62] text-white text-xs font-bold"
                >
                  Done · Back to My Vision
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import confetti from 'canvas-confetti'
import { Download, Share2, Check, Sparkles } from 'lucide-react'

export default function BoardCelebrationModal({
  isOpen,
  onClose,
  board,
  onSaveReflection,
  onDownloadPNG,
  onOpenShare,
  onGoToGallery,
}) {
  const [excites, setExcites] = useState(board?.reflection?.excites || '')
  const [firstStep, setFirstStep] = useState(board?.reflection?.firstStep || '')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setExcites(board?.reflection?.excites || '')
    setFirstStep(board?.reflection?.firstStep || '')
    setSaved(false)
    confetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.55 },
      colors: ['#213D62', '#6FBE4B', '#F5E6A8', '#DCD5EF', '#EBCFD4'],
    })
  }, [isOpen, board?.reflection])

  if (!isOpen) return null

  const handleSave = async () => {
    await onSaveReflection?.({ excites: excites.trim(), firstStep: firstStep.trim() })
    setSaved(true)
  }

  return (
    <div
      className="fixed inset-0 z-[9996] flex items-end sm:items-center justify-center bg-[#213D62]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="dreamscape-paper-card w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 sm:p-8 space-y-5 text-center bg-[#FFFDF7] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dreamscape-washi dreamscape-washi-green w-24 h-6 absolute -top-3 left-1/2 -translate-x-1/2 rotate-1" />
        <div className="text-4xl">✨</div>
        <div className="space-y-1.5">
          <h2 className="dreamscape-display text-3xl font-bold text-[#213D62]">Look what you created! ✨</h2>
          <p className="text-sm text-[#30343B]/75">
            You just gave your dreams a space to exist. Take a quiet moment to look at your board.
          </p>
        </div>

        <div className="space-y-3 text-left">
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#213D62]">What excites you the most? (Optional)</label>
            <textarea
              rows={2}
              value={excites}
              onChange={(e) => { setExcites(e.target.value); setSaved(false) }}
              placeholder="Write a quick feeling or thought..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs focus:outline-none focus:border-[#213D62] resize-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#213D62]">
              What’s one thing you want to start doing this week? (Optional)
            </label>
            <input
              type="text"
              value={firstStep}
              onChange={(e) => { setFirstStep(e.target.value); setSaved(false) }}
              placeholder="Even the smallest step counts..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs focus:outline-none focus:border-[#213D62]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            onClick={handleSave}
            className="py-2.5 rounded-xl bg-[#6FBE4B] hover:bg-[#5ea73e] text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            {saved ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
            {saved ? 'Vision saved!' : 'Save my vision'}
          </button>
          <button
            onClick={onDownloadPNG}
            className="py-2.5 rounded-xl bg-[#F5E6A8] hover:bg-[#ebd888] text-[#213D62] text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Download PNG
          </button>
          <button
            onClick={() => { onClose(); onOpenShare() }}
            className="py-2.5 rounded-xl bg-[#DCD5EF]/70 hover:bg-[#DCD5EF] text-[#213D62] text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" /> Share with X Factors
          </button>
          <button
            onClick={() => { onClose(); onGoToGallery() }}
            className="py-2.5 rounded-xl bg-[#213D62] hover:bg-[#1a3150] text-white text-xs font-bold"
          >
            Go to My Vision
          </button>
        </div>
      </div>
    </div>
  )
}

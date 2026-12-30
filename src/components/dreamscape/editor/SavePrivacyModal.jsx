import { useState, useEffect } from 'react'
import { X, Lock, Globe, ShieldCheck, KeyRound } from 'lucide-react'

export default function SavePrivacyModal({
  isOpen,
  onClose,
  isCurrentlyProtected = false,
  onSaveChoice,
  currentPasswordHint = false,
}) {
  const [choice, setChoice] = useState(isCurrentlyProtected ? 'protected' : 'open')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setChoice(isCurrentlyProtected ? 'protected' : 'open')
    setPassword('')
    setConfirm('')
    setError('')
  }, [isOpen, isCurrentlyProtected])

  if (!isOpen) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const wantsProtect = choice === 'protected'
    const needsNewPassword = wantsProtect && (!isCurrentlyProtected || password.length > 0)

    if (needsNewPassword) {
      if (password.length < 4) {
        setError('Please enter a password of at least 4 characters.')
        return
      }
      if (password !== confirm) {
        setError('Passwords do not match. Please check and try again.')
        return
      }
    }

    setBusy(true)
    try {
      const res = await onSaveChoice({
        protect: wantsProtect,
        newPassword: needsNewPassword ? password : '',
      })
      if (res && res.ok === false) {
        setError(res.error || 'Could not save privacy setting.')
      } else {
        onClose()
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[9997] flex items-end sm:items-center justify-center bg-[#213D62]/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="dreamscape-paper-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 sm:p-7 space-y-5 bg-[#FFFDF7] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dreamscape-washi w-24 h-5 absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-1" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="dreamscape-display text-2xl font-bold text-[#213D62]">
              How would you like to keep your vision?
            </h3>
            <p className="text-xs text-[#30343B]/70 mt-1">
              Your vision is personal. You decide who gets to see it.
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-[#213D62]/10 text-[#213D62]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => { setChoice('open'); setError('') }}
              className={`w-full p-4 rounded-2xl border-2 text-left flex items-start gap-3 transition-all ${
                choice === 'open'
                  ? 'border-[#6FBE4B] bg-[#E3F0DC]/50'
                  : 'border-[#213D62]/12 bg-[#F8F5ED]'
              }`}
            >
              <Globe className="w-5 h-5 text-[#6FBE4B] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-[#213D62]">Keep it open for everyone to see</p>
                <p className="text-[11px] text-[#30343B]/70 mt-0.5">
                  Anyone in the Learning Circle can view, download, and celebrate your vision.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => { setChoice('protected'); setError('') }}
              className={`w-full p-4 rounded-2xl border-2 text-left flex items-start gap-3 transition-all ${
                choice === 'protected'
                  ? 'border-[#213D62] bg-[#DCD5EF]/45'
                  : 'border-[#213D62]/12 bg-[#F8F5ED]'
              }`}
            >
              <Lock className="w-5 h-5 text-[#213D62] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-[#213D62]">Protect it with a password</p>
                <p className="text-[11px] text-[#30343B]/70 mt-0.5">
                  Hidden from previews and API queries. Password is verified server-side with bcrypt hashing.
                </p>
              </div>
            </button>
          </div>

          {choice === 'protected' && (
            <div className="space-y-3 p-4 rounded-2xl bg-[#F8F5ED] border border-[#213D62]/12">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#213D62]">
                <KeyRound className="w-3.5 h-3.5" />
                <span>
                  {isCurrentlyProtected && currentPasswordHint
                    ? 'Leave blank to keep your current password, or enter a new one:'
                    : 'Set a password for your vision:'}
                </span>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (min 4 characters)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#213D62]/15 text-xs focus:outline-none focus:border-[#213D62]"
              />
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Confirm password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#213D62]/15 text-xs focus:outline-none focus:border-[#213D62]"
              />
              <p className="text-[10px] text-[#30343B]/65 leading-relaxed flex items-start gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#6FBE4B] shrink-0 mt-0.5" />
                <span>
                  We never store raw passwords or expose hashes. Note: without login, a password protects access to the board but doesn’t independently verify real-world identity. If forgotten, an LC admin can reset protection in Supabase.
                </span>
              </p>
            </div>
          )}

          {error && (
            <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-2xl bg-[#213D62] hover:bg-[#1a3150] disabled:opacity-60 text-[#FFFDF7] font-bold text-sm transition-colors"
          >
            {busy ? 'Saving securely...' : 'Save my vision ✨'}
          </button>
        </form>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Lock, Mail, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react'
import { friendlyErrorMessage } from '../../utils/dreamscapePermissions'

export default function DreamscapeAuthGate({ auth, onCloseGuest }) {
  const [mode, setMode] = useState('signin') // 'signin' | 'signup' | 'magic'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      if (mode === 'magic') {
        await auth.sendMagicLink(email)
        setNotice('Magic link sent! Check your email inbox to step into Dreamscape.')
      } else if (mode === 'signup') {
        const data = await auth.signUp({ email, password, displayName })
        if (!data?.session) {
          setNotice('Account created! Check your email to confirm, then sign in.')
        }
      } else {
        await auth.signIn({ email, password })
      }
    } catch (err) {
      setError(friendlyErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-14">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        {/* Left: Scrapbook teaser */}
        <div className="space-y-5 text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5E6A8]/70 border border-[#213D62]/15 text-[#213D62] text-[11px] font-bold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" /> The X Factors · Dreamscape
          </div>
          <h1 className="dreamscape-display text-4xl sm:text-5xl font-bold text-[#213D62] leading-[1.08]">
            Your dreams deserve a private space of their own.
          </h1>
          <p className="text-sm text-[#30343B]/80 leading-relaxed max-w-md mx-auto md:mx-0">
            Dream it. Visualise it. Own it. Work towards it. Sign in once so your personal vision boards stay encrypted and private — visible only to you unless you choose to share.
          </p>

          <div className="hidden md:flex items-center gap-4 pt-2">
            <div className="dreamscape-polaroid w-32 -rotate-3 rounded-sm">
              <div className="h-24 bg-[#DCD5EF]/70 flex items-center justify-center text-3xl">✨</div>
              <p className="dreamscape-hand text-base text-[#213D62] text-center mt-1.5">2027 vibes</p>
            </div>
            <div className="dreamscape-polaroid w-32 rotate-3 rounded-sm mt-5">
              <div className="h-24 bg-[#EBCFD4]/70 flex items-center justify-center text-3xl">🌻</div>
              <p className="dreamscape-hand text-base text-[#213D62] text-center mt-1.5">big little joys</p>
            </div>
            <div className="dreamscape-paper-card p-3 w-36 -rotate-2 rounded-sm bg-[#F5E6A8]/90 text-left">
              <p className="dreamscape-note text-sm text-[#213D62] leading-snug">
                “Privacy by default. Always.”
              </p>
            </div>
          </div>
        </div>

        {/* Right: Auth Card */}
        <div className="dreamscape-paper-card rounded-2xl p-6 sm:p-8 relative">
          <div className="dreamscape-washi w-24 h-6 -top-3 left-1/2 -translate-x-1/2 absolute -rotate-2 rounded-[2px]" />

          <div className="flex items-center gap-2 text-[#213D62] mb-5">
            <ShieldCheck className="w-5 h-5 text-[#6FBE4B]" />
            <h2 className="dreamscape-display text-xl font-bold">
              {mode === 'signin' && 'Welcome back'}
              {mode === 'signup' && 'Create your private space'}
              {mode === 'magic' && 'Sign in with a magic link'}
            </h2>
          </div>

          <div className="flex gap-1.5 p-1 bg-[#F8F5ED] rounded-xl mb-5 border border-[#213D62]/10">
            {[
              { id: 'signin', label: 'Sign In' },
              { id: 'signup', label: 'Sign Up' },
              { id: 'magic', label: 'Magic Link' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setMode(tab.id); setError(''); setNotice('') }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                  mode === tab.id
                    ? 'bg-[#213D62] text-[#FFFDF7] shadow-sm'
                    : 'text-[#30343B]/70 hover:text-[#213D62]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#213D62]">Your Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How should Dreamscape greet you?"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-sm text-[#30343B] focus:outline-none focus:border-[#213D62]"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#213D62]">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#213D62]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-sm text-[#30343B] focus:outline-none focus:border-[#213D62]"
                />
              </div>
            </div>

            {mode !== 'magic' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#213D62]">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#213D62]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-sm text-[#30343B] focus:outline-none focus:border-[#213D62]"
                  />
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
            {notice && (
              <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#213D62] hover:bg-[#1a3150] disabled:opacity-60 text-[#FFFDF7] font-bold text-sm flex items-center justify-center gap-2 transition-all"
            >
              {busy
                ? 'One moment...'
                : mode === 'magic'
                ? 'Send Magic Link'
                : mode === 'signup'
                ? 'Start Dreaming'
                : 'Enter Dreamscape'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#213D62]/10 space-y-2.5 text-center">
            <p className="text-[11px] text-[#30343B]/60">
              Private boards are protected with database-level Row Level Security. Other hub tabs stay login-free.
            </p>
            <button
              type="button"
              onClick={() => { auth.enterGuestMode(); onCloseGuest?.() }}
              className="text-xs font-semibold text-[#213D62] hover:text-[#6FBE4B] underline underline-offset-4 transition-colors"
            >
              Explore & build locally first (saves in this browser)
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

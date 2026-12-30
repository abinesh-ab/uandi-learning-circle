import { useState } from 'react'
import { X, Lock, Users, Link2, Check, Copy } from 'lucide-react'
import { buildShareUrl } from '../../../utils/dreamscapePermissions'

export default function ShareBoardModal({ isOpen, onClose, board, onChangeVisibility }) {
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!isOpen || !board) return null

  const shareUrl = board.share_token ? buildShareUrl(board.share_token) : ''

  const handleSelect = async (vis) => {
    setBusy(true)
    try {
      await onChangeVisibility(board.id, vis)
    } finally {
      setBusy(false)
    }
  }

  const handleCopy = async () => {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div
      className="fixed inset-0 z-[9995] flex items-end sm:items-center justify-center bg-[#213D62]/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="dreamscape-paper-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-5 bg-[#FFFDF7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="dreamscape-display text-xl font-bold text-[#213D62]">Share settings</h3>
            <p className="text-xs text-[#30343B]/65">You always control who can see “{board.title}”.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-[#213D62]/10 text-[#213D62]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {[
            {
              id: 'private',
              label: 'Private (Default)',
              desc: 'Only you can view or edit. Never visible to admins or the Community Wall.',
              icon: Lock,
            },
            {
              id: 'team',
              label: 'X Factors only',
              desc: 'Visible on the Community Wall for encouragement. Only you can edit.',
              icon: Users,
            },
            {
              id: 'link',
              label: 'Shared link',
              desc: 'Anyone with this revocable link can view a read-only copy.',
              icon: Link2,
            },
          ].map(({ id, label, desc, icon: Icon }) => {
            const active = board.visibility === id
            return (
              <button
                key={id}
                disabled={busy}
                onClick={() => handleSelect(id)}
                className={`w-full p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                  active
                    ? 'bg-[#213D62] text-[#FFFDF7] border-[#213D62]'
                    : 'bg-[#F8F5ED] text-[#30343B] border-[#213D62]/15 hover:border-[#213D62]/40'
                }`}
              >
                <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-xs font-bold">{label}</p>
                  <p className={`text-[11px] leading-snug mt-0.5 ${active ? 'text-[#FFFDF7]/75' : 'text-[#30343B]/65'}`}>
                    {desc}
                  </p>
                </div>
                {active && <Check className="w-4 h-4 text-[#6FBE4B] shrink-0" />}
              </button>
            )
          })}
        </div>

        {board.visibility === 'link' && shareUrl && (
          <div className="p-3 rounded-xl bg-[#DCD5EF]/45 border border-[#213D62]/15 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#213D62]">Share link</p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={shareUrl}
                className="flex-1 px-2.5 py-2 rounded-lg bg-white border border-[#213D62]/15 text-[11px] font-mono text-[#30343B]"
              />
              <button
                onClick={handleCopy}
                className="px-3 py-2 rounded-lg bg-[#213D62] text-white text-xs font-bold flex items-center gap-1"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <button
              onClick={() => handleSelect('private')}
              className="text-[11px] font-bold text-rose-700 hover:underline"
            >
              Revoke link & make private
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

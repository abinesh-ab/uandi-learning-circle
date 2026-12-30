import { Sparkles, Users, Target, MessageSquareHeart, LogOut, Shield, Lock } from 'lucide-react'

const SECTIONS = [
  { id: 'vision', label: 'My Vision', icon: Sparkles },
  { id: 'collective', label: 'Collective Vision', icon: Users },
  { id: 'action', label: 'Action Space', icon: Target },
  { id: 'community', label: 'Community Wall', icon: MessageSquareHeart },
]

export default function DreamscapeNavigation({ activeSection, onSelect, user, onSignOut, onOpenAuth }) {
  return (
    <div className="sticky top-0 z-30 bg-[#F8F5ED]/92 backdrop-blur-md border-b border-[#213D62]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        {/* Brand mark */}
        <button
          onClick={() => onSelect('welcome')}
          className="flex items-center gap-2 shrink-0 group focus:outline-none"
        >
          <span className="dreamscape-hand text-2xl sm:text-3xl font-bold text-[#213D62] group-hover:text-[#6FBE4B] transition-colors leading-none">
            Dreamscape
          </span>
        </button>

        {/* Secondary section nav */}
        <nav
          aria-label="Dreamscape sections"
          className="flex items-center gap-1 overflow-x-auto scrollbar-none py-1"
        >
          {SECTIONS.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id
            return (
              <button
                key={id}
                onClick={() => onSelect(id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-[#213D62] text-[#FFFDF7] shadow-sm'
                    : 'text-[#30343B]/75 hover:text-[#213D62] hover:bg-[#213D62]/6'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            )
          })}
          {user?.role === 'admin' && (
            <button
              onClick={() => onSelect('admin')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                activeSection === 'admin'
                  ? 'bg-[#6FBE4B] text-white shadow-sm'
                  : 'text-[#213D62] hover:bg-[#6FBE4B]/15'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Curate</span>
            </button>
          )}
        </nav>

        {/* User pill */}
        <div className="flex items-center gap-2 shrink-0">
          {user?.isGuest ? (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5E6A8]/80 hover:bg-[#F5E6A8] border border-[#213D62]/15 text-[#213D62] text-[11px] font-bold transition-colors"
              title="Local mode — sign in to sync privately to the cloud"
            >
              <Lock className="w-3 h-3" />
              <span className="hidden sm:inline">Local Draft</span>
            </button>
          ) : user ? (
            <div className="flex items-center gap-2">
              <span className="hidden md:inline text-xs font-semibold text-[#213D62]/80 max-w-[110px] truncate">
                {user.displayName}
              </span>
              <button
                onClick={onSignOut}
                title="Sign out of Dreamscape"
                className="p-2 rounded-full text-[#30343B]/60 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

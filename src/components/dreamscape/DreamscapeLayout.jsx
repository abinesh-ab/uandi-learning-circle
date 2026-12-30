import { useState, useEffect, useCallback, useMemo } from 'react'
import { Sparkles, Users, Target, Lock, ArrowRight, Compass, KeyRound, X, Eye, Trash2, Loader2 } from 'lucide-react'
import { useLC } from '../../context/LCContext'
import {
  listBoardSummaries,
  unlockPersonalBoard,
  deletePersonalBoard,
  getOrCreateCollectiveBoard,
} from '../../services/dreamscapeOpenService'
import {
  createImageElement,
  createTextElement,
  createChecklistElement,
} from '../../utils/canvasSerialization'
import OpenVisionBoardEditor from './editor/OpenVisionBoardEditor'
import GuidedInspirationHub from './inspiration/GuidedInspirationHub'
import ActionSpace from './action-space/ActionSpace'
import DreamscapeStartPage from './DreamscapeStartPage'

const NAV_TABS = [
  { id: 'my-vision', label: 'My Vision', icon: Sparkles },
  { id: 'collective', label: 'Collective Vision', icon: Users },
  { id: 'action', label: 'Action Space', icon: Target },
]

export default function DreamscapeLayout() {
  const { activeLc, allTeams } = useLC()
  // Use EXISTING team-member records as the single source of truth!
  const teamMembers = useMemo(
    () => allTeams[activeLc] || allTeams['the-x-factors'] || [],
    [allTeams, activeLc]
  )

  const [section, setSection] = useState('start') // 'start' | 'my-vision' | 'inspire' | 'collective' | 'action'
  const [summaries, setSummaries] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [cloudSynced, setCloudSynced] = useState(false)

  // Selected member creation entry ('choose' -> 2 options -> 'inspire' OR 'editor')
  const [activeMember, setActiveMember] = useState(null)
  const [flowStep, setFlowStep] = useState(null) // null | 'choose' | 'inspire' | 'editor' | 'collective-editor'
  const [editorBoard, setEditorBoard] = useState(null)
  const [editorElements, setEditorElements] = useState([])
  const [editorPassword, setEditorPassword] = useState('')
  const [editorReadOnly, setEditorReadOnly] = useState(false)

  // Password unlock modal
  const [unlockTarget, setUnlockTarget] = useState(null) // { summary, member }
  const [unlockInput, setUnlockInput] = useState('')
  const [unlockError, setUnlockError] = useState('')
  const [unlockBusy, setUnlockBusy] = useState(false)

  const loadSummaries = useCallback(async () => {
    setLoadingList(true)
    const { summaries: list, cloud } = await listBoardSummaries(activeLc)
    setSummaries(list)
    setCloudSynced(cloud)
    setLoadingList(false)
  }, [activeLc])

  useEffect(() => {
    loadSummaries()
  }, [loadSummaries])

  // Map board summary by unique existing team member ID
  const boardByMember = useMemo(() => {
    const map = {}
    summaries.forEach((s) => {
      if (s.member_key && !map[s.member_key]) map[s.member_key] = s
    })
    return map
  }, [summaries])

  // Click member card
  const handleSelectMember = async (member) => {
    const existing = boardByMember[member.id]
    setActiveMember(member)

    if (!existing) {
      // Enter Studio canvas directly (no Quick Build wizard)
      openDirectBuilder([])
      return
    }

    if (existing.is_protected) {
      setUnlockTarget({ summary: existing, member })
      setUnlockInput('')
      setUnlockError('')
      return
    }

    // Open board -> load directly into editor
    const res = await unlockPersonalBoard(existing.id, '', activeLc)
    if (res.ok) {
      setEditorBoard(res.board)
      setEditorElements(res.elements || [])
      setEditorPassword('')
      setEditorReadOnly(false)
      setFlowStep('editor')
    }
  }

  // Unlock password-protected board
  const handleUnlockSubmit = async (e) => {
    e.preventDefault()
    if (!unlockTarget) return
    setUnlockBusy(true)
    setUnlockError('')
    const res = await unlockPersonalBoard(unlockTarget.summary.id, unlockInput, activeLc)
    setUnlockBusy(false)
    if (!res.ok) {
      setUnlockError(res.error || 'Incorrect password. Please try again.')
      return
    }
    setActiveMember(unlockTarget.member)
    setEditorBoard(res.board)
    setEditorElements(res.elements || [])
    setEditorPassword(unlockInput)
    setEditorReadOnly(false)
    setUnlockTarget(null)
    setFlowStep('editor')
  }

  // Open direct blank builder (zero template picker, zero onboarding form!)
  const openDirectBuilder = (starterElements = []) => {
    setEditorBoard({
      id: null,
      title: 'My Vision',
      is_protected: false,
      visibility: 'open',
      background_config: { type: 'paper', color: '#F8F5ED', pattern: 'dots' },
    })
    setEditorElements(starterElements)
    setEditorPassword('')
    setEditorReadOnly(false)
    setFlowStep('editor')
  }

  // Add item from "Help Me Get Inspired" straight into current draft
  const handlePickInspiration = (payload) => {
    const el =
      payload.type === 'image'
        ? createImageElement({ source: payload.source, caption: payload.caption || '', frame: 'polaroid', zIndex: editorElements.length })
        : payload.type === 'checklist'
        ? createChecklistElement({ title: payload.title, items: payload.items, bgColor: payload.bgColor || '#FFFDF7', zIndex: editorElements.length })
        : payload.type === 'quote'
        ? createTextElement({ variant: 'quote', text: `“${payload.text}”`, zIndex: editorElements.length })
        : createTextElement({ variant: 'note', text: payload.text, bgColor: payload.bgColor || '#F5E6A8', zIndex: editorElements.length })
    setEditorElements((prev) => [...prev, el])
  }

  // Open shared LC Vision Board 💙
  const handleOpenCollective = async () => {
    const res = await getOrCreateCollectiveBoard(activeLc)
    setEditorBoard(res.board)
    setEditorElements(res.elements || [])
    setEditorPassword('')
    setEditorReadOnly(false)
    setFlowStep('collective-editor')
  }

  // Render active Canvas Editor (Personal OR Collective)
  if (flowStep === 'editor' || flowStep === 'collective-editor') {
    const isCollective = flowStep === 'collective-editor'
    return (
      <OpenVisionBoardEditor
        board={editorBoard}
        initialElements={editorElements}
        member={activeMember}
        lcSlug={activeLc}
        isCollective={isCollective}
        unlockedPassword={editorPassword}
        readOnly={editorReadOnly}
        onBack={() => {
          setFlowStep(null)
          loadSummaries()
        }}
        onSaved={() => loadSummaries()}
        onGoToActionSpace={() => {
          setFlowStep(null)
          setSection('action')
          loadSummaries()
        }}
      />
    )
  }

  return (
    <div className="dreamscape-root min-h-full pb-16">
      {/* Simple 3-tab Secondary Navigation (NO login UI!) */}
      <div className="sticky top-0 z-30 bg-[#F8F5ED]/92 backdrop-blur-md border-b border-[#213D62]/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <span className="dreamscape-hand text-2xl sm:text-3xl font-bold text-[#213D62] leading-none">
            Dreamscape
          </span>
          <nav className="flex items-center gap-1 overflow-x-auto scrollbar-none">
            {NAV_TABS.map(({ id, label, icon: Icon }) => {
              const active = section === id
              return (
                <button
                  key={id}
                  onClick={() => {
                    setSection(id)
                    setFlowStep(null)
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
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
          </nav>
          <span
            className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
              cloudSynced
                ? 'bg-[#E3F0DC] text-[#213D62] border-[#6FBE4B]/30'
                : 'bg-[#F5E6A8]/60 text-[#213D62] border-[#213D62]/15'
            }`}
          >
            {cloudSynced ? 'Cloud Synced' : 'Local Ready'}
          </span>
        </div>
      </div>

      {/* ── LANDING PAGE: Option A (Create) or Option B (Inspire Me) ── */}
      {section === 'start' && !flowStep && (
        <DreamscapeStartPage
          onCreateVision={() => setSection('my-vision')}
          onInspireMe={() => setSection('inspire')}
        />
      )}

      {/* ── OPTIONAL INSPIRATION & DISCOVERY HUB ── */}
      {section === 'inspire' && !flowStep && (
        <GuidedInspirationHub
          onAddItem={(item) => handlePickInspiration(item)}
          onOpenCanvas={() => {
            setActiveMember({ id: `guest-${Date.now()}`, name: 'My Vision' })
            openDirectBuilder(editorElements)
          }}
        />
      )}

      {/* ── FLOW: 2-option creation entry (NO templates/forms!) ── */}
      {section === 'my-vision' && flowStep === 'choose' && activeMember && (
        <div className="max-w-3xl mx-auto px-4 py-12 space-y-8 text-center animate-fade-in">
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#6FBE4B]">
              START BUILDING · {activeMember.name}
            </p>
            <h1 className="dreamscape-display text-3xl sm:text-5xl font-bold text-[#213D62]">
              How would you like to begin?
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-left">
            <button
              onClick={() => openDirectBuilder([])}
              className="dreamscape-paper-card rounded-3xl p-7 space-y-4 bg-[#FFFDF7] hover:border-[#213D62] transition-all hover:-translate-y-1 group"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#213D62] text-[#FFFDF7] flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">
                  Build My Vision Board
                </h2>
                <p className="text-xs text-[#30343B]/75 mt-1.5 leading-relaxed">
                  Already have an idea? Jump straight into your canvas and start creating.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6FBE4B] group-hover:translate-x-1 transition-transform">
                Build my vision <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              onClick={() => {
                setEditorElements([])
                setFlowStep('inspire')
              }}
              className="dreamscape-paper-card rounded-3xl p-7 space-y-4 bg-[#F5E6A8]/40 hover:border-[#213D62] transition-all hover:-translate-y-1 group"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#6FBE4B] text-white flex items-center justify-center">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <h2 className="dreamscape-display text-2xl font-bold text-[#213D62]">
                  Help Me Get Inspired ✨
                </h2>
                <p className="text-xs text-[#30343B]/75 mt-1.5 leading-relaxed">
                  Not sure where to begin? Explore ideas, discover possibilities and find inspiration for your vision.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#213D62] group-hover:translate-x-1 transition-transform">
                Explore inspiration <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>

          <button
            onClick={() => setFlowStep(null)}
            className="text-xs font-bold text-[#30343B]/60 hover:text-[#213D62]"
          >
            ← Back to team cards
          </button>
        </div>
      )}

      {/* ── FLOW: Guided Inspiration Hub before entering canvas ── */}
      {section === 'my-vision' && flowStep === 'inspire' && (
        <div>
          <GuidedInspirationHub
            onAddItem={(item) => handlePickInspiration(item)}
            onOpenCanvas={() => openDirectBuilder(editorElements)}
          />
          {editorElements.length > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
              <button
                onClick={() => openDirectBuilder(editorElements)}
                className="px-6 py-3 rounded-full bg-[#213D62] hover:bg-[#1a3150] text-white text-xs font-bold shadow-2xl flex items-center gap-2"
              >
                Open canvas with {editorElements.length} picked item{editorElements.length > 1 ? 's' : ''}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── SECTION 1: MY VISION — Existing Team Member Cards ── */}
      {section === 'my-vision' && !flowStep && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#6FBE4B]">
              The X Factors · Dreamscape
            </p>
            <h1 className="dreamscape-display text-4xl sm:text-5xl font-bold text-[#213D62]">
              MY VISION ✨
            </h1>
            <p className="text-sm sm:text-base text-[#30343B]/80">
              Every dream starts somewhere. Let’s give yours a space.
            </p>
          </div>

          {loadingList ? (
            <div className="flex justify-center py-14">
              <Loader2 className="w-7 h-7 animate-spin text-[#213D62]" />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Visitor / Non-LC Member Option */}
              <div className="dreamscape-paper-card rounded-3xl p-5 sm:p-6 bg-[#F5E6A8]/35 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="dreamscape-display text-xl font-bold text-[#213D62]">
                    Create Your Own Vision Board ✨
                  </h3>
                  <p className="text-xs text-[#30343B]/75 mt-0.5">
                    Visiting or outside the LC member list? Start your own independent board and download it as a high-res PNG or PDF. (Saves in this browser.)
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveMember({ id: `visitor-${Date.now()}`, name: 'My Vision' })
                    openDirectBuilder([])
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#213D62] hover:bg-[#1a3150] text-white text-xs font-bold shrink-0"
                >
                  Start My Own Board →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {teamMembers.map((member, idx) => {
                const board = boardByMember[member.id]
                const hasBoard = Boolean(board)
                const isProtected = Boolean(board?.is_protected)
                const tilt = idx % 3 === 0 ? '-rotate-[0.8deg]' : idx % 3 === 1 ? 'rotate-[0.8deg]' : 'rotate-0'

                return (
                  <div
                    key={member.id}
                    onClick={() => handleSelectMember(member)}
                    className={`dreamscape-paper-card rounded-3xl p-5 flex flex-col items-center text-center gap-3.5 cursor-pointer bg-[#FFFDF7] ${tilt} hover:rotate-0 hover:-translate-y-1 hover:border-[#213D62] transition-all group relative`}
                  >
                    {hasBoard && (
                      <span
                        className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[9px] font-bold flex items-center gap-1 ${
                          isProtected
                            ? 'bg-[#DCD5EF] text-[#213D62]'
                            : 'bg-[#E3F0DC] text-[#213D62]'
                        }`}
                      >
                        {isProtected ? <Lock className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
                        {isProtected ? 'Protected' : 'Open'}
                      </span>
                    )}

                    {/* Avatar */}
                    <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-tr from-[#213D62] via-[#F5E6A8] to-[#6FBE4B] shadow-md">
                      <div className="w-full h-full rounded-full overflow-hidden bg-[#213D62] flex items-center justify-center">
                        {member.photo ? (
                          <img
                            src={member.photo}
                            alt={member.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                              if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = 'flex'
                            }}
                          />
                        ) : null}
                        <span
                          className={`${member.photo ? 'hidden' : 'flex'} w-full h-full items-center justify-center text-white font-bold text-lg`}
                        >
                          {member.avatarText || member.name.slice(0, 2).toUpperCase()}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      <h3 className="dreamscape-display text-xl font-bold text-[#213D62]">{member.name}</h3>
                      <p className="text-[11px] text-[#30343B]/60">
                        {hasBoard
                          ? isProtected
                            ? 'Password-protected vision'
                            : board.title || 'Vision board ready'
                          : 'No vision board yet'}
                      </p>
                    </div>

                    <div className="w-full pt-1">
                      <span
                        className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          hasBoard
                            ? 'bg-[#E3F0DC] text-[#213D62] group-hover:bg-[#6FBE4B] group-hover:text-white'
                            : 'bg-[#213D62] text-[#FFFDF7] group-hover:bg-[#1a3150]'
                        }`}
                      >
                        {hasBoard ? (
                          isProtected ? (
                            <>
                              <Lock className="w-3.5 h-3.5" /> Unlock Vision
                            </>
                          ) : (
                            <>View My Vision →</>
                          )
                        ) : (
                          <>Build Your Vision →</>
                        )}
                      </span>
                    </div>
                  </div>
                )
              })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── SECTION 2: COLLECTIVE VISION — Shared LC Vision Board 💙 ── */}
      {section === 'collective' && !flowStep && (
        <div className="max-w-4xl mx-auto px-4 py-12 space-y-6 text-center">
          <div className="dreamscape-paper-card rounded-3xl p-8 sm:p-12 bg-[#FFFDF7] relative space-y-6">
            <div className="dreamscape-washi dreamscape-washi-lavender w-28 h-6 absolute -top-3 left-1/2 -translate-x-1/2 -rotate-1" />
            <div className="w-16 h-16 rounded-2xl bg-[#DCE8F5] text-3xl flex items-center justify-center mx-auto">
              💙
            </div>
            <div className="space-y-2">
              <h1 className="dreamscape-display text-4xl sm:text-5xl font-bold text-[#213D62]">
                LC VISION BOARD 💙
              </h1>
              <p className="dreamscape-hand text-2xl text-[#6FBE4B] font-bold">
                One team. Many dreams. One shared vision.
              </p>
              <p className="text-sm text-[#30343B]/80 max-w-xl mx-auto leading-relaxed">
                This is the ONE common vision board our entire Learning Circle builds together. Add photos, aspirations, quotes, goals, and shared experiences — no login needed.
              </p>
            </div>
            <button
              onClick={handleOpenCollective}
              className="px-7 py-3.5 rounded-2xl bg-[#213D62] hover:bg-[#1a3150] text-[#FFFDF7] text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-[#213D62]/20 hover:-translate-y-0.5 transition-all"
            >
              Open LC Vision Board <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── SECTION 3: ACTION SPACE ── */}
      {section === 'action' && !flowStep && (
        <ActionSpace lcSlug={activeLc} teamMembers={teamMembers} />
      )}

      {/* Password Unlock Modal for Protected Personal Boards */}
      {unlockTarget && (
        <div
          className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center bg-[#213D62]/60 backdrop-blur-sm"
          onClick={() => setUnlockTarget(null)}
        >
          <div
            className="dreamscape-paper-card w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl p-6 space-y-4 bg-[#FFFDF7] text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end">
              <button onClick={() => setUnlockTarget(null)} className="p-1.5 rounded-full hover:bg-[#213D62]/10 text-[#213D62]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="w-14 h-14 rounded-full bg-[#DCD5EF] text-[#213D62] flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <h3 className="dreamscape-display text-xl font-bold text-[#213D62]">
                {unlockTarget.member.name}’s Vision
              </h3>
              <p className="text-xs text-[#30343B]/70 mt-1">
                This board is password-protected. Enter the password to unlock and edit.
              </p>
            </div>
            <form onSubmit={handleUnlockSubmit} className="space-y-3">
              <input
                type="password"
                autoFocus
                required
                value={unlockInput}
                onChange={(e) => { setUnlockInput(e.target.value); setUnlockError('') }}
                placeholder="Enter board password"
                className="w-full px-4 py-3 rounded-xl bg-[#F8F5ED] border border-[#213D62]/20 text-sm font-bold text-center focus:outline-none focus:border-[#213D62]"
              />
              {unlockError && (
                <p className="text-xs font-bold text-rose-700">{unlockError}</p>
              )}
              <button
                type="submit"
                disabled={unlockBusy}
                className="w-full py-3 rounded-xl bg-[#213D62] hover:bg-[#1a3150] disabled:opacity-60 text-white text-xs font-bold"
              >
                {unlockBusy ? 'Verifying...' : 'Unlock Vision Board'}
              </button>
            </form>
            <button
              onClick={async () => {
                if (!unlockInput) {
                  setUnlockError('Enter the password first to delete.')
                  return
                }
                if (!window.confirm('Permanently delete this protected board?')) return
                const res = await deletePersonalBoard(unlockTarget.summary.id, unlockInput, activeLc)
                if (!res.ok) setUnlockError(res.error || 'Incorrect password')
                else {
                  setUnlockTarget(null)
                  loadSummaries()
                }
              }}
              className="text-[11px] font-bold text-rose-600/80 hover:text-rose-700 inline-flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> Delete board
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

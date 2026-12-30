import { useState, useEffect, useRef, useCallback } from 'react'
import {
  ArrowLeft,
  Undo2,
  Redo2,
  ImagePlus,
  Type,
  Smile,
  Palette,
  Compass,
  Grid,
  CheckSquare,
  Download,
  Eye,
  Check,
  AlertCircle,
  Loader2,
  Lock,
  Globe,
  RefreshCw,
  Save,
  X,
} from 'lucide-react'
import CanvasStage from './CanvasStage'
import PropertiesPanel from './PropertiesPanel'
import SavePrivacyModal from './SavePrivacyModal'
import InspirationStation from '../inspiration/InspirationStation'
import GuidedInspirationHub from '../inspiration/GuidedInspirationHub'
import { useBoardElements } from '../../../hooks/useBoardElements'
import {
  createImageElement,
  createTextElement,
  createStickerElement,
  createChecklistElement,
} from '../../../utils/canvasSerialization'
import { exportStageAsPNG, exportStageAsPDF, captureStageThumbnail } from '../../../utils/canvasExport'
import {
  uploadDreamscapeImage,
  savePersonalBoard,
  syncCollectiveElements,
  subscribeToCollectiveBoard,
  getOrCreateCollectiveBoard,
} from '../../../services/dreamscapeOpenService'
import { saveActionGoal } from '../../../services/goalService'
import {
  DREAMSCAPE_BACKGROUNDS,
  TEXT_PROMPTS,
  CURATED_AFFIRMATIONS,
} from '../../../data/dreamscape/backgrounds'
import { DREAMSCAPE_STICKERS, STICKER_CATEGORIES } from '../../../data/dreamscape/stickers'
import { DREAM_BREAKDOWNS } from '../../../data/dreamscape/categories'
import { BOARD_FORMATS } from '../../../data/dreamscape/formats'
import { friendlyErrorMessage } from '../../../utils/dreamscapePermissions'

export default function OpenVisionBoardEditor({
  board,
  initialElements = [],
  member,               // { id, name } for personal boards
  lcSlug = 'the-x-factors',
  isCollective = false,
  unlockedPassword = '',
  readOnly = false,
  onBack,
  onSaved,
  onGoToActionSpace,
}) {
  const stageRef = useRef(null)
  const fileInputRef = useRef(null)
  const deletedIdsRef = useRef(new Set())
  const isDirtyRef = useRef(false)
  const autosaveTimerRef = useRef(null)
  const lastVersionRef = useRef(0)

  const [title, setTitle] = useState(
    isCollective ? board?.title || 'LC Vision Board 💙' : board?.title || 'My Vision'
  )
  const [backgroundConfig, setBackgroundConfig] = useState(
    board?.background_config || { type: 'paper', color: '#F8F5ED', pattern: 'dots' }
  )
  const [isProtected, setIsProtected] = useState(Boolean(board?.is_protected))
  const [formatId, setFormatId] = useState(board?.format || 'desktop')
  const [currentPassword, setCurrentPassword] = useState(unlockedPassword || '')
  const [boardId, setBoardId] = useState(board?.id || null)

  const [activeTool, setActiveTool] = useState(null) // 'text' | 'categories' | 'inspire' | 'stickers' | 'bg' | 'goals'
  const [stickerCat, setStickerCat] = useState('All')
  const [stickerSearch, setStickerSearch] = useState('')
  const [previewMode, setPreviewMode] = useState(readOnly)
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saveStatus, setSaveStatus] = useState('saved') // 'saved' | 'saving' | 'unsaved' | 'local' | 'error'
  const [remoteUpdated, setRemoteUpdated] = useState(false)
  const [toast, setToast] = useState('')

  const elState = useBoardElements(initialElements)

  const notify = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }, [])

  // Subscribe to Realtime updates on the shared LC Vision Board
  useEffect(() => {
    if (!isCollective || !boardId) return
    return subscribeToCollectiveBoard(boardId, () => {
      if (isDirtyRef.current) setRemoteUpdated(true)
      else {
        getOrCreateCollectiveBoard(lcSlug).then((res) => {
          if (res?.elements) elState.hydrate(res.elements)
        })
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCollective, boardId, lcSlug])

  // Track deleted IDs on collective board so merge-sync deletes only explicitly removed items
  const handleDeleteElement = useCallback(
    (id) => {
      if (isCollective && id) deletedIdsRef.current.add(id)
      elState.deleteElement(id)
    },
    [isCollective, elState]
  )

  // Save handler (works for Personal & Collective)
  const performSave = useCallback(
    async ({ protect = isProtected, newPassword = '' } = {}) => {
      if (readOnly) return { ok: true }
      setSaveStatus('saving')
      try {
        const thumb = protect ? '' : captureStageThumbnail(stageRef)
        if (isCollective) {
          const deleted = Array.from(deletedIdsRef.current)
          deletedIdsRef.current.clear()
          const res = await syncCollectiveElements({
            boardId,
            lcSlug,
            elements: elState.elements,
            deletedIds: deleted,
            backgroundConfig,
          })
          isDirtyRef.current = false
          setRemoteUpdated(false)
          setSaveStatus(res.synced ? 'saved' : 'local')
          return { ok: true, cloud: res.synced }
        } else {
          const res = await savePersonalBoard({
            boardId,
            memberKey: member?.id,
            memberName: member?.name,
            lcSlug,
            title: title.trim() || 'My Vision',
            format: formatId,
            backgroundConfig,
            thumbnailUrl: thumb,
            elements: elState.elements,
            protect,
            newPassword,
            currentPassword,
          })
          if (!res.ok) {
            setSaveStatus('error')
            return res
          }
          setBoardId(res.boardId)
          setIsProtected(res.isProtected)
          if (newPassword) setCurrentPassword(newPassword)
          if (!protect) setCurrentPassword('')
          isDirtyRef.current = false
          setSaveStatus(res.cloud ? 'saved' : 'local')
          onSaved?.(res)
          return res
        }
      } catch (err) {
        setSaveStatus('error')
        return { ok: false, error: friendlyErrorMessage(err, 'Could not save changes.') }
      }
    },
    [
      readOnly,
      isCollective,
      isProtected,
      boardId,
      lcSlug,
      member,
      title,
      backgroundConfig,
      elState.elements,
      currentPassword,
      onSaved,
    ]
  )

  // Debounced autosave
  useEffect(() => {
    if (readOnly || elState.version === lastVersionRef.current) return
    lastVersionRef.current = elState.version
    isDirtyRef.current = true
    setSaveStatus('unsaved')

    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
    autosaveTimerRef.current = setTimeout(() => {
      performSave()
    }, 1200)

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
    }
  }, [elState.version, readOnly, performSave])

  // Refresh latest shared board
  const handleRefreshCollective = async () => {
    if (!isCollective) return
    const res = await getOrCreateCollectiveBoard(lcSlug)
    if (res?.elements) {
      elState.hydrate(res.elements)
      if (res.board?.background_config) setBackgroundConfig(res.board.background_config)
      isDirtyRef.current = false
      setRemoteUpdated(false)
      notify('Synced latest LC Vision Board ✨')
    }
  }

  // Keyboard shortcuts
  useEffect(() => {
    if (readOnly || previewMode) return
    const handler = (e) => {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) elState.redo()
        else elState.undo()
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd' && elState.selectedId) {
        e.preventDefault()
        elState.duplicateElement(elState.selectedId)
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && elState.selectedId) {
        e.preventDefault()
        handleDeleteElement(elState.selectedId)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [readOnly, previewMode, elState, handleDeleteElement])

  // Add item helper from Guided Inspiration / Categories
  const addGuidedItem = useCallback(
    (payload) => {
      const nextZ = elState.elements.length
      if (payload.type === 'image') {
        elState.addElement(
          createImageElement({
            source: payload.source || payload.image_url,
            caption: payload.caption || payload.title || '',
            frame: 'polaroid',
            boardId: boardId || 'draft',
            zIndex: nextZ,
          })
        )
      } else if (payload.type === 'checklist') {
        elState.addElement(
          createChecklistElement({
            title: payload.title,
            items: payload.items,
            bgColor: payload.bgColor || '#FFFDF7',
            boardId: boardId || 'draft',
            zIndex: nextZ,
          })
        )
      } else if (payload.type === 'quote') {
        elState.addElement(
          createTextElement({
            variant: 'quote',
            text: `“${payload.text}”`,
            boardId: boardId || 'draft',
            zIndex: nextZ,
          })
        )
      } else {
        elState.addElement(
          createTextElement({
            variant: 'note',
            text: payload.text,
            bgColor: payload.bgColor || '#F5E6A8',
            boardId: boardId || 'draft',
            zIndex: nextZ,
          })
        )
      }
      notify('Added to your canvas ✨')
    },
    [elState, boardId, notify]
  )

  // File upload handler (privacy-aware)
  const handleFileUpload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadDreamscapeImage(file, {
        isProtected: !isCollective && isProtected,
        boardId: boardId || 'draft',
      })
      elState.addElement(
        createImageElement({
          source: url,
          frame: 'polaroid',
          boardId: boardId || 'draft',
          zIndex: elState.elements.length,
        })
      )
      notify('Photo added ✨')
    } catch (err) {
      notify(friendlyErrorMessage(err, 'Could not upload photo.'))
    } finally {
      setUploading(false)
    }
  }

  // Send a canvas checklist straight into Action Space!
  const handleTrackGoal = async (element) => {
    const items = Array.isArray(element.content?.items) ? element.content.items : []
    await saveActionGoal(
      {
        member_key: isCollective ? 'lc-shared' : member?.id || 'shared',
        board_id: boardId,
        title: element.content?.title || 'Vision Goal',
        category: isCollective ? 'Community' : 'Personal Growth',
        progress: items.filter((i) => i.done).length,
        progress_target: Math.max(1, items.length),
        status: 'in_progress',
        steps: items.map((i) => ({ id: i.id, title: i.text, done: Boolean(i.done) })),
      },
      lcSlug
    )
    notify('Added to Action Space 🎯')
    if (onGoToActionSpace) {
      setTimeout(() => onGoToActionSpace(), 700)
    }
  }

  const handleExportPNG = async () => {
    setExportOpen(false)
    try {
      await exportStageAsPNG(stageRef, title, formatId)
      notify('Downloaded PNG ✨')
    } catch {
      notify('Export failed — an external photo may block downloads.')
    }
  }

  const handleExportPDF = async () => {
    setExportOpen(false)
    try {
      await exportStageAsPDF(stageRef, title, formatId)
      notify('Downloaded PDF ✨')
    } catch {
      notify('PDF export failed.')
    }
  }

  const filteredStickers = DREAMSCAPE_STICKERS.filter((s) => {
    const matchCat = stickerCat === 'All' || s.category === stickerCat
    const q = stickerSearch.trim().toLowerCase()
    return matchCat && (!q || s.label.toLowerCase().includes(q) || s.keywords.includes(q))
  })

  const TOOLS = [
    { id: 'upload', label: 'Images', icon: ImagePlus, action: () => fileInputRef.current?.click() },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'categories', label: 'Categories', icon: Grid },
    { id: 'inspire', label: 'Inspire', icon: Compass },
    { id: 'stickers', label: 'Stickers', icon: Smile },
    { id: 'bg', label: 'Paper', icon: Palette },
    { id: 'goals', label: 'Goals', icon: CheckSquare },
  ]

  return (
    <div className="fixed top-14 left-0 right-0 bottom-0 z-40 flex flex-col bg-[#F8F5ED] dreamscape-root">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          handleFileUpload(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[9999] px-4 py-2 rounded-full bg-[#213D62] text-[#FFFDF7] text-xs font-bold shadow-xl animate-fade-in">
          {toast}
        </div>
      )}

      {/* Top Toolbar */}
      <div className="h-14 shrink-0 px-3 sm:px-4 bg-[#FFFDF7] border-b border-[#213D62]/12 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={async () => {
              if (!readOnly && isDirtyRef.current) await performSave()
              onBack()
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-[#213D62]/8 text-[#213D62] text-xs font-bold shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>

          {readOnly || isCollective ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="dreamscape-display font-bold text-[#213D62] text-sm sm:text-base truncate">
                {title}
              </span>
              {isCollective && (
                <span className="hidden sm:inline px-2 py-0.5 rounded-full bg-[#DCE8F5] text-[#213D62] text-[10px] font-bold">
                  Shared Team Board
                </span>
              )}
            </div>
          ) : (
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => performSave()}
              aria-label="Board title"
              className="dreamscape-display font-bold text-[#213D62] text-sm sm:text-base bg-transparent border border-transparent hover:border-[#213D62]/15 focus:border-[#213D62] focus:bg-[#F8F5ED] px-2 py-1 rounded-lg focus:outline-none min-w-0 w-32 sm:w-52 truncate"
            />
          )}
        </div>

        {/* Center Undo/Redo + Save status */}
        <div className="flex items-center gap-1 shrink-0">
          {!readOnly && (
            <>
              <button onClick={elState.undo} disabled={!elState.canUndo} title="Undo" className="p-2 rounded-lg hover:bg-[#213D62]/10 disabled:opacity-30 text-[#213D62]">
                <Undo2 className="w-4 h-4" />
              </button>
              <button onClick={elState.redo} disabled={!elState.canRedo} title="Redo" className="p-2 rounded-lg hover:bg-[#213D62]/10 disabled:opacity-30 text-[#213D62]">
                <Redo2 className="w-4 h-4" />
              </button>
            </>
          )}

          {isCollective && (
            <button
              onClick={handleRefreshCollective}
              title="Sync latest changes from team"
              className={`p-2 rounded-lg flex items-center gap-1 text-xs font-bold ${
                remoteUpdated ? 'bg-[#6FBE4B] text-white animate-pulse' : 'hover:bg-[#213D62]/10 text-[#213D62]'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {remoteUpdated && <span className="hidden sm:inline text-[10px]">New updates</span>}
            </button>
          )}

          {!readOnly && (
            <div className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F8F5ED] border border-[#213D62]/10 text-[#30343B]/80">
              {saveStatus === 'saving' && (<><Loader2 className="w-3 h-3 animate-spin" /> Saving...</>)}
              {saveStatus === 'saved' && (<><Check className="w-3 h-3 text-[#6FBE4B]" /> Saved</>)}
              {saveStatus === 'local' && (<><Check className="w-3 h-3 text-amber-600" /> Saved locally</>)}
              {saveStatus === 'unsaved' && (<span>Unsaved...</span>)}
              {saveStatus === 'error' && (
                <button onClick={() => performSave()} className="flex items-center gap-1 text-rose-700 font-bold">
                  <AlertCircle className="w-3 h-3" /> Retry
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!readOnly && (
            <div className="relative">
              <select
                value={formatId}
                onChange={(e) => setFormatId(e.target.value)}
                aria-label="Canvas Size"
                title="Canvas Size & Aspect Ratio"
                className="px-2.5 py-1.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-[11px] font-bold text-[#213D62] focus:outline-none cursor-pointer"
              >
                {BOARD_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.emoji} Canvas Size: {f.name} ({f.exportWidth}×{f.exportHeight})
                  </option>
                ))}
              </select>
            </div>
          )}
          {!readOnly && (
            <button
              onClick={() => { elState.setSelectedId(null); setPreviewMode((p) => !p) }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 ${
                previewMode ? 'bg-[#213D62] text-white' : 'hover:bg-[#213D62]/10 text-[#213D62]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{previewMode ? 'Edit' : 'Preview'}</span>
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => setExportOpen((o) => !o)}
              className="px-2.5 py-1.5 rounded-xl bg-[#F5E6A8] hover:bg-[#ecd88b] text-[#213D62] text-xs font-bold flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>
            {exportOpen && (
              <div className="absolute right-0 mt-1.5 w-36 dreamscape-paper-card rounded-xl p-1.5 z-50 bg-[#FFFDF7]">
                <button onClick={handleExportPNG} className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F8F5ED] text-xs font-bold text-[#213D62]">
                  Download PNG
                </button>
                <button onClick={handleExportPDF} className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F8F5ED] text-xs font-bold text-[#213D62]">
                  Download PDF
                </button>
              </div>
            )}
          </div>

          {!isCollective && !readOnly && (
            <button
              onClick={() => setPrivacyOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-[#213D62] hover:bg-[#1a3150] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              {isProtected ? <Lock className="w-3.5 h-3.5 text-[#F5E6A8]" /> : <Globe className="w-3.5 h-3.5 text-[#6FBE4B]" />}
              <span className="hidden sm:inline">Save &amp; Privacy</span>
            </button>
          )}

          {isCollective && (
            <button
              onClick={async () => {
                await performSave()
                notify('Shared LC Vision Board saved 💙')
              }}
              className="px-3 py-1.5 rounded-xl bg-[#6FBE4B] hover:bg-[#5ea73e] text-white text-xs font-bold flex items-center gap-1 shadow-sm"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Save</span>
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Desktop Left Rail */}
        {!previewMode && !readOnly && (
          <aside className="hidden md:flex w-[76px] shrink-0 bg-[#FFFDF7] border-r border-[#213D62]/10 flex-col items-center py-3 gap-1.5 z-20 overflow-y-auto">
            {TOOLS.map(({ id, label, icon: Icon, action }) => {
              const active = activeTool === id
              return (
                <button
                  key={id}
                  onClick={() => (action ? action() : setActiveTool(active ? null : id))}
                  className={`w-16 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-bold transition-all ${
                    active
                      ? 'bg-[#213D62] text-[#FFFDF7]'
                      : 'text-[#30343B]/75 hover:bg-[#213D62]/8 hover:text-[#213D62]'
                  }`}
                >
                  {id === 'upload' && uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                  <span>{label}</span>
                </button>
              )
            })}
          </aside>
        )}

        {/* Tool Drawer */}
        {!previewMode && !readOnly && activeTool && (
          <div className="fixed md:static bottom-16 md:bottom-auto left-0 right-0 md:w-80 shrink-0 max-h-[58vh] md:max-h-none bg-[#FFFDF7] border-t md:border-t-0 md:border-r border-[#213D62]/12 overflow-y-auto p-4 space-y-4 z-30 shadow-2xl md:shadow-none rounded-t-3xl md:rounded-none">
            <div className="flex items-center justify-between">
              <h3 className="dreamscape-display text-base font-bold text-[#213D62] capitalize">
                {activeTool === 'bg' ? 'Background & Style' : activeTool === 'goals' ? 'Goals & Checklists' : activeTool}
              </h3>
              <button onClick={() => setActiveTool(null)} className="p-1.5 rounded-full hover:bg-[#213D62]/10 text-[#213D62]">
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeTool === 'text' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { variant: 'heading', label: 'Heading' },
                    { variant: 'subheading', label: 'Subheading' },
                    { variant: 'quote', label: 'Quote' },
                    { variant: 'affirmation', label: 'Affirmation' },
                    { variant: 'note', label: 'Sticky Note' },
                    { variant: 'goal', label: 'Goal Line' },
                  ].map((item) => (
                    <button
                      key={item.variant}
                      onClick={() =>
                        elState.addElement(
                          createTextElement({
                            variant: item.variant,
                            text: item.label === 'Sticky Note' ? 'A little note...' : item.label,
                            boardId: boardId || 'draft',
                            zIndex: elState.elements.length,
                          })
                        )
                      }
                      className="p-2.5 rounded-xl bg-[#F8F5ED] hover:bg-[#F5E6A8]/70 border border-[#213D62]/12 text-xs font-bold text-[#213D62]"
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#213D62]/60">Prompts</p>
                  {TEXT_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => addGuidedItem({ type: 'note', text: p, bgColor: '#F5E6A8' })}
                      className="w-full text-left px-3 py-2 rounded-xl bg-[#F5E6A8]/45 hover:bg-[#F5E6A8]/80 dreamscape-note text-sm text-[#213D62]"
                    >
                      “{p}”
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#213D62]/60">Affirmations</p>
                  {CURATED_AFFIRMATIONS.map((a) => (
                    <button
                      key={a}
                      onClick={() => addGuidedItem({ type: 'quote', text: a })}
                      className="w-full text-left px-3 py-2 rounded-xl bg-[#DCD5EF]/45 hover:bg-[#DCD5EF]/80 text-xs text-[#213D62]"
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTool === 'categories' && (
              <GuidedInspirationHub compact onAddItem={addGuidedItem} />
            )}

            {activeTool === 'inspire' && (
              <InspirationStation
                compact
                onAddToBoard={(item) => addGuidedItem({ type: 'image', source: item.image_url, caption: item.title })}
              />
            )}

            {activeTool === 'stickers' && (
              <div className="space-y-3">
                <input
                  type="text"
                  value={stickerSearch}
                  onChange={(e) => setStickerSearch(e.target.value)}
                  placeholder="Search stickers & tape..."
                  className="w-full px-3 py-2 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs focus:outline-none focus:border-[#213D62]"
                />
                <div className="flex gap-1 overflow-x-auto scrollbar-none pb-1">
                  {STICKER_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setStickerCat(cat)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap ${
                        stickerCat === cat ? 'bg-[#213D62] text-white' : 'bg-[#F8F5ED] text-[#213D62]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {filteredStickers.map((stk) => (
                    <button
                      key={stk.id}
                      onClick={() =>
                        elState.addElement(
                          createStickerElement({ sticker: stk, boardId: boardId || 'draft', zIndex: elState.elements.length })
                        )
                      }
                      title={stk.label}
                      className="h-14 rounded-xl bg-[#F8F5ED] hover:bg-[#F5E6A8]/60 border border-[#213D62]/10 flex items-center justify-center transition-transform hover:scale-105"
                    >
                      {stk.kind === 'tape' ? (
                        <span className="w-10 h-3.5 rounded-[2px] border border-dashed border-[#213D62]/25" style={{ backgroundColor: stk.color }} />
                      ) : (
                        <span className="text-2xl" style={{ color: stk.color }}>{stk.glyph}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTool === 'bg' && (
              <div className="grid grid-cols-2 gap-2.5">
                {DREAMSCAPE_BACKGROUNDS.map((bg) => {
                  const active = backgroundConfig.color === bg.color && backgroundConfig.pattern === bg.pattern
                  return (
                    <button
                      key={bg.id}
                      onClick={() => {
                        const next = { type: bg.type, color: bg.color, pattern: bg.pattern }
                        setBackgroundConfig(next)
                        elState.updateElement('__noop__', {}, false) // mark dirty via background save below
                        setTimeout(() => performSave(), 50)
                      }}
                      className={`rounded-xl border-2 overflow-hidden text-left ${active ? 'border-[#213D62]' : 'border-transparent'}`}
                    >
                      <div className="h-14" style={{ backgroundColor: bg.swatch }} />
                      <p className="text-[11px] font-bold text-[#213D62] px-2 py-1.5 bg-[#F8F5ED] truncate">{bg.name}</p>
                    </button>
                  )
                })}
              </div>
            )}

            {activeTool === 'goals' && (
              <div className="space-y-4">
                <button
                  onClick={() =>
                    addGuidedItem({
                      type: 'checklist',
                      title: 'My 2027 Goals',
                      items: ['Complete a certification', 'Read six books', 'Visit three new places', 'Start a personal project'],
                      bgColor: '#FFFDF7',
                    })
                  }
                  className="w-full py-3 rounded-xl bg-[#213D62] hover:bg-[#1a3150] text-white text-xs font-bold"
                >
                  + Add Goal Checklist Card
                </button>
                <div className="space-y-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#213D62]/60">
                    Break a big dream into steps
                  </p>
                  {DREAM_BREAKDOWNS.map((bd) => (
                    <button
                      key={bd.id}
                      onClick={() =>
                        addGuidedItem({
                          type: 'checklist',
                          title: bd.bigDream,
                          items: bd.checklist,
                          bgColor: '#E3F0DC',
                        })
                      }
                      className="w-full text-left p-3 rounded-xl bg-[#E3F0DC]/55 hover:bg-[#E3F0DC] border border-[#213D62]/12 space-y-1"
                    >
                      <p className="text-xs font-bold text-[#213D62]">+ {bd.bigDream}</p>
                      <p className="text-[10px] text-[#30343B]/70">{bd.checklist.length} ready action steps</p>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#30343B]/65 leading-relaxed">
                  Tip: Click any checklist on the canvas to tick items, rename, reorder, or send it to <strong>Action Space</strong>.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Main Canvas */}
        <div className="flex-1 min-w-0 relative bg-[#EFEAE0]">
          <CanvasStage
            stageRef={stageRef}
            elements={elState.elements}
            backgroundConfig={backgroundConfig}
            formatId={formatId}
            selectedId={previewMode || readOnly ? null : elState.selectedId}
            onSelect={elState.setSelectedId}
            onChangeElement={(id, patch) => elState.updateElement(id, patch, true)}
            readOnly={previewMode || readOnly}
          />
        </div>

        {/* Desktop Contextual Properties */}
        {!previewMode && !readOnly && elState.selectedElement && (
          <div className="hidden lg:block w-68 shrink-0 p-3 bg-[#F8F5ED] border-l border-[#213D62]/10">
            <PropertiesPanel
              element={elState.selectedElement}
              onUpdate={(id, patch) => elState.updateElement(id, patch, true)}
              onDelete={handleDeleteElement}
              onDuplicate={elState.duplicateElement}
              onReorder={elState.reorderLayer}
              onClose={() => elState.setSelectedId(null)}
              onTrackGoal={handleTrackGoal}
            />
          </div>
        )}

        {/* Mobile/Tablet Slide-Up Properties */}
        {!previewMode && !readOnly && elState.selectedElement && !activeTool && (
          <div className="lg:hidden fixed bottom-16 left-0 right-0 max-h-[45vh] z-30 p-2 bg-[#F8F5ED]/95 backdrop-blur-md border-t border-[#213D62]/15 rounded-t-3xl shadow-2xl overflow-y-auto">
            <PropertiesPanel
              element={elState.selectedElement}
              onUpdate={(id, patch) => elState.updateElement(id, patch, true)}
              onDelete={handleDeleteElement}
              onDuplicate={elState.duplicateElement}
              onReorder={elState.reorderLayer}
              onClose={() => elState.setSelectedId(null)}
              onTrackGoal={handleTrackGoal}
            />
          </div>
        )}
      </div>

      {/* Mobile Bottom Toolbar */}
      {!previewMode && !readOnly && (
        <div className="md:hidden h-16 shrink-0 bg-[#FFFDF7] border-t border-[#213D62]/12 flex items-center justify-around px-1 z-30 overflow-x-auto scrollbar-none">
          {TOOLS.map(({ id, label, icon: Icon, action }) => {
            const active = activeTool === id
            return (
              <button
                key={id}
                onClick={() => (action ? action() : setActiveTool(active ? null : id))}
                className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl text-[9px] font-bold shrink-0 ${
                  active ? 'bg-[#213D62] text-white' : 'text-[#213D62]/80'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Privacy & Password Save Modal */}
      <SavePrivacyModal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        isCurrentlyProtected={isProtected}
        currentPasswordHint={Boolean(currentPassword)}
        onSaveChoice={async ({ protect, newPassword }) => {
          const res = await performSave({ protect, newPassword })
          if (res.ok) notify(protect ? 'Protected with password 🔒' : 'Saved as open vision ✨')
          return res
        }}
      />
    </div>
  )
}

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
  Layout,
  Share2,
  Download,
  Eye,
  Check,
  AlertCircle,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react'
import CanvasStage from './CanvasStage'
import PropertiesPanel from './PropertiesPanel'
import ShareBoardModal from './ShareBoardModal'
import BoardCelebrationModal from './BoardCelebrationModal'
import InspirationStation from '../inspiration/InspirationStation'
import { useBoardElements } from '../../../hooks/useBoardElements'
import { useBoardAutosave } from '../../../hooks/useBoardAutosave'
import {
  createImageElement,
  createTextElement,
  createStickerElement,
} from '../../../utils/canvasSerialization'
import { exportStageAsPNG, exportStageAsPDF } from '../../../utils/canvasExport'
import { fetchBoardElements, uploadVisionAsset } from '../../../services/visionBoardService'
import {
  DREAMSCAPE_BACKGROUNDS,
  TEXT_PROMPTS,
  CURATED_AFFIRMATIONS,
} from '../../../data/dreamscape/backgrounds'
import { DREAMSCAPE_STICKERS, STICKER_CATEGORIES } from '../../../data/dreamscape/stickers'
import { DREAMSCAPE_TEMPLATES } from '../../../data/dreamscape/templates'
import { friendlyErrorMessage } from '../../../utils/dreamscapePermissions'

export default function VisionBoardEditor({
  board,
  user,
  onBack,
  onUpdateBoard,
  onChangeVisibility,
}) {
  const stageRef = useRef(null)
  const fileInputRef = useRef(null)

  const [title, setTitle] = useState(board.title || 'My Vision Board')
  const [backgroundConfig, setBackgroundConfig] = useState(
    board.background_config || { type: 'paper', color: '#F8F5ED', pattern: 'dots' }
  )
  const [loadingElements, setLoadingElements] = useState(true)
  const [activeTool, setActiveTool] = useState(null) // 'text' | 'stickers' | 'bg' | 'templates' | 'inspire'
  const [stickerCat, setStickerCat] = useState('All')
  const [stickerSearch, setStickerSearch] = useState('')
  const [previewMode, setPreviewMode] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [celebrationOpen, setCelebrationOpen] = useState(false)
  const [exportMenuOpen, setExportMenuOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [toast, setToast] = useState('')

  const elState = useBoardElements([])

  const notify = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }, [])

  // Load board elements
  useEffect(() => {
    let alive = true
    setLoadingElements(true)
    fetchBoardElements(board.id, user?.id)
      .then((list) => {
        if (alive) {
          elState.hydrate(list)
          setLoadingElements(false)
        }
      })
      .catch(() => {
        if (alive) setLoadingElements(false)
      })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.id, user?.id])

  // Autosave
  const { saveStatus, saveNow } = useBoardAutosave({
    boardId: board.id,
    userId: user?.id,
    elements: elState.elements,
    backgroundConfig,
    version: elState.version,
    stageRef,
    enabled: !loadingElements,
  })

  // Keyboard shortcuts (ignored when editing inputs/textareas)
  useEffect(() => {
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
        elState.deleteElement(elState.selectedId)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [elState])

  // Title blur commit
  const commitTitle = () => {
    const clean = title.trim() || 'My Vision Board'
    setTitle(clean)
    if (clean !== board.title) {
      onUpdateBoard(board.id, { title: clean }).catch(() => {})
    }
  }

  // Image upload handler
  const handleFileUpload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const { url, storagePath } = await uploadVisionAsset({
        file,
        userId: user?.id || 'guest-local',
        boardId: board.id,
      })
      elState.addElement(
        createImageElement({
          source: url,
          storagePath,
          frame: 'polaroid',
          boardId: board.id,
          zIndex: elState.elements.length,
        })
      )
      notify('Photo added to your canvas ✨')
    } catch (err) {
      notify(friendlyErrorMessage(err, 'Could not upload photo.'))
    } finally {
      setUploading(false)
    }
  }

  const handleAddInspiration = (item) => {
    elState.addElement(
      createImageElement({
        source: item.image_url,
        caption: item.title,
        frame: 'polaroid',
        boardId: board.id,
        zIndex: elState.elements.length,
      })
    )
    notify(`Added “${item.title}” ✨`)
  }

  const handleApplyTemplate = (tpl) => {
    if (
      elState.elements.length > 0 &&
      !window.confirm(`Replace current canvas with “${tpl.name}”? You can undo if needed.`)
    ) {
      return
    }
    setBackgroundConfig(tpl.background_config)
    elState.hydrate(tpl.elements().map((e) => ({ ...e, board_id: board.id })))
    saveNow()
    setActiveTool(null)
    notify(`Applied “${tpl.name}”`)
  }

  const handleExportPNG = async () => {
    setExportMenuOpen(false)
    try {
      await exportStageAsPNG(stageRef, title)
      notify('Downloaded high-res PNG ✨')
    } catch {
      notify('Export failed — external image may restrict downloads. Try uploading images directly.')
    }
  }

  const handleExportPDF = async () => {
    setExportMenuOpen(false)
    try {
      await exportStageAsPDF(stageRef, title)
      notify('Downloaded PDF ✨')
    } catch {
      notify('PDF export failed. Try exporting after replacing restricted images.')
    }
  }

  const filteredStickers = DREAMSCAPE_STICKERS.filter((s) => {
    const matchCat = stickerCat === 'All' || s.category === stickerCat
    const q = stickerSearch.trim().toLowerCase()
    const matchQ = !q || s.label.toLowerCase().includes(q) || s.keywords.includes(q)
    return matchCat && matchQ
  })

  const TOOLS = [
    { id: 'upload', label: 'Image', icon: ImagePlus, action: () => fileInputRef.current?.click() },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'stickers', label: 'Stickers', icon: Smile },
    { id: 'bg', label: 'Paper', icon: Palette },
    { id: 'inspire', label: 'Inspire', icon: Compass },
    { id: 'templates', label: 'Templates', icon: Layout },
  ]

  return (
    <div className="fixed top-14 left-0 right-0 bottom-0 z-40 flex flex-col bg-[#F8F5ED] dreamscape-root">
      {/* Hidden file input */}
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

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[9999] px-4 py-2 rounded-full bg-[#213D62] text-[#FFFDF7] text-xs font-bold shadow-xl animate-fade-in">
          {toast}
        </div>
      )}

      {/* Top Toolbar */}
      <div className="h-14 shrink-0 px-3 sm:px-4 bg-[#FFFDF7] border-b border-[#213D62]/12 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={async () => { await saveNow(); onBack() }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl hover:bg-[#213D62]/8 text-[#213D62] text-xs font-bold shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Boards</span>
          </button>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            aria-label="Board title"
            className="dreamscape-display font-bold text-[#213D62] text-sm sm:text-base bg-transparent border border-transparent hover:border-[#213D62]/15 focus:border-[#213D62] focus:bg-[#F8F5ED] px-2 py-1 rounded-lg focus:outline-none min-w-0 w-36 sm:w-56 truncate"
          />
        </div>

        {/* Center Undo/Redo + Save status */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={elState.undo}
            disabled={!elState.canUndo}
            title="Undo (Ctrl+Z)"
            className="p-2 rounded-lg hover:bg-[#213D62]/10 disabled:opacity-30 text-[#213D62]"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={elState.redo}
            disabled={!elState.canRedo}
            title="Redo (Ctrl+Shift+Z)"
            className="p-2 rounded-lg hover:bg-[#213D62]/10 disabled:opacity-30 text-[#213D62]"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F8F5ED] border border-[#213D62]/10 text-[#30343B]/80">
            {saveStatus === 'saving' && (<><Loader2 className="w-3 h-3 animate-spin text-[#213D62]" /> Saving...</>)}
            {saveStatus === 'saved' && (<><Check className="w-3 h-3 text-[#6FBE4B]" /> Saved</>)}
            {saveStatus === 'local' && (<><Check className="w-3 h-3 text-amber-600" /> Saved locally</>)}
            {saveStatus === 'unsaved' && (<span>Unsaved changes...</span>)}
            {saveStatus === 'error' && (
              <button onClick={saveNow} className="flex items-center gap-1 text-rose-700 font-bold">
                <AlertCircle className="w-3 h-3" /> Retry save
              </button>
            )}
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => { elState.setSelectedId(null); setPreviewMode((p) => !p) }}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 ${
              previewMode ? 'bg-[#213D62] text-white' : 'hover:bg-[#213D62]/10 text-[#213D62]'
            }`}
            title="Preview board"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{previewMode ? 'Edit' : 'Preview'}</span>
          </button>

          <button
            onClick={() => setShareOpen(true)}
            className="px-2.5 py-1.5 rounded-xl hover:bg-[#213D62]/10 text-[#213D62] text-xs font-bold flex items-center gap-1"
            title="Share settings"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Share</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setExportMenuOpen((o) => !o)}
              className="px-2.5 py-1.5 rounded-xl bg-[#F5E6A8] hover:bg-[#ecd88b] text-[#213D62] text-xs font-bold flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>
            {exportMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-40 dreamscape-paper-card rounded-xl p-1.5 z-50 bg-[#FFFDF7]">
                <button
                  onClick={handleExportPNG}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F8F5ED] text-xs font-bold text-[#213D62]"
                >
                  Download PNG
                </button>
                <button
                  onClick={handleExportPDF}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F8F5ED] text-xs font-bold text-[#213D62]"
                >
                  Download PDF
                </button>
              </div>
            )}
          </div>

          <button
            onClick={async () => { await saveNow(); setCelebrationOpen(true) }}
            className="px-3 py-1.5 rounded-xl bg-[#6FBE4B] hover:bg-[#5ea73e] text-white text-xs font-bold flex items-center gap-1 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Done</span>
          </button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Desktop Left Tool Rail */}
        {!previewMode && (
          <aside className="hidden md:flex w-[72px] shrink-0 bg-[#FFFDF7] border-r border-[#213D62]/10 flex-col items-center py-3 gap-1.5 z-20">
            {TOOLS.map(({ id, label, icon: Icon, action }) => {
              const active = activeTool === id
              return (
                <button
                  key={id}
                  onClick={() => (action ? action() : setActiveTool(active ? null : id))}
                  className={`w-14 py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-bold transition-all ${
                    active
                      ? 'bg-[#213D62] text-[#FFFDF7]'
                      : 'text-[#30343B]/75 hover:bg-[#213D62]/8 hover:text-[#213D62]'
                  }`}
                >
                  {id === 'upload' && uploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                  <span>{label}</span>
                </button>
              )
            })}
          </aside>
        )}

        {/* Tool Drawer */}
        {!previewMode && activeTool && (
          <div className="fixed md:static bottom-16 md:bottom-auto left-0 right-0 md:w-72 shrink-0 max-h-[55vh] md:max-h-none bg-[#FFFDF7] border-t md:border-t-0 md:border-r border-[#213D62]/12 overflow-y-auto p-4 space-y-4 z-30 shadow-2xl md:shadow-none rounded-t-3xl md:rounded-none">
            <div className="flex items-center justify-between">
              <h3 className="dreamscape-display text-base font-bold text-[#213D62] capitalize">
                {activeTool === 'bg' ? 'Paper & Background' : activeTool}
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
                            boardId: board.id,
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
                      onClick={() =>
                        elState.addElement(
                          createTextElement({ variant: 'note', text: p, boardId: board.id, zIndex: elState.elements.length })
                        )
                      }
                      className="w-full text-left px-3 py-2 rounded-xl bg-[#F5E6A8]/45 hover:bg-[#F5E6A8]/80 text-xs text-[#213D62] dreamscape-note text-sm"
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
                      onClick={() =>
                        elState.addElement(
                          createTextElement({ variant: 'affirmation', text: a, boardId: board.id, zIndex: elState.elements.length })
                        )
                      }
                      className="w-full text-left px-3 py-2 rounded-xl bg-[#DCD5EF]/45 hover:bg-[#DCD5EF]/80 text-xs text-[#213D62]"
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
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
                          createStickerElement({
                            sticker: stk,
                            boardId: board.id,
                            zIndex: elState.elements.length,
                          })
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
                  const active =
                    backgroundConfig.color === bg.color && backgroundConfig.pattern === bg.pattern
                  return (
                    <button
                      key={bg.id}
                      onClick={() => {
                        setBackgroundConfig({ type: bg.type, color: bg.color, pattern: bg.pattern })
                        onUpdateBoard(board.id, { background_config: { type: bg.type, color: bg.color, pattern: bg.pattern } }).catch(() => {})
                      }}
                      className={`rounded-xl border-2 overflow-hidden text-left transition-all ${
                        active ? 'border-[#213D62]' : 'border-transparent'
                      }`}
                    >
                      <div className="h-14" style={{ backgroundColor: bg.swatch }} />
                      <p className="text-[11px] font-bold text-[#213D62] px-2 py-1.5 bg-[#F8F5ED] truncate">
                        {bg.name}
                      </p>
                    </button>
                  )
                })}
              </div>
            )}

            {activeTool === 'templates' && (
              <div className="space-y-2.5">
                {DREAMSCAPE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    onClick={() => handleApplyTemplate(tpl)}
                    className="w-full p-3 rounded-xl bg-[#F8F5ED] hover:bg-[#F5E6A8]/60 border border-[#213D62]/12 text-left"
                  >
                    <p className="dreamscape-display text-sm font-bold text-[#213D62]">{tpl.name}</p>
                    <p className="text-[10px] text-[#30343B]/70 mt-0.5">{tpl.description}</p>
                  </button>
                ))}
              </div>
            )}

            {activeTool === 'inspire' && (
              <InspirationStation compact onAddToBoard={handleAddInspiration} />
            )}
          </div>
        )}

        {/* Main Canvas */}
        <div className="flex-1 min-w-0 relative bg-[#EFEAE0]">
          {loadingElements ? (
            <div className="w-full h-full flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#213D62]" />
            </div>
          ) : (
            <CanvasStage
              stageRef={stageRef}
              elements={elState.elements}
              backgroundConfig={backgroundConfig}
              selectedId={previewMode ? null : elState.selectedId}
              onSelect={elState.setSelectedId}
              onChangeElement={(id, patch) => elState.updateElement(id, patch, true)}
              onDoubleClickText={() => setActiveTool(null)}
              readOnly={previewMode}
            />
          )}
        </div>

        {/* Contextual Properties Panel (only when an element is selected) */}
        {!previewMode && elState.selectedElement && (
          <div className="hidden lg:block w-64 shrink-0 p-3 bg-[#F8F5ED] border-l border-[#213D62]/10">
            <PropertiesPanel
              element={elState.selectedElement}
              onUpdate={(id, patch) => elState.updateElement(id, patch, true)}
              onDelete={elState.deleteElement}
              onDuplicate={elState.duplicateElement}
              onReorder={elState.reorderLayer}
              onClose={() => elState.setSelectedId(null)}
            />
          </div>
        )}

        {/* Mobile/Tablet slide-up Properties Drawer */}
        {!previewMode && elState.selectedElement && !activeTool && (
          <div className="lg:hidden fixed bottom-16 left-0 right-0 max-h-[45vh] z-30 p-2 bg-[#F8F5ED]/95 backdrop-blur-md border-t border-[#213D62]/15 rounded-t-3xl shadow-2xl overflow-y-auto">
            <PropertiesPanel
              element={elState.selectedElement}
              onUpdate={(id, patch) => elState.updateElement(id, patch, true)}
              onDelete={elState.deleteElement}
              onDuplicate={elState.duplicateElement}
              onReorder={elState.reorderLayer}
              onClose={() => elState.setSelectedId(null)}
            />
          </div>
        )}
      </div>

      {/* Mobile Bottom Toolbar */}
      {!previewMode && (
        <div className="md:hidden h-16 shrink-0 bg-[#FFFDF7] border-t border-[#213D62]/12 flex items-center justify-around px-1 z-30">
          {TOOLS.map(({ id, label, icon: Icon, action }) => {
            const active = activeTool === id
            return (
              <button
                key={id}
                onClick={() => (action ? action() : setActiveTool(active ? null : id))}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[10px] font-bold ${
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

      {/* Share Modal */}
      <ShareBoardModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        board={board}
        onChangeVisibility={onChangeVisibility}
      />

      {/* Celebration Modal */}
      <BoardCelebrationModal
        isOpen={celebrationOpen}
        onClose={() => setCelebrationOpen(false)}
        board={board}
        onSaveReflection={(reflection) => onUpdateBoard(board.id, { reflection })}
        onDownloadPNG={handleExportPNG}
        onOpenShare={() => setShareOpen(true)}
        onGoToGallery={onBack}
      />
    </div>
  )
}

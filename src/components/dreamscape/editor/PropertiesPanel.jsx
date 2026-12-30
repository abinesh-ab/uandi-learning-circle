import { Trash2, Copy, ArrowUp, ArrowDown, ChevronsUp, ChevronsDown, X, AlignLeft, AlignCenter, AlignRight, Plus, CheckSquare, Square, Target } from 'lucide-react'
import { DREAMSCAPE_FONTS, DREAMSCAPE_PALETTE, DREAMSCAPE_FRAMES } from '../../../data/dreamscape/backgrounds'
import { makeElementId } from '../../../utils/canvasSerialization'

export default function PropertiesPanel({ element, onUpdate, onDelete, onDuplicate, onReorder, onClose, onTrackGoal }) {
  if (!element) return null
  const c = element.content || {}
  const isImage = element.element_type === 'image'
  const isText = element.element_type === 'text' || element.element_type === 'note'
  const isSticker = element.element_type === 'sticker'
  const isChecklist = element.element_type === 'checklist'

  const items = Array.isArray(c.items) ? c.items : []

  const updateChecklistItems = (nextItems) => {
    onUpdate(element.id, {
      height: Math.max(170, 82 + nextItems.length * 34),
      content: { items: nextItems },
    })
  }

  return (
    <div className="dreamscape-paper-card rounded-2xl p-4 space-y-4 text-xs bg-[#FFFDF7] h-full overflow-y-auto">
      <div className="flex items-center justify-between border-b border-[#213D62]/10 pb-2.5">
        <span className="font-bold uppercase tracking-wider text-[10px] text-[#213D62]">
          {isImage ? 'Photo Settings' : isChecklist ? 'Checklist & Goals' : isSticker ? 'Sticker Settings' : 'Text Settings'}
        </span>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-[#213D62]/10 text-[#213D62]">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Checklist controls */}
      {isChecklist && (
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Title</label>
            <input
              type="text"
              value={c.title || ''}
              onChange={(e) => onUpdate(element.id, { content: { title: e.target.value } })}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8F5ED] border border-[#213D62]/15 text-xs font-bold text-[#213D62]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Items</label>
            {items.map((item, idx) => (
              <div key={item.id || idx} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateChecklistItems(items.map((it, i) => (i === idx ? { ...it, done: !it.done } : it)))
                  }
                  className="text-[#213D62] shrink-0"
                >
                  {item.done ? <CheckSquare className="w-4 h-4 text-[#6FBE4B]" /> : <Square className="w-4 h-4" />}
                </button>
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) =>
                    updateChecklistItems(items.map((it, i) => (i === idx ? { ...it, text: e.target.value } : it)))
                  }
                  className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#F8F5ED] border border-[#213D62]/12 text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (idx === 0) return
                    const copy = [...items]
                    ;[copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]]
                    updateChecklistItems(copy)
                  }}
                  title="Move up"
                  className="p-0.5 text-[#213D62]/50 hover:text-[#213D62]"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => updateChecklistItems(items.filter((_, i) => i !== idx))}
                  className="p-0.5 text-rose-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateChecklistItems([...items, { id: makeElementId(), text: 'New goal step', done: false }])
              }
              className="w-full py-1.5 rounded-lg bg-[#F8F5ED] hover:bg-[#F5E6A8]/70 border border-dashed border-[#213D62]/25 text-[11px] font-bold text-[#213D62] flex items-center justify-center gap-1"
            >
              <Plus className="w-3 h-3" /> Add item
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Card Paper</label>
            <div className="flex flex-wrap gap-1.5">
              {['#FFFDF7', '#F5E6A8', '#DCD5EF', '#EBCFD4', '#E3F0DC', '#DCE8F5'].map((hex) => (
                <button
                  key={hex}
                  onClick={() => onUpdate(element.id, { content: { bgColor: hex } })}
                  style={{ backgroundColor: hex }}
                  className={`w-6 h-6 rounded-full border ${
                    c.bgColor === hex ? 'ring-2 ring-[#213D62] ring-offset-1' : 'border-[#213D62]/20'
                  }`}
                />
              ))}
            </div>
          </div>

          {onTrackGoal && (
            <button
              type="button"
              onClick={() => onTrackGoal(element)}
              className="w-full py-2 rounded-xl bg-[#6FBE4B]/15 hover:bg-[#6FBE4B] hover:text-white text-[#213D62] text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors border border-[#6FBE4B]/30"
            >
              <Target className="w-3.5 h-3.5" /> Track in Action Space
            </button>
          )}
        </div>
      )}

      {/* Text controls */}
      {isText && (
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Text</label>
            <textarea
              rows={3}
              value={c.text || ''}
              onChange={(e) => onUpdate(element.id, { content: { text: e.target.value } })}
              className="w-full px-2.5 py-2 rounded-xl bg-[#F8F5ED] border border-[#213D62]/15 text-xs text-[#30343B] focus:outline-none focus:border-[#213D62] resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Font</label>
              <select
                value={c.fontFamily || 'Patrick Hand'}
                onChange={(e) => onUpdate(element.id, { content: { fontFamily: e.target.value } })}
                className="w-full px-2 py-1.5 rounded-lg bg-[#F8F5ED] border border-[#213D62]/15 text-[11px]"
              >
                {DREAMSCAPE_FONTS.map((f) => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Size</label>
              <input
                type="number"
                min={12}
                max={96}
                value={Math.round(c.fontSize || 24)}
                onChange={(e) => onUpdate(element.id, { content: { fontSize: Number(e.target.value) } })}
                className="w-full px-2 py-1.5 rounded-lg bg-[#F8F5ED] border border-[#213D62]/15 text-[11px]"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() =>
                onUpdate(element.id, {
                  content: { fontStyle: c.fontStyle?.includes('bold') ? 'normal' : 'bold' },
                })
              }
              className={`px-2.5 py-1.5 rounded-lg border font-black ${
                c.fontStyle?.includes('bold')
                  ? 'bg-[#213D62] text-white border-[#213D62]'
                  : 'bg-[#F8F5ED] text-[#213D62] border-[#213D62]/15'
              }`}
            >
              B
            </button>
            <button
              onClick={() =>
                onUpdate(element.id, {
                  content: { fontStyle: c.fontStyle?.includes('italic') ? 'normal' : 'italic' },
                })
              }
              className={`px-2.5 py-1.5 rounded-lg border italic font-serif ${
                c.fontStyle?.includes('italic')
                  ? 'bg-[#213D62] text-white border-[#213D62]'
                  : 'bg-[#F8F5ED] text-[#213D62] border-[#213D62]/15'
              }`}
            >
              I
            </button>
            <div className="h-5 w-px bg-[#213D62]/10 mx-0.5" />
            {[
              { id: 'left', icon: AlignLeft },
              { id: 'center', icon: AlignCenter },
              { id: 'right', icon: AlignRight },
            ].map(({ id, icon: Icon }) => (
              <button
                key={id}
                onClick={() => onUpdate(element.id, { content: { align: id } })}
                className={`p-1.5 rounded-lg border ${
                  (c.align || 'left') === id
                    ? 'bg-[#213D62] text-white border-[#213D62]'
                    : 'bg-[#F8F5ED] text-[#213D62] border-[#213D62]/15'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Text Color</label>
            <div className="flex flex-wrap gap-1.5">
              {DREAMSCAPE_PALETTE.map((hex) => (
                <button
                  key={hex}
                  onClick={() => onUpdate(element.id, { content: { color: hex } })}
                  style={{ backgroundColor: hex }}
                  className={`w-6 h-6 rounded-full border ${
                    c.color === hex ? 'ring-2 ring-[#213D62] ring-offset-1' : 'border-[#213D62]/20'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Highlight / Note Color</label>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => onUpdate(element.id, { content: { bgColor: 'transparent' } })}
                className="px-2 h-6 rounded-full border border-[#213D62]/20 text-[9px] font-bold bg-white"
              >
                None
              </button>
              {['#F5E6A8', '#DCD5EF', '#EBCFD4', '#E3F0DC', '#DCE8F5', '#FFFDF7'].map((hex) => (
                <button
                  key={hex}
                  onClick={() => onUpdate(element.id, { content: { bgColor: hex } })}
                  style={{ backgroundColor: hex }}
                  className={`w-6 h-6 rounded-full border ${
                    c.bgColor === hex ? 'ring-2 ring-[#213D62] ring-offset-1' : 'border-[#213D62]/20'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Image controls */}
      {isImage && (
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Frame Style</label>
            <div className="grid grid-cols-2 gap-1.5">
              {DREAMSCAPE_FRAMES.map((f) => (
                <button
                  key={f.id}
                  onClick={() => onUpdate(element.id, { content: { frame: f.id } })}
                  className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold ${
                    (c.frame || 'polaroid') === f.id
                      ? 'bg-[#213D62] text-white border-[#213D62]'
                      : 'bg-[#F8F5ED] text-[#213D62] border-[#213D62]/15'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Polaroid Caption</label>
            <input
              type="text"
              value={c.caption || ''}
              onChange={(e) => onUpdate(element.id, { content: { caption: e.target.value, frame: 'polaroid' } })}
              placeholder="Add a short memory..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8F5ED] border border-[#213D62]/15 text-xs"
            />
          </div>
        </div>
      )}

      {/* Sticker color for tape/doodle */}
      {isSticker && (c.kind === 'tape' || c.kind === 'doodle') && (
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Color</label>
          <div className="flex flex-wrap gap-1.5">
            {DREAMSCAPE_PALETTE.map((hex) => (
              <button
                key={hex}
                onClick={() => onUpdate(element.id, { content: { color: hex } })}
                style={{ backgroundColor: hex }}
                className={`w-6 h-6 rounded-full border ${
                  c.color === hex ? 'ring-2 ring-[#213D62] ring-offset-1' : 'border-[#213D62]/20'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Common: Rotation & Opacity */}
      <div className="space-y-2.5 pt-2 border-t border-[#213D62]/10">
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-bold text-[#213D62]/70 uppercase">
            <span>Rotation</span>
            <span>{Math.round(element.rotation || 0)}°</span>
          </div>
          <input
            type="range"
            min={-45}
            max={45}
            value={Math.round(element.rotation || 0)}
            onChange={(e) => onUpdate(element.id, { rotation: Number(e.target.value) })}
            className="w-full accent-[#213D62]"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-bold text-[#213D62]/70 uppercase">
            <span>Opacity</span>
            <span>{Math.round((c.opacity ?? 1) * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.2}
            max={1}
            step={0.05}
            value={c.opacity ?? 1}
            onChange={(e) => onUpdate(element.id, { content: { opacity: Number(e.target.value) } })}
            className="w-full accent-[#213D62]"
          />
        </div>
      </div>

      {/* Layer order */}
      <div className="space-y-1.5 pt-2 border-t border-[#213D62]/10">
        <label className="text-[10px] font-bold text-[#213D62]/70 uppercase">Layers</label>
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { action: 'back', icon: ChevronsDown, title: 'Send to back' },
            { action: 'backward', icon: ArrowDown, title: 'Send backward' },
            { action: 'forward', icon: ArrowUp, title: 'Bring forward' },
            { action: 'front', icon: ChevronsUp, title: 'Bring to front' },
          ].map(({ action, icon: Icon, title }) => (
            <button
              key={action}
              onClick={() => onReorder(element.id, action)}
              title={title}
              className="p-2 rounded-lg bg-[#F8F5ED] hover:bg-[#213D62]/10 text-[#213D62] flex items-center justify-center border border-[#213D62]/10"
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
      </div>

      {/* Duplicate / Delete */}
      <div className="flex gap-2 pt-2 border-t border-[#213D62]/10">
        <button
          onClick={() => onDuplicate(element.id)}
          className="flex-1 py-2 rounded-xl bg-[#F8F5ED] hover:bg-[#213D62]/10 text-[#213D62] font-bold flex items-center justify-center gap-1"
        >
          <Copy className="w-3.5 h-3.5" /> Duplicate
        </button>
        <button
          onClick={() => onDelete(element.id)}
          className="flex-1 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold flex items-center justify-center gap-1"
        >
          <Trash2 className="w-3.5 h-3.5" /> Delete
        </button>
      </div>
    </div>
  )
}

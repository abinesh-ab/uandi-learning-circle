import { useState, useEffect } from 'react'
import { X, Layout, FilePlus, Compass, Lock, Users, Link2, ArrowRight, ArrowLeft } from 'lucide-react'
import { DREAMSCAPE_TEMPLATES } from '../../../data/dreamscape/templates'
import { DREAMSCAPE_THEMES } from '../../../data/dreamscape/backgrounds'
import { CURATED_INSPIRATION } from '../../../data/dreamscape/inspiration'
import { createImageElement } from '../../../utils/canvasSerialization'

const EXAMPLE_TITLES = [
  'My 2027 Vision',
  "The Life I'm Building",
  'A Year of Becoming',
  'Little Adventures, Big Dreams',
  'My Next Chapter',
]

export default function BoardCreation({ isOpen, onClose, onCreate, initialMode = 'choose' }) {
  const [step, setStep] = useState(initialMode) // 'choose' | 'template' | 'inspire' | 'details'
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [pickedInsp, setPickedInsp] = useState([])
  const [title, setTitle] = useState('')
  const [year, setYear] = useState(new Date().getFullYear() + 1)
  const [theme, setTheme] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState('private')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setStep(initialMode)
    setSelectedTemplate(null)
    setPickedInsp([])
    setTitle('')
    setDescription('')
    setTheme('')
    setVisibility('private')
  }, [isOpen, initialMode])

  if (!isOpen) return null

  const toggleInsp = (item) => {
    setPickedInsp((prev) =>
      prev.some((x) => x.id === item.id) ? prev.filter((x) => x.id !== item.id) : [...prev, item]
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setCreating(true)
    try {
      let initialElements = []
      let background_config = { type: 'paper', color: '#F8F5ED', pattern: 'dots' }

      if (selectedTemplate) {
        background_config = selectedTemplate.background_config
        initialElements = selectedTemplate.elements()
      } else if (pickedInsp.length > 0) {
        initialElements = pickedInsp.slice(0, 6).map((item, idx) =>
          createImageElement({
            source: item.image_url,
            caption: item.title,
            frame: idx % 2 === 0 ? 'polaroid' : 'taped',
            zIndex: idx,
            x: 90 + (idx % 3) * 355,
            y: 90 + Math.floor(idx / 3) * 350,
          })
        )
      }

      await onCreate({
        title: title.trim(),
        description,
        year,
        theme,
        visibility,
        background_config,
        initialElements,
      })
      onClose()
    } finally {
      setCreating(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[9990] flex items-end sm:items-center justify-center bg-[#213D62]/55 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="dreamscape-paper-card w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden bg-[#FFFDF7]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#213D62]/10 shrink-0">
          <div className="flex items-center gap-2">
            {step !== 'choose' && (
              <button
                onClick={() => setStep('choose')}
                className="p-1.5 rounded-full hover:bg-[#213D62]/10 text-[#213D62]"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h2 className="dreamscape-display text-xl font-bold text-[#213D62]">
                {step === 'choose' && 'Start a new vision board'}
                {step === 'template' && 'Pick a starter layout'}
                {step === 'inspire' && 'Pick a few sparks first'}
                {step === 'details' && 'Name your vision'}
              </h2>
              <p className="text-[11px] text-[#30343B]/65">
                {step === 'details'
                  ? 'Every board defaults to Private. You can change this anytime.'
                  : 'Everything stays completely editable once your canvas opens.'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-[#213D62]/10 text-[#213D62]">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-6">
          {step === 'choose' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                onClick={() => setStep('template')}
                className="p-5 rounded-2xl bg-[#F5E6A8]/45 hover:bg-[#F5E6A8]/75 border border-[#213D62]/15 text-left space-y-3 transition-all hover:-translate-y-0.5"
              >
                <div className="w-11 h-11 rounded-xl bg-[#213D62] text-[#FFFDF7] flex items-center justify-center">
                  <Layout className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="dreamscape-display text-lg font-bold text-[#213D62]">Start with a template</h3>
                  <p className="text-xs text-[#30343B]/75 mt-1 leading-relaxed">
                    Choose a curated scrapbook layout and make it completely yours.
                  </p>
                </div>
              </button>

              <button
                onClick={() => { setSelectedTemplate(null); setPickedInsp([]); setStep('details') }}
                className="p-5 rounded-2xl bg-[#DCD5EF]/45 hover:bg-[#DCD5EF]/75 border border-[#213D62]/15 text-left space-y-3 transition-all hover:-translate-y-0.5"
              >
                <div className="w-11 h-11 rounded-xl bg-[#213D62] text-[#FFFDF7] flex items-center justify-center">
                  <FilePlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="dreamscape-display text-lg font-bold text-[#213D62]">Start from scratch</h3>
                  <p className="text-xs text-[#30343B]/75 mt-1 leading-relaxed">
                    Open a warm blank paper canvas and build freely from your imagination.
                  </p>
                </div>
              </button>

              <button
                onClick={() => { setSelectedTemplate(null); setStep('inspire') }}
                className="p-5 rounded-2xl bg-[#E3F0DC]/65 hover:bg-[#E3F0DC] border border-[#213D62]/15 text-left space-y-3 transition-all hover:-translate-y-0.5"
              >
                <div className="w-11 h-11 rounded-xl bg-[#6FBE4B] text-white flex items-center justify-center">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="dreamscape-display text-lg font-bold text-[#213D62]">Help me get inspired</h3>
                  <p className="text-xs text-[#30343B]/75 mt-1 leading-relaxed">
                    Tap a few photos that resonate and we’ll lay them out for you.
                  </p>
                </div>
              </button>
            </div>
          )}

          {step === 'template' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {DREAMSCAPE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => {
                    setSelectedTemplate(tpl)
                    setTitle(tpl.name)
                    setStep('details')
                  }}
                  className="dreamscape-paper-card rounded-2xl overflow-hidden text-left group hover:border-[#213D62] transition-all"
                >
                  <div
                    className="h-28 flex items-center justify-center relative"
                    style={{ backgroundColor: tpl.background_config.color }}
                  >
                    <span className="dreamscape-hand text-xl font-bold px-3 text-center" style={{ color: tpl.background_config.type === 'dark' ? '#FFFDF7' : '#213D62' }}>
                      {tpl.name}
                    </span>
                    <span className="absolute bottom-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-[#213D62]">
                      {tpl.category}
                    </span>
                  </div>
                  <div className="p-3.5 space-y-1">
                    <p className="dreamscape-display text-sm font-bold text-[#213D62]">{tpl.name}</p>
                    <p className="text-[11px] text-[#30343B]/70 line-clamp-2">{tpl.description}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {step === 'inspire' && (
            <div className="space-y-4">
              <p className="text-xs text-[#30343B]/75">
                Choose as many photos as spark a feeling — we’ll place them gently on your first canvas.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {CURATED_INSPIRATION.slice(0, 9).map((item) => {
                  const picked = pickedInsp.some((x) => x.id === item.id)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleInsp(item)}
                      className={`rounded-2xl overflow-hidden border-2 text-left transition-all ${
                        picked ? 'border-[#6FBE4B] ring-2 ring-[#6FBE4B]/30 scale-[0.98]' : 'border-transparent'
                      }`}
                    >
                      <img src={item.image_url} alt={item.title} className="w-full h-24 object-cover" />
                      <div className="p-2 bg-[#F8F5ED]">
                        <p className="text-[11px] font-bold text-[#213D62] truncate">
                          {picked ? '✓ ' : ''}{item.title}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setStep('details')}
                  className="px-6 py-2.5 rounded-xl bg-[#213D62] text-[#FFFDF7] text-xs font-bold flex items-center gap-1.5"
                >
                  Continue {pickedInsp.length > 0 ? `(${pickedInsp.length} picked)` : ''} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {step === 'details' && (
            <form onSubmit={handleSubmit} className="space-y-5 max-w-xl mx-auto">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#213D62]">Board Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="My 2027 Vision"
                  className="w-full px-4 py-3 rounded-xl bg-[#F8F5ED] border border-[#213D62]/20 text-sm font-semibold text-[#213D62] focus:outline-none focus:border-[#213D62]"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {EXAMPLE_TITLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setTitle(ex)}
                      className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#F8F5ED] hover:bg-[#F5E6A8]/70 text-[#213D62]/80 border border-[#213D62]/10"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#213D62]">Year / Horizon</label>
                  <input
                    type="number"
                    min={2024}
                    max={2050}
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/20 text-sm text-[#30343B] focus:outline-none focus:border-[#213D62]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#213D62]">Theme (Optional)</label>
                  <select
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/20 text-sm text-[#30343B] focus:outline-none focus:border-[#213D62]"
                  >
                    <option value="">Free-form (No theme)</option>
                    {DREAMSCAPE_THEMES.map((t) => (
                      <option key={t.id} value={t.id}>{t.emoji} {t.id}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#213D62]">Short Note (Optional)</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What energy do you want this board to hold?"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F5ED] border border-[#213D62]/20 text-xs text-[#30343B] focus:outline-none focus:border-[#213D62] resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-[#213D62]">Who can see this board?</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'private', label: 'Private', desc: 'Only you', icon: Lock },
                    { id: 'team', label: 'X Factors only', desc: 'Community Wall', icon: Users },
                    { id: 'link', label: 'Shared link', desc: 'Revocable link', icon: Link2 },
                  ].map(({ id, label, desc, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setVisibility(id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        visibility === id
                          ? 'bg-[#213D62] text-[#FFFDF7] border-[#213D62]'
                          : 'bg-[#F8F5ED] text-[#30343B] border-[#213D62]/15 hover:border-[#213D62]/40'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-1" />
                      <p className="text-xs font-bold">{label}</p>
                      <p className={`text-[10px] ${visibility === id ? 'text-[#FFFDF7]/75' : 'text-[#30343B]/60'}`}>
                        {desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={creating || !title.trim()}
                className="w-full py-3.5 rounded-2xl bg-[#6FBE4B] hover:bg-[#5ea73e] disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-[#6FBE4B]/25 flex items-center justify-center gap-2 transition-all"
              >
                {creating ? 'Opening your canvas...' : 'Open my vision board ✨'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

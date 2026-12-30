// Dreamscape — Structured Canvas Element Factories & Serialization

export const CANVAS_WIDTH = 1200
export const CANVAS_HEIGHT = 800

export function makeElementId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

export function normalizeElement(el, idx = 0) {
  return {
    id: el.id || makeElementId(),
    board_id: el.board_id,
    element_type: el.element_type || el.type || 'note',
    position_x: Number(el.position_x ?? el.x ?? 120),
    position_y: Number(el.position_y ?? el.y ?? 120),
    width: Math.max(24, Number(el.width ?? 220)),
    height: Math.max(24, Number(el.height ?? 180)),
    rotation: Number(el.rotation ?? 0),
    z_index: Number(el.z_index ?? el.zIndex ?? idx),
    content: el.content || {},
  }
}

export function sortByZ(elements) {
  return [...elements].sort((a, b) => (a.z_index ?? 0) - (b.z_index ?? 0))
}

export function reindexZ(elements) {
  return elements.map((el, idx) => ({ ...el, z_index: idx }))
}

export function createImageElement({ source, caption = '', frame = 'polaroid', boardId, zIndex = 1, x, y, storagePath = '' }) {
  return {
    id: makeElementId(),
    board_id: boardId,
    element_type: 'image',
    position_x: x ?? 180 + Math.round(Math.random() * 180),
    position_y: y ?? 140 + Math.round(Math.random() * 120),
    width: 280,
    height: 300,
    rotation: Math.round((Math.random() - 0.5) * 8),
    z_index: zIndex,
    content: {
      source,
      storagePath,
      caption,
      frame,
      opacity: 1,
      cropMode: 'cover',
    },
  }
}

export function createTextElement({
  text = 'Write your dream...',
  variant = 'heading',
  boardId,
  zIndex = 1,
  x,
  y,
  bgColor = 'transparent',
  color = '#213D62',
}) {
  const presets = {
    heading: { fontSize: 44, fontFamily: 'Fraunces', fontStyle: 'bold', width: 460, height: 90, align: 'center' },
    subheading: { fontSize: 28, fontFamily: 'Fraunces', fontStyle: 'normal', width: 400, height: 70, align: 'left' },
    quote: { fontSize: 28, fontFamily: 'Caveat', fontStyle: 'italic', width: 400, height: 110, align: 'center' },
    affirmation: { fontSize: 26, fontFamily: 'Caveat', fontStyle: 'bold', width: 360, height: 110, align: 'center' },
    note: { fontSize: 22, fontFamily: 'Patrick Hand', fontStyle: 'normal', width: 290, height: 170, align: 'left' },
    goal: { fontSize: 22, fontFamily: 'Inter', fontStyle: 'bold', width: 320, height: 110, align: 'left' },
    caption: { fontSize: 18, fontFamily: 'Patrick Hand', fontStyle: 'normal', width: 240, height: 50, align: 'center' },
  }
  const p = presets[variant] || presets.note
  const isNote = variant === 'note'

  return {
    id: makeElementId(),
    board_id: boardId,
    element_type: isNote ? 'note' : 'text',
    position_x: x ?? 260 + Math.round(Math.random() * 140),
    position_y: y ?? 180 + Math.round(Math.random() * 120),
    width: p.width,
    height: p.height,
    rotation: isNote ? Math.round((Math.random() - 0.5) * 6) : 0,
    z_index: zIndex,
    content: {
      text,
      fontSize: p.fontSize,
      fontFamily: p.fontFamily,
      fontStyle: p.fontStyle,
      color,
      align: p.align,
      bgColor: isNote ? (bgColor === 'transparent' ? '#F5E6A8' : bgColor) : bgColor,
      opacity: 1,
    },
  }
}

export function createStickerElement({ sticker, boardId, zIndex = 1, x, y }) {
  const isTape = sticker.kind === 'tape'
  return {
    id: makeElementId(),
    board_id: boardId,
    element_type: 'sticker',
    position_x: x ?? 460 + Math.round(Math.random() * 160),
    position_y: y ?? 260 + Math.round(Math.random() * 140),
    width: isTape ? 120 : 88,
    height: isTape ? 32 : 88,
    rotation: isTape ? Math.round((Math.random() - 0.5) * 24) : Math.round((Math.random() - 0.5) * 14),
    z_index: zIndex,
    content: {
      stickerId: sticker.id,
      glyph: sticker.glyph || '',
      kind: sticker.kind || 'emoji',
      color: sticker.color || '#F5E6A8',
      opacity: isTape ? 0.85 : 1,
    },
  }
}

export function createChecklistElement({
  title = 'My Goals',
  items = ['Add your first goal'],
  bgColor = '#FFFDF7',
  boardId,
  zIndex = 1,
  x,
  y,
}) {
  const normalizedItems = items.map((it) =>
    typeof it === 'string'
      ? { id: makeElementId(), text: it, done: false }
      : { id: it.id || makeElementId(), text: it.text || '', done: Boolean(it.done) }
  )
  return {
    id: makeElementId(),
    board_id: boardId,
    element_type: 'checklist',
    position_x: x ?? 200 + Math.round(Math.random() * 180),
    position_y: y ?? 150 + Math.round(Math.random() * 120),
    width: 320,
    height: Math.max(190, 86 + normalizedItems.length * 36),
    rotation: Math.round((Math.random() - 0.5) * 3),
    z_index: zIndex,
    content: {
      title,
      items: normalizedItems,
      bgColor,
      color: '#213D62',
      opacity: 1,
    },
  }
}

export function toDbElement(el, boardId) {
  return {
    id: el.id,
    board_id: boardId || el.board_id,
    element_type: el.element_type,
    content: el.content || {},
    position_x: Number(el.position_x || 0),
    position_y: Number(el.position_y || 0),
    width: Number(el.width || 200),
    height: Number(el.height || 160),
    rotation: Number(el.rotation || 0),
    z_index: Number(el.z_index || 0),
    author_name: el.author_name || '',
  }
}

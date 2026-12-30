// Dreamscape 2.0 — Magic Board Auto-Arrange (stores percentage coordinates 0–100)
import { getFormatById } from '../data/dreamscape/formats'
import { makeElementId } from './canvasSerialization'

export function autoArrangeMagicBoard({
  formatId = 'a4',
  wordOfYear = 'Brave',
  picks = [], // { title, line, firstStep, image_url, isWild }
  commitment = null, // { dream, firstStep, date }
  shuffleSeed = 0,
}) {
  const fmt = getFormatById(formatId)
  const elements = []

  // Convert percentage box to stage pixels for Konva while storing unit: 'percent'
  const toStage = (xPct, yPct, wPct, hPct) => ({
    position_x: Math.round((xPct / 100) * fmt.stageWidth),
    position_y: Math.round((yPct / 100) * fmt.stageHeight),
    width: Math.round((wPct / 100) * fmt.stageWidth),
    height: Math.round((hPct / 100) * fmt.stageHeight),
    pct: { x: xPct, y: yPct, w: wPct, h: hPct },
  })

  // 1. Word of 2027 header (placed below Phone clock safe zone)
  const headerY = fmt.id === 'phone' ? 23 : fmt.safeTopPct + 1
  const headerPos = toStage(fmt.safeMarginPct, headerY, 100 - fmt.safeMarginPct * 2, 10)
  elements.push({
    id: makeElementId(),
    element_type: 'text',
    ...headerPos,
    rotation: 0,
    z_index: 1,
    content: {
      unit: 'percent',
      pct: headerPos.pct,
      text: `${wordOfYear || '2027'} · My Year`,
      fontSize: fmt.id === 'phone' ? 26 : 36,
      fontFamily: 'Fraunces',
      fontStyle: 'bold',
      color: '#213D62',
      align: 'center',
      bgColor: 'transparent',
      opacity: 1,
    },
  })

  // 2. Grid of picked dream cards
  const usableTop = headerY + 11
  const usableBottom = 100 - fmt.safeBottomPct - (commitment?.dream ? 16 : 2)
  const usableH = Math.max(30, usableBottom - usableTop)
  const usableW = 100 - fmt.safeMarginPct * 2

  const items = picks.slice(0, fmt.id === 'phone' || fmt.id === 'social' ? 4 : 8)
  const cols = fmt.id === 'phone' ? 2 : fmt.id === 'desktop' ? 3 : items.length <= 4 ? 2 : 3
  const rows = Math.max(1, Math.ceil(items.length / cols))
  const cellW = usableW / cols
  const cellH = usableH / rows

  items.forEach((item, idx) => {
    const col = idx % cols
    const row = Math.floor(idx / cols)
    const jitter = ((idx + shuffleSeed) % 3 - 1) * 2.2
    const xPct = fmt.safeMarginPct + col * cellW + 1.5
    const yPct = usableTop + row * cellH + 1.5
    const wPct = Math.max(16, cellW - 3)
    const hPct = Math.max(16, cellH - 3)
    const pos = toStage(xPct, yPct, wPct, hPct)

    elements.push({
      id: makeElementId(),
      element_type: 'image',
      ...pos,
      rotation: jitter,
      z_index: idx + 2,
      content: {
        unit: 'percent',
        pct: pos.pct,
        source: item.image_url,
        caption: item.isWild ? `✨ ${item.title}` : item.title,
        frame: item.isWild ? 'taped' : 'polaroid',
        isWild: Boolean(item.isWild),
        opacity: 1,
      },
    })
  })

  // 3. Commitment note at bottom
  if (commitment?.dream) {
    const noteY = 100 - fmt.safeBottomPct - 14
    const notePos = toStage(fmt.safeMarginPct + 4, noteY, 92 - fmt.safeMarginPct * 2, 12)
    elements.push({
      id: makeElementId(),
      element_type: 'note',
      ...notePos,
      rotation: -0.8,
      z_index: 20,
      content: {
        unit: 'percent',
        pct: notePos.pct,
        text: `First step (${commitment.date || 'This week'}): ${commitment.firstStep || commitment.dream}`,
        fontSize: fmt.id === 'phone' ? 14 : 18,
        fontFamily: 'Patrick Hand',
        color: '#213D62',
        bgColor: '#F5E6A8',
        align: 'center',
        opacity: 1,
      },
    })
  }

  return elements
}

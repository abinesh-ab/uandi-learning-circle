// Dreamscape — Clean High-DPI PNG & PDF Export (no UI chrome)
import { jsPDF } from 'jspdf'
import { getFormatById } from '../data/dreamscape/formats'

function isMobileBrowser() {
  if (typeof navigator === 'undefined') return false
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}

function sanitizeFilename(title = 'dreamscape-board') {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 50) || 'dreamscape-board'
  )
}

function getExportDimensions(formatId) {
  const fmt = getFormatById(formatId)
  const mobile = isMobileBrowser()
  const w = mobile && fmt.mobileExportWidth ? fmt.mobileExportWidth : fmt.exportWidth
  const h = mobile && fmt.mobileExportHeight ? fmt.mobileExportHeight : fmt.exportHeight
  return { fmt, targetW: w, targetH: h }
}

export async function exportStageAsPNG(stageRef, title, formatId = 'a4') {
  const stage = stageRef?.current
  if (!stage) throw new Error('Canvas is not ready yet.')

  const { fmt, targetW } = getExportDimensions(formatId)
  const prevScale = { x: stage.scaleX(), y: stage.scaleY() }
  const prevSize = { width: stage.width(), height: stage.height() }
  const prevPos = { x: stage.x(), y: stage.y() }
  const transformers = stage.find('Transformer')
  transformers.forEach((tr) => tr.hide())

  try {
    const pixelRatio = Math.min(4, Math.max(1, targetW / fmt.stageWidth))
    stage.scale({ x: 1, y: 1 })
    stage.position({ x: 0, y: 0 })
    stage.size({ width: fmt.stageWidth, height: fmt.stageHeight })
    stage.batchDraw()

    const dataUrl = stage.toDataURL({
      pixelRatio,
      mimeType: 'image/png',
      x: 0,
      y: 0,
      width: fmt.stageWidth,
      height: fmt.stageHeight,
    })

    const link = document.createElement('a')
    link.download = `${sanitizeFilename(title)}-${fmt.id}.png`
    link.href = dataUrl
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    return true
  } finally {
    stage.scale(prevScale)
    stage.position(prevPos)
    stage.size(prevSize)
    transformers.forEach((tr) => tr.show())
    stage.batchDraw()
  }
}

export async function exportStageAsPDF(stageRef, title, formatId = 'a4') {
  const stage = stageRef?.current
  if (!stage) throw new Error('Canvas is not ready yet.')

  const { fmt, targetW, targetH } = getExportDimensions(formatId)
  const prevScale = { x: stage.scaleX(), y: stage.scaleY() }
  const prevSize = { width: stage.width(), height: stage.height() }
  const prevPos = { x: stage.x(), y: stage.y() }
  const transformers = stage.find('Transformer')
  transformers.forEach((tr) => tr.hide())

  try {
    const pixelRatio = Math.min(3, Math.max(1, targetW / fmt.stageWidth))
    stage.scale({ x: 1, y: 1 })
    stage.position({ x: 0, y: 0 })
    stage.size({ width: fmt.stageWidth, height: fmt.stageHeight })
    stage.batchDraw()

    const dataUrl = stage.toDataURL({
      pixelRatio,
      mimeType: 'image/jpeg',
      quality: 0.94,
      x: 0,
      y: 0,
      width: fmt.stageWidth,
      height: fmt.stageHeight,
    })

    const pdf = new jsPDF({
      orientation: targetW > targetH ? 'landscape' : 'portrait',
      unit: 'px',
      format: [targetW, targetH],
      hotfixes: ['px_scaling'],
    })
    pdf.addImage(dataUrl, 'JPEG', 0, 0, targetW, targetH)
    pdf.save(`${sanitizeFilename(title)}-${fmt.id}.pdf`)
    return true
  } finally {
    stage.scale(prevScale)
    stage.position(prevPos)
    stage.size(prevSize)
    transformers.forEach((tr) => tr.show())
    stage.batchDraw()
  }
}

export function captureStageThumbnail(stageRef) {
  const stage = stageRef?.current
  if (!stage) return ''
  try {
    return stage.toDataURL({
      pixelRatio: 0.35,
      mimeType: 'image/jpeg',
      quality: 0.72,
    })
  } catch {
    return ''
  }
}

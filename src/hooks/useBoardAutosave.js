import { useState, useEffect, useRef, useCallback } from 'react'
import { saveBoardElements } from '../services/visionBoardService'
import { captureStageThumbnail } from '../utils/canvasExport'

export function useBoardAutosave({ boardId, userId, elements, backgroundConfig, version, stageRef, enabled = true }) {
  const [status, setStatus] = useState('saved') // 'saved' | 'saving' | 'unsaved' | 'error' | 'local'
  const [lastSavedAt, setLastSavedAt] = useState(null)
  const timerRef = useRef(null)
  const isDirtyRef = useRef(false)
  const lastVersionRef = useRef(version)

  const performSave = useCallback(async () => {
    if (!boardId || !enabled) return
    setStatus('saving')
    try {
      const thumbnail_url = captureStageThumbnail(stageRef)
      const res = await saveBoardElements({
        boardId,
        userId,
        elements,
        background_config: backgroundConfig,
        thumbnail_url: thumbnail_url || undefined,
      })
      isDirtyRef.current = false
      setLastSavedAt(new Date())
      setStatus(res?.synced ? 'saved' : 'local')
    } catch (err) {
      console.warn('[Dreamscape Autosave]', err?.message)
      setStatus('error')
    }
  }, [boardId, userId, elements, backgroundConfig, stageRef, enabled])

  useEffect(() => {
    if (!enabled || !boardId) return
    if (version === lastVersionRef.current) return
    lastVersionRef.current = version
    isDirtyRef.current = true
    setStatus('unsaved')

    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      performSave()
    }, 1100)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [version, boardId, enabled, performSave])

  // Protect against losing unsaved changes on tab close
  useEffect(() => {
    const handler = (e) => {
      if (isDirtyRef.current) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [])

  return {
    saveStatus: status,
    lastSavedAt,
    saveNow: performSave,
  }
}

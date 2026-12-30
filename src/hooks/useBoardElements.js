import { useState, useCallback, useRef } from 'react'
import { makeElementId, reindexZ, sortByZ } from '../utils/canvasSerialization'

const MAX_HISTORY = 40

export function useBoardElements(initial = []) {
  const [elements, setElements] = useState(() => reindexZ(sortByZ(initial)))
  const [selectedId, setSelectedId] = useState(null)
  const [version, setVersion] = useState(0)

  const pastRef = useRef([])
  const futureRef = useRef([])

  const commit = useCallback((nextElements, recordHistory = true) => {
    setElements((prev) => {
      if (recordHistory) {
        pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), prev]
        futureRef.current = []
      }
      return typeof nextElements === 'function' ? nextElements(prev) : nextElements
    })
    setVersion((v) => v + 1)
  }, [])

  const hydrate = useCallback((list) => {
    pastRef.current = []
    futureRef.current = []
    setElements(reindexZ(sortByZ(list || [])))
    setSelectedId(null)
  }, [])

  const addElement = useCallback(
    (el) => {
      commit((prev) => {
        const next = [...prev, { ...el, z_index: prev.length }]
        return reindexZ(next)
      })
      setSelectedId(el.id)
    },
    [commit]
  )

  const updateElement = useCallback(
    (id, patch, recordHistory = true) => {
      commit((prev) =>
        prev.map((el) => {
          if (el.id !== id) return el
          return {
            ...el,
            ...patch,
            content: patch.content ? { ...el.content, ...patch.content } : el.content,
          }
        }),
        recordHistory
      )
    },
    [commit]
  )

  const deleteElement = useCallback(
    (id) => {
      if (!id) return
      commit((prev) => reindexZ(prev.filter((el) => el.id !== id)))
      setSelectedId((cur) => (cur === id ? null : cur))
    },
    [commit]
  )

  const duplicateElement = useCallback(
    (id) => {
      if (!id) return
      let newId = null
      commit((prev) => {
        const target = prev.find((el) => el.id === id)
        if (!target) return prev
        newId = makeElementId()
        const copy = {
          ...target,
          id: newId,
          position_x: target.position_x + 28,
          position_y: target.position_y + 28,
          z_index: prev.length,
          content: { ...target.content },
        }
        return reindexZ([...prev, copy])
      })
      if (newId) setSelectedId(newId)
    },
    [commit]
  )

  const reorderLayer = useCallback(
    (id, action) => {
      if (!id) return
      commit((prev) => {
        const sorted = sortByZ(prev)
        const idx = sorted.findIndex((el) => el.id === id)
        if (idx === -1) return prev
        const next = [...sorted]
        const [item] = next.splice(idx, 1)
        if (action === 'front') next.push(item)
        else if (action === 'back') next.unshift(item)
        else if (action === 'forward') next.splice(Math.min(idx + 1, next.length), 0, item)
        else if (action === 'backward') next.splice(Math.max(idx - 1, 0), 0, item)
        return reindexZ(next)
      })
    },
    [commit]
  )

  const undo = useCallback(() => {
    if (pastRef.current.length === 0) return
    const prevSnapshot = pastRef.current.pop()
    setElements((current) => {
      futureRef.current.push(current)
      return prevSnapshot
    })
    setVersion((v) => v + 1)
  }, [])

  const redo = useCallback(() => {
    if (futureRef.current.length === 0) return
    const nextSnapshot = futureRef.current.pop()
    setElements((current) => {
      pastRef.current.push(current)
      return nextSnapshot
    })
    setVersion((v) => v + 1)
  }, [])

  const selectedElement = elements.find((el) => el.id === selectedId) || null

  return {
    elements,
    selectedId,
    setSelectedId,
    selectedElement,
    version,
    canUndo: pastRef.current.length > 0,
    canRedo: futureRef.current.length > 0,
    hydrate,
    addElement,
    updateElement,
    deleteElement,
    duplicateElement,
    reorderLayer,
    undo,
    redo,
  }
}

import { useState, useEffect, useCallback } from 'react'
import {
  fetchMyVisionBoards,
  createVisionBoard,
  updateVisionBoardMeta,
  deleteVisionBoard,
} from '../services/visionBoardService'
import { generateShareToken, friendlyErrorMessage } from '../utils/dreamscapePermissions'

export function useVisionBoards(user) {
  const [boards, setBoards] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadBoards = useCallback(async () => {
    if (!user?.id) {
      setBoards([])
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    setError('')
    try {
      const list = await fetchMyVisionBoards(user.id)
      setBoards(list)
    } catch (err) {
      setError(friendlyErrorMessage(err, 'Could not load your boards.'))
    } finally {
      setIsLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadBoards()
  }, [loadBoards])

  const createBoard = useCallback(
    async (payload) => {
      if (!user?.id) return null
      const res = await createVisionBoard({
        ...payload,
        ownerId: user.id,
        lc_slug: user.lcSlug || 'the-x-factors',
      })
      setBoards((prev) => [res.board, ...prev.filter((b) => b.id !== res.board.id)])
      return res
    },
    [user?.id, user?.lcSlug]
  )

  const updateBoard = useCallback(
    async (boardId, updates) => {
      if (!user?.id) return null
      setBoards((prev) =>
        prev.map((b) => (b.id === boardId ? { ...b, ...updates, updated_at: new Date().toISOString() } : b))
      )
      try {
        return await updateVisionBoardMeta(boardId, user.id, updates)
      } catch (err) {
        setError(friendlyErrorMessage(err, 'Could not update board details.'))
        throw err
      }
    },
    [user?.id]
  )

  const setBoardVisibility = useCallback(
    async (boardId, visibility) => {
      const current = boards.find((b) => b.id === boardId)
      const updates = { visibility }
      if (visibility === 'link') {
        updates.share_token = current?.share_token || generateShareToken()
      } else {
        updates.share_token = null
      }
      return updateBoard(boardId, updates)
    },
    [boards, updateBoard]
  )

  const removeBoard = useCallback(
    async (boardId) => {
      if (!user?.id) return
      setBoards((prev) => prev.filter((b) => b.id !== boardId))
      try {
        await deleteVisionBoard(boardId, user.id)
      } catch (err) {
        setError(friendlyErrorMessage(err, 'Could not delete board.'))
        loadBoards()
      }
    },
    [user?.id, loadBoards]
  )

  return {
    boards,
    isLoading,
    error,
    reload: loadBoards,
    createBoard,
    updateBoard,
    setBoardVisibility,
    removeBoard,
  }
}

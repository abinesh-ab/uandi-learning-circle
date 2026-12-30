// Dreamscape — Vision Boards, Elements & Private Asset Storage Service
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { generateShareToken } from '../utils/dreamscapePermissions'
import { toDbElement, makeElementId } from '../utils/canvasSerialization'

const BOARDS_TABLE = 'vision_boards'
const ELEMENTS_TABLE = 'vision_board_elements'
const ASSETS_BUCKET = 'vision-board-assets'
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/webp']

// ── Local draft backup (prevents silent data loss on offline/unmigrated DB) ──
const LS_BOARDS = (uid) => `dreamscape_boards_${uid || 'local'}`
const LS_ELEMENTS = (boardId) => `dreamscape_elements_${boardId}`

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeLocal(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch {}
}

// ── Image Compression (Canvas API → WebP/JPEG max 1200px) ──
async function compressImageFile(file, maxDim = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objUrl)
      const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1)
      const w = Math.max(1, Math.round(img.width * ratio))
      const h = Math.max(1, Math.round(img.height * ratio))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, w, h)
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Failed to process image'))),
        file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        quality
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(objUrl)
      reject(new Error('Could not read the selected image file.'))
    }
    img.src = objUrl
  })
}

export async function uploadVisionAsset({ file, userId, boardId }) {
  if (!ALLOWED_MIME.includes(file.type)) {
    throw new Error('Please upload a PNG, JPG, or WebP image.')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image is too large. Maximum file size is 5 MB.')
  }

  const blob = await compressImageFile(file)
  const ext = file.type === 'image/png' ? 'png' : 'jpg'
  const storagePath = `${userId}/${boardId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  // Offline / local fallback → data URL
  if (!isSupabaseConfigured || !supabase || !userId || String(userId).startsWith('guest-')) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => resolve({ url: e.target.result, storagePath: '', isLocal: true })
      reader.onerror = () => reject(new Error('Failed to read image locally.'))
      reader.readAsDataURL(blob)
    })
  }

  const { error: uploadError } = await supabase.storage
    .from(ASSETS_BUCKET)
    .upload(storagePath, blob, {
      contentType: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
      upsert: false,
    })

  if (uploadError) {
    console.warn('[Dreamscape Storage] Falling back to data URL:', uploadError.message)
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => resolve({ url: e.target.result, storagePath: '', isLocal: true })
      reader.onerror = () => reject(new Error('Upload failed and local fallback failed.'))
      reader.readAsDataURL(blob)
    })
  }

  const { data: signed, error: signErr } = await supabase.storage
    .from(ASSETS_BUCKET)
    .createSignedUrl(storagePath, 60 * 60 * 24) // 24h signed URL

  if (signErr || !signed?.signedUrl) {
    throw new Error('Uploaded image, but could not generate preview link.')
  }
  return { url: signed.signedUrl, storagePath, isLocal: false }
}

export async function refreshSignedUrl(storagePath) {
  if (!isSupabaseConfigured || !supabase || !storagePath) return null
  try {
    const { data } = await supabase.storage
      .from(ASSETS_BUCKET)
      .createSignedUrl(storagePath, 60 * 60 * 24)
    return data?.signedUrl || null
  } catch {
    return null
  }
}

export async function fetchMyVisionBoards(userId) {
  if (!userId) return []
  const local = readLocal(LS_BOARDS(userId), [])

  if (!isSupabaseConfigured || !supabase || String(userId).startsWith('guest-')) {
    return local
  }

  try {
    const { data, error } = await supabase
      .from(BOARDS_TABLE)
      .select('*')
      .eq('owner_id', userId)
      .eq('board_type', 'personal')
      .order('updated_at', { ascending: false })
    if (error) throw error
    const rows = data || []
    writeLocal(LS_BOARDS(userId), rows)
    return rows
  } catch (err) {
    console.warn('[Dreamscape] fetchMyVisionBoards fallback:', err?.message)
    return local
  }
}

export async function createVisionBoard({
  ownerId,
  title,
  description = '',
  year = new Date().getFullYear() + 1,
  theme = '',
  visibility = 'private',
  background_config = { type: 'paper', color: '#F8F5ED', pattern: 'dots' },
  lc_slug = 'the-x-factors',
  initialElements = [],
}) {
  const boardId = makeElementId()
  const now = new Date().toISOString()
  const shareToken = visibility === 'link' ? generateShareToken() : null

  const board = {
    id: boardId,
    owner_id: ownerId,
    title: title.trim() || 'My Vision Board',
    description: description.trim(),
    board_type: 'personal',
    visibility,
    share_token: shareToken,
    year: Number(year) || new Date().getFullYear(),
    theme,
    status: 'active',
    thumbnail_url: '',
    canvas_width: 1200,
    canvas_height: 800,
    background_config,
    reflection: {},
    lc_slug,
    created_at: now,
    updated_at: now,
  }

  const elements = initialElements.map((el, i) => ({
    ...toDbElement({ ...el, id: el.id || makeElementId(), z_index: el.z_index ?? i }, boardId),
  }))

  // Always cache locally first so no work is ever lost
  const localBoards = readLocal(LS_BOARDS(ownerId), [])
  writeLocal(LS_BOARDS(ownerId), [board, ...localBoards])
  writeLocal(LS_ELEMENTS(boardId), elements)

  if (!isSupabaseConfigured || !supabase || String(ownerId).startsWith('guest-')) {
    return { board, elements, synced: false }
  }

  try {
    const { data: savedBoard, error } = await supabase
      .from(BOARDS_TABLE)
      .insert(board)
      .select()
      .single()
    if (error) throw error

    if (elements.length > 0) {
      const { error: elErr } = await supabase.from(ELEMENTS_TABLE).insert(elements)
      if (elErr) throw elErr
    }
    return { board: savedBoard || board, elements, synced: true }
  } catch (err) {
    console.warn('[Dreamscape] createVisionBoard using local backup:', err?.message)
    return { board, elements, synced: false, error: err }
  }
}

export async function updateVisionBoardMeta(boardId, ownerId, updates) {
  const now = new Date().toISOString()
  const patch = { ...updates, updated_at: now }

  // Update local cache
  if (ownerId) {
    const localBoards = readLocal(LS_BOARDS(ownerId), [])
    const updated = localBoards.map((b) => (b.id === boardId ? { ...b, ...patch } : b))
    writeLocal(LS_BOARDS(ownerId), updated)
  }

  if (!isSupabaseConfigured || !supabase || String(ownerId || '').startsWith('guest-')) {
    return { synced: false, patch }
  }

  const { data, error } = await supabase
    .from(BOARDS_TABLE)
    .update(patch)
    .eq('id', boardId)
    .select()
    .single()
  if (error) throw error
  return { synced: true, board: data }
}

export async function deleteVisionBoard(boardId, ownerId) {
  if (ownerId) {
    const localBoards = readLocal(LS_BOARDS(ownerId), [])
    writeLocal(LS_BOARDS(ownerId), localBoards.filter((b) => b.id !== boardId))
  }
  try { localStorage.removeItem(LS_ELEMENTS(boardId)) } catch {}

  if (!isSupabaseConfigured || !supabase || String(ownerId || '').startsWith('guest-')) {
    return { synced: false }
  }
  const { error } = await supabase.from(BOARDS_TABLE).delete().eq('id', boardId)
  if (error) throw error
  return { synced: true }
}

export async function fetchBoardElements(boardId, userId) {
  const local = readLocal(LS_ELEMENTS(boardId), [])
  if (!isSupabaseConfigured || !supabase || String(userId || '').startsWith('guest-')) {
    return local
  }
  try {
    const { data, error } = await supabase
      .from(ELEMENTS_TABLE)
      .select('*')
      .eq('board_id', boardId)
      .order('z_index', { ascending: true })
    if (error) throw error
    const rows = data || []

    // Refresh any signed storage URLs on private image elements
    const hydrated = await Promise.all(
      rows.map(async (el) => {
        if (el.element_type === 'image' && el.content?.storagePath) {
          const freshUrl = await refreshSignedUrl(el.content.storagePath)
          if (freshUrl) {
            return { ...el, content: { ...el.content, source: freshUrl } }
          }
        }
        return el
      })
    )
    writeLocal(LS_ELEMENTS(boardId), hydrated)
    return hydrated
  } catch (err) {
    console.warn('[Dreamscape] fetchBoardElements fallback:', err?.message)
    return local
  }
}

export async function saveBoardElements({ boardId, userId, elements, background_config, thumbnail_url }) {
  const dbRows = elements.map((el, i) => toDbElement({ ...el, z_index: el.z_index ?? i }, boardId))
  writeLocal(LS_ELEMENTS(boardId), dbRows)

  const boardPatch = { updated_at: new Date().toISOString() }
  if (background_config) boardPatch.background_config = background_config
  if (thumbnail_url) boardPatch.thumbnail_url = thumbnail_url

  if (userId) {
    const localBoards = readLocal(LS_BOARDS(userId), [])
    writeLocal(
      LS_BOARDS(userId),
      localBoards.map((b) => (b.id === boardId ? { ...b, ...boardPatch } : b))
    )
  }

  if (!isSupabaseConfigured || !supabase || String(userId || '').startsWith('guest-')) {
    return { synced: false }
  }

  // Upsert current elements and delete removed ones
  const { data: existing, error: fetchErr } = await supabase
    .from(ELEMENTS_TABLE)
    .select('id')
    .eq('board_id', boardId)
  if (fetchErr) throw fetchErr

  const currentIds = new Set(dbRows.map((r) => r.id))
  const toDelete = (existing || []).map((r) => r.id).filter((id) => !currentIds.has(id))

  if (toDelete.length > 0) {
    const { error: delErr } = await supabase.from(ELEMENTS_TABLE).delete().in('id', toDelete)
    if (delErr) throw delErr
  }

  if (dbRows.length > 0) {
    const { error: upsErr } = await supabase.from(ELEMENTS_TABLE).upsert(dbRows)
    if (upsErr) throw upsErr
  }

  const { error: boardErr } = await supabase.from(BOARDS_TABLE).update(boardPatch).eq('id', boardId)
  if (boardErr) throw boardErr

  return { synced: true }
}

export async function fetchSharedVisionBoard(token) {
  if (!isSupabaseConfigured || !supabase || !token) return null
  const { data, error } = await supabase.rpc('get_shared_vision_board', { p_token: token })
  if (error) throw error
  return data
}

// Dreamscape Update 01 — Open-Access Board, Password Protection & Shared LC Vision Board Service
// NO Gmail sign-in / NO account creation required.
// Protected board passwords are verified server-side via Postgres pgcrypto bcrypt RPCs.
// Local fallback uses Web Crypto SHA-256 (never stores raw passwords).

import { supabase, isSupabaseConfigured } from './supabaseClient'
import { makeElementId, toDbElement } from '../utils/canvasSerialization'

const LS_BOARDS = (lc) => `ds_open_boards_${lc}`
const LS_ELEMENTS = (boardId) => `ds_open_elements_${boardId}`
const LS_SECRETS = 'ds_open_local_hashes' // ONLY SHA-256 hex hashes for offline fallback
const LS_COLLECTIVE = (lc) => `ds_collective_board_${lc}`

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

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str || ''))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

function hasRpcError(error) {
  if (!error) return false
  const msg = String(error.message || '').toLowerCase()
  return (
    msg.includes('could not find the function') ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  )
}

// ── Image compression & privacy-aware upload ─────────────────────────────
async function compressImage(file, maxDim = 1000, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const obj = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(obj)
      const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * ratio))
      canvas.height = Math.max(1, Math.round(img.height * ratio))
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not process image'))),
        file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        quality
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(obj)
      reject(new Error('Could not read the image file.'))
    }
    img.src = obj
  })
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target.result)
    reader.onerror = () => reject(new Error('Failed to encode image.'))
    reader.readAsDataURL(blob)
  })
}

export async function uploadDreamscapeImage(file, { isProtected = false, boardId = 'shared' } = {}) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Please upload a PNG, JPG, or WebP image.')
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image is too large. Maximum size is 5 MB.')
  }

  // Protected boards NEVER upload to a public bucket!
  // Embed compressed image inside the RPC-gated board elements instead.
  const blob = await compressImage(file, isProtected ? 820 : 1100, isProtected ? 0.72 : 0.8)
  if (isProtected || !isSupabaseConfigured || !supabase) {
    return { url: await blobToDataUrl(blob), isInline: true }
  }

  const ext = file.type === 'image/png' ? 'png' : 'jpg'
  const path = `${boardId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage
    .from('dreamscape-public-assets')
    .upload(path, blob, { contentType: blob.type, upsert: false })

  if (error) {
    return { url: await blobToDataUrl(blob), isInline: true }
  }
  const { data } = supabase.storage.from('dreamscape-public-assets').getPublicUrl(path)
  return { url: data.publicUrl, isInline: false }
}

// ── 1. Board summaries for My Vision team cards ──────────────────────────
export async function listBoardSummaries(lcSlug = 'the-x-factors') {
  const local = readLocal(LS_BOARDS(lcSlug), []).map((b) => ({
    id: b.id,
    member_key: b.member_key,
    member_name: b.member_name,
    title: b.is_protected ? 'Protected Vision' : b.title,
    is_protected: Boolean(b.is_protected),
    visibility: b.is_protected ? 'protected' : 'open',
    thumbnail_url: b.is_protected ? '' : b.thumbnail_url || '',
    updated_at: b.updated_at,
    year: b.year,
  }))

  if (!isSupabaseConfigured || !supabase) return { summaries: local, cloud: false }

  try {
    const { data, error } = await supabase.rpc('list_dreamscape_board_summaries', { p_lc_slug: lcSlug })
    if (error) throw error
    return { summaries: data || [], cloud: true }
  } catch (err) {
    if (!hasRpcError(err)) console.warn('[Dreamscape] summary fallback:', err?.message)
    return { summaries: local, cloud: false }
  }
}

// ── 2. Load/unlock a personal board ──────────────────────────────────────
export async function unlockPersonalBoard(boardId, password = '', lcSlug = 'the-x-factors', editKey = '') {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('unlock_protected_vision_board', {
        p_board_id: boardId,
        p_password: password,
        p_edit_key: editKey,
      })
      if (error) throw error
      if (data?.ok) {
        return {
          ok: true,
          canEdit: data.can_edit !== false,
          board: data.board,
          elements: data.elements || [],
          cloud: true,
        }
      }
      return { ok: false, error: data?.error || 'Incorrect password', cloud: true }
    } catch (err) {
      if (!hasRpcError(err)) return { ok: false, error: err?.message || 'Could not unlock board.', cloud: true }
    }
  }

  // Local fallback verification via SHA-256
  const boards = readLocal(LS_BOARDS(lcSlug), [])
  const board = boards.find((b) => b.id === boardId)
  if (!board) return { ok: false, error: 'Board not found', cloud: false }
  if (board.is_protected) {
    const hashes = readLocal(LS_SECRETS, {})
    const provided = await sha256Hex(password)
    const editProvided = await sha256Hex(editKey)
    const viewOk = hashes[boardId] && hashes[boardId] === provided
    const editOk = hashes[`${boardId}:edit`] && hashes[`${boardId}:edit`] === editProvided
    if (!viewOk && !editOk) {
      return { ok: false, error: 'Incorrect password', cloud: false }
    }
    const elements = readLocal(LS_ELEMENTS(boardId), [])
    return { ok: true, canEdit: !board.has_edit_key || editOk, board, elements, cloud: false }
  }
  const elements = readLocal(LS_ELEMENTS(boardId), [])
  return { ok: true, canEdit: true, board, elements, cloud: false }
}

// ── 3. Save personal board (open OR bcrypt password-protected + separate edit key) ──
export async function savePersonalBoard({
  boardId,
  memberKey,
  memberName,
  lcSlug = 'the-x-factors',
  title = 'My Vision',
  format = 'a4',
  wordOfYear = '',
  lifeAreas = [],
  commitment = {},
  backgroundConfig = { type: 'paper', color: '#F8F5ED', pattern: 'dots' },
  thumbnailUrl = '',
  reflection = {},
  elements = [],
  protect = false,
  newPassword = '',
  newEditKey = '',
  currentEditKey = '',
  currentPassword = '',
}) {
  const id = boardId || makeElementId()
  const now = new Date().toISOString()
  const dbElements = elements.map((el, i) => toDbElement({ ...el, z_index: el.z_index ?? i }, id))

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('save_personal_vision_board_v2', {
        p_board_id: id,
        p_member_key: memberKey,
        p_member_name: memberName,
        p_lc_slug: lcSlug,
        p_title: title,
        p_format: format,
        p_word_of_year: wordOfYear,
        p_life_areas: lifeAreas,
        p_commitment: commitment,
        p_background_config: backgroundConfig,
        p_thumbnail_url: protect ? '' : thumbnailUrl,
        p_reflection: reflection,
        p_elements: dbElements,
        p_protect: protect,
        p_new_password: newPassword || null,
        p_new_edit_key: newEditKey || null,
        p_current_edit_key: currentEditKey || currentPassword || null,
      })
      if (error) throw error
      if (!data?.ok) {
        return { ok: false, error: data?.error || 'Could not save board.', cloud: true }
      }
      return {
        ok: true,
        boardId: data.board_id,
        isProtected: data.is_protected,
        hasEditKey: data.has_edit_key,
        visibility: data.visibility,
        cloud: true,
      }
    } catch (err) {
      if (!hasRpcError(err)) {
        return { ok: false, error: err?.message || 'Save failed. Please retry.', cloud: true }
      }
    }
  }

  // Local fallback save (never stores raw password!)
  const boards = readLocal(LS_BOARDS(lcSlug), [])
  const existing = boards.find((b) => b.id === id)
  const hashes = readLocal(LS_SECRETS, {})

  if (existing?.is_protected) {
    const check = await sha256Hex(currentPassword)
    if (hashes[id] && hashes[id] !== check) {
      return { ok: false, error: 'Current password is required to save changes.', cloud: false }
    }
  }

  if (protect) {
    if (newPassword && newPassword.length >= 4) {
      hashes[id] = await sha256Hex(newPassword)
      writeLocal(LS_SECRETS, hashes)
    } else if (!hashes[id]) {
      return { ok: false, error: 'Password must be at least 4 characters.', cloud: false }
    }
  } else {
    delete hashes[id]
    writeLocal(LS_SECRETS, hashes)
  }

  const boardRecord = {
    id,
    member_key: memberKey,
    member_name: memberName,
    lc_slug: lcSlug,
    title: title.trim() || 'My Vision',
    board_type: 'personal',
    visibility: protect ? 'protected' : 'open',
    is_protected: protect,
    background_config: backgroundConfig,
    thumbnail_url: protect ? '' : thumbnailUrl,
    reflection,
    year: new Date().getFullYear() + 1,
    created_at: existing?.created_at || now,
    updated_at: now,
  }

  writeLocal(LS_BOARDS(lcSlug), [boardRecord, ...boards.filter((b) => b.id !== id)])
  writeLocal(LS_ELEMENTS(id), dbElements)
  return { ok: true, boardId: id, isProtected: protect, visibility: boardRecord.visibility, cloud: false }
}

// ── 4. Delete personal board ─────────────────────────────────────────────
export async function deletePersonalBoard(boardId, password = '', lcSlug = 'the-x-factors') {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('delete_personal_vision_board', {
        p_board_id: boardId,
        p_password: password,
      })
      if (error) throw error
      if (!data?.ok) return { ok: false, error: data?.error || 'Incorrect password' }
      return { ok: true, cloud: true }
    } catch (err) {
      if (!hasRpcError(err)) return { ok: false, error: err?.message }
    }
  }

  const boards = readLocal(LS_BOARDS(lcSlug), [])
  const target = boards.find((b) => b.id === boardId)
  if (target?.is_protected) {
    const hashes = readLocal(LS_SECRETS, {})
    const provided = await sha256Hex(password)
    if (hashes[boardId] && hashes[boardId] !== provided) {
      return { ok: false, error: 'Incorrect password' }
    }
    delete hashes[boardId]
    writeLocal(LS_SECRETS, hashes)
  }
  writeLocal(LS_BOARDS(lcSlug), boards.filter((b) => b.id !== boardId))
  try { localStorage.removeItem(LS_ELEMENTS(boardId)) } catch {}
  return { ok: true, cloud: false }
}

// ── 5. Shared LC Vision Board (Collective Vision) ────────────────────────
export async function getOrCreateCollectiveBoard(lcSlug = 'the-x-factors') {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('get_or_create_collective_board', { p_lc_slug: lcSlug })
      if (error) throw error
      if (data?.board) {
        writeLocal(LS_COLLECTIVE(lcSlug), data)
        return { board: data.board, elements: data.elements || [], cloud: true }
      }
    } catch (err) {
      if (!hasRpcError(err)) console.warn('[Dreamscape] collective fallback:', err?.message)
    }
  }

  const cached = readLocal(LS_COLLECTIVE(lcSlug), null)
  if (cached?.board) return { board: cached.board, elements: cached.elements || [], cloud: false }

  const seed = {
    board: {
      id: `collective-${lcSlug}`,
      title: 'LC Vision Board 💙',
      description: 'One team. Many dreams. One shared vision.',
      board_type: 'collective',
      visibility: 'open',
      is_protected: false,
      lc_slug: lcSlug,
      background_config: { type: 'paper', color: '#F8F5ED', pattern: 'dots' },
      updated_at: new Date().toISOString(),
    },
    elements: [
      {
        id: makeElementId(),
        element_type: 'text',
        position_x: 280,
        position_y: 44,
        width: 640,
        height: 82,
        rotation: -0.5,
        z_index: 0,
        content: {
          text: 'One team. Many dreams. One shared vision. 💙',
          fontSize: 34,
          fontFamily: 'Fraunces',
          fontStyle: 'bold',
          color: '#213D62',
          align: 'center',
          bgColor: 'transparent',
          opacity: 1,
        },
      },
      {
        id: makeElementId(),
        element_type: 'note',
        position_x: 110,
        position_y: 190,
        width: 280,
        height: 170,
        rotation: -3,
        z_index: 1,
        content: {
          text: 'Add a dream, quote, photo, or idea for The X Factors here! ✨',
          fontSize: 22,
          fontFamily: 'Patrick Hand',
          color: '#213D62',
          bgColor: '#F5E6A8',
          align: 'left',
          opacity: 1,
        },
      },
    ],
  }
  writeLocal(LS_COLLECTIVE(lcSlug), seed)
  return { ...seed, cloud: false }
}

// Merge-safe save for shared board: upserts changed items & removes only explicitly deleted IDs
export async function syncCollectiveElements({ boardId, lcSlug, elements, deletedIds = [], backgroundConfig }) {
  const dbRows = elements.map((el, i) => toDbElement({ ...el, z_index: el.z_index ?? i }, boardId))
  const cached = readLocal(LS_COLLECTIVE(lcSlug), { board: { id: boardId }, elements: [] })
  writeLocal(LS_COLLECTIVE(lcSlug), {
    board: { ...cached.board, background_config: backgroundConfig, updated_at: new Date().toISOString() },
    elements: dbRows,
  })

  if (!isSupabaseConfigured || !supabase || String(boardId).startsWith('collective-')) {
    return { synced: false, elements: dbRows }
  }

  try {
    if (deletedIds.length > 0) {
      await supabase.from('vision_board_elements').delete().in('id', deletedIds)
    }
    if (dbRows.length > 0) {
      const { error } = await supabase.from('vision_board_elements').upsert(dbRows)
      if (error) throw error
    }
    if (backgroundConfig) {
      await supabase
        .from('vision_boards')
        .update({ background_config: backgroundConfig, updated_at: new Date().toISOString() })
        .eq('id', boardId)
    }
    // Re-fetch so we merge in any new items teammates just added!
    const { data: latest } = await supabase
      .from('vision_board_elements')
      .select('*')
      .eq('board_id', boardId)
      .order('z_index', { ascending: true })
    return { synced: true, elements: latest || dbRows }
  } catch (err) {
    console.warn('[Dreamscape] collective sync fallback:', err?.message)
    return { synced: false, elements: dbRows, error: err }
  }
}

export function subscribeToCollectiveBoard(boardId, onRemoteChange) {
  if (!isSupabaseConfigured || !supabase || !boardId || String(boardId).startsWith('collective-')) {
    return () => {}
  }
  const channel = supabase
    .channel(`collective:${boardId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'vision_board_elements', filter: `board_id=eq.${boardId}` },
      () => onRemoteChange?.()
    )
    .subscribe()
  return () => supabase.removeChannel(channel)
}

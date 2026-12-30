// Dreamscape — Permission helpers & friendly error translator
// NOTE: Real security is enforced by Supabase RLS in dreamscape_schema.sql.
// These helpers only shape the UI appropriately.

export function canEditBoard(board, user) {
  if (!board || !user) return false
  if (board.board_type === 'collective') return user.role === 'admin'
  return board.owner_id === user.id
}

export function canViewBoard(board, user) {
  if (!board) return false
  if (board.board_type === 'collective') {
    return board.status === 'active' || board.status === 'archived' || user?.role === 'admin'
  }
  if (!user) return false
  if (board.owner_id === user.id) return true
  return board.visibility === 'team'
}

export function buildShareUrl(token) {
  if (!token) return ''
  const url = new URL(window.location.href)
  url.searchParams.set('dreamscapeShare', token)
  return url.toString()
}

export function generateShareToken() {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function friendlyErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const msg = String(err?.message || err || '').toLowerCase()
  if (!msg) return fallback
  if (msg.includes('invalid login credentials')) return 'Email or password didn’t match. Please try again.'
  if (msg.includes('email not confirmed')) return 'Please check your inbox and confirm your email first.'
  if (msg.includes('user already registered')) return 'An account with this email already exists. Try signing in.'
  if (msg.includes('network') || msg.includes('failed to fetch')) return 'You appear to be offline. Your draft is safe locally.'
  if (msg.includes('row-level security') || msg.includes('permission') || msg.includes('forbidden')) {
    return 'You do not have permission for this action.'
  }
  if (msg.includes('does not exist') || msg.includes('relation') || msg.includes('schema cache')) {
    return 'Dreamscape database tables are not set up yet. Please run dreamscape_schema.sql in Supabase SQL Editor.'
  }
  if (msg.includes('file') && msg.includes('size')) return 'Image is too large. Please choose a file under 5 MB.'
  return fallback
}

// Dreamscape — Action Space Goal Service (member-keyed, open access + Supabase sync)
import { supabase, isSupabaseConfigured } from './supabaseClient'
import { makeElementId } from '../utils/canvasSerialization'

const LS_GOALS = (lc) => `ds_goals_${lc}`

function readLocal(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeLocal(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch {}
}

export async function fetchActionGoals(lcSlug = 'the-x-factors', memberKey = null) {
  const local = readLocal(LS_GOALS(lcSlug))
  const filterFn = (list) => (memberKey ? list.filter((g) => g.member_key === memberKey) : list)

  if (!isSupabaseConfigured || !supabase) return filterFn(local)

  try {
    let q = supabase.from('vision_goals').select('*').eq('lc_slug', lcSlug).order('updated_at', { ascending: false })
    if (memberKey) q = q.eq('member_key', memberKey)
    const { data, error } = await q
    if (error) throw error
    const rows = data || []
    if (!memberKey) writeLocal(LS_GOALS(lcSlug), rows)
    return rows
  } catch {
    return filterFn(local)
  }
}

export async function saveActionGoal(goal, lcSlug = 'the-x-factors') {
  const now = new Date().toISOString()
  const record = {
    id: goal.id || makeElementId(),
    member_key: goal.member_key || 'shared',
    lc_slug: lcSlug,
    board_id: goal.board_id || null,
    title: goal.title?.trim() || 'Untitled Goal',
    description: goal.description || '',
    category: goal.category || 'Learning & Growth',
    target_date: goal.target_date || '',
    progress: Number(goal.progress || 0),
    progress_target: Math.max(1, Number(goal.progress_target || 1)),
    status: goal.status || 'in_progress',
    reflection: goal.reflection || '',
    steps: Array.isArray(goal.steps) ? goal.steps : [],
    created_at: goal.created_at || now,
    updated_at: now,
  }

  const local = readLocal(LS_GOALS(lcSlug))
  writeLocal(LS_GOALS(lcSlug), [record, ...local.filter((g) => g.id !== record.id)])

  if (!isSupabaseConfigured || !supabase) return record
  try {
    const { data, error } = await supabase.from('vision_goals').upsert(record).select().single()
    if (error) throw error
    return data || record
  } catch {
    return record
  }
}

export async function deleteActionGoal(id, lcSlug = 'the-x-factors') {
  const local = readLocal(LS_GOALS(lcSlug))
  writeLocal(LS_GOALS(lcSlug), local.filter((g) => g.id !== id))
  if (!isSupabaseConfigured || !supabase) return
  try {
    await supabase.from('vision_goals').delete().eq('id', id)
  } catch {}
}

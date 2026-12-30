// Dreamscape — Supabase Auth & Profile Service
// Reuses existing supabaseClient; never creates duplicate auth systems.
import { supabase, isSupabaseConfigured } from './supabaseClient'

function getRedirectUrl() {
  if (typeof window === 'undefined') return undefined
  return `${window.location.origin}${window.location.pathname}`
}

export async function getCurrentSession() {
  if (!isSupabaseConfigured || !supabase) return null
  const { data, error } = await supabase.auth.getSession()
  if (error) return null
  return data?.session || null
}

export function onDreamscapeAuthChange(callback) {
  if (!isSupabaseConfigured || !supabase) return () => {}
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session)
  })
  return () => data?.subscription?.unsubscribe()
}

export async function signInWithEmailPassword({ email, password }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in this environment.')
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) throw error
  return data
}

export async function signUpWithEmailPassword({ email, password, displayName, lcSlug = 'the-x-factors' }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in this environment.')
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: getRedirectUrl(),
      data: {
        display_name: displayName?.trim() || email.split('@')[0],
        lc_slug: lcSlug,
      },
    },
  })
  if (error) throw error
  return data
}

export async function sendMagicLink(email) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in this environment.')
  }
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: getRedirectUrl() },
  })
  if (error) throw error
  return true
}

export async function signOutDreamscape() {
  if (!isSupabaseConfigured || !supabase) return
  await supabase.auth.signOut()
}

export async function fetchDreamscapeProfile(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return null
  try {
    const { data, error } = await supabase
      .from('dreamscape_profiles')
      .select('id, display_name, avatar_url, role, lc_slug')
      .eq('id', userId)
      .maybeSingle()
    if (error) throw error
    return data
  } catch (err) {
    console.warn('[Dreamscape] Profile fetch fallback:', err?.message)
    return null
  }
}

export async function updateDreamscapeProfile(userId, updates) {
  if (!isSupabaseConfigured || !supabase || !userId) return null
  const allowed = {
    display_name: updates.display_name,
    avatar_url: updates.avatar_url,
    lc_slug: updates.lc_slug,
  }
  Object.keys(allowed).forEach((k) => allowed[k] === undefined && delete allowed[k])
  const { data, error } = await supabase
    .from('dreamscape_profiles')
    .update(allowed)
    .eq('id', userId)
    .select()
    .single()
  if (error) throw error
  return data
}

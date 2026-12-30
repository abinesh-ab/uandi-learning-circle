import { useState, useEffect, useCallback } from 'react'
import {
  getCurrentSession,
  onDreamscapeAuthChange,
  fetchDreamscapeProfile,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  sendMagicLink,
  signOutDreamscape,
  updateDreamscapeProfile,
} from '../services/dreamscapeService'
import { isSupabaseConfigured } from '../services/supabaseClient'

const GUEST_KEY = 'dreamscape_guest_mode'

export function useDreamscapeAuth() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isGuest, setIsGuest] = useState(() => {
    try {
      return localStorage.getItem(GUEST_KEY) === '1'
    } catch {
      return false
    }
  })

  const hydrateProfile = useCallback(async (sess) => {
    if (!sess?.user) {
      setProfile(null)
      return
    }
    const p = await fetchDreamscapeProfile(sess.user.id)
    setProfile(
      p || {
        id: sess.user.id,
        display_name:
          sess.user.user_metadata?.display_name ||
          sess.user.email?.split('@')[0] ||
          'Dreamer',
        role: 'member',
        avatar_url: '',
        lc_slug: sess.user.user_metadata?.lc_slug || 'the-x-factors',
      }
    )
  }, [])

  useEffect(() => {
    let mounted = true
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    getCurrentSession()
      .then(async (sess) => {
        if (!mounted) return
        setSession(sess)
        await hydrateProfile(sess)
        setLoading(false)
      })
      .catch(() => {
        if (mounted) setLoading(false)
      })

    const unsub = onDreamscapeAuthChange(async (sess) => {
      if (!mounted) return
      setSession(sess)
      if (sess?.user) {
        setIsGuest(false)
        try { localStorage.removeItem(GUEST_KEY) } catch {}
      }
      await hydrateProfile(sess)
    })

    return () => {
      mounted = false
      unsub()
    }
  }, [hydrateProfile])

  const enterGuestMode = useCallback(() => {
    setIsGuest(true)
    try { localStorage.setItem(GUEST_KEY, '1') } catch {}
  }, [])

  const exitGuestMode = useCallback(() => {
    setIsGuest(false)
    try { localStorage.removeItem(GUEST_KEY) } catch {}
  }, [])

  const user = session?.user
    ? {
        id: session.user.id,
        email: session.user.email,
        displayName: profile?.display_name || session.user.email?.split('@')[0] || 'Dreamer',
        role: profile?.role || 'member',
        avatarUrl: profile?.avatar_url || '',
        lcSlug: profile?.lc_slug || 'the-x-factors',
        isGuest: false,
      }
    : isGuest
    ? {
        id: 'guest-local',
        email: '',
        displayName: 'Dreamer',
        role: 'member',
        avatarUrl: '',
        lcSlug: 'the-x-factors',
        isGuest: true,
      }
    : null

  return {
    session,
    user,
    profile,
    loading,
    isSupabaseConfigured,
    signIn: signInWithEmailPassword,
    signUp: signUpWithEmailPassword,
    sendMagicLink,
    signOut: async () => {
      await signOutDreamscape()
      exitGuestMode()
    },
    updateProfile: async (updates) => {
      if (!session?.user) return null
      const updated = await updateDreamscapeProfile(session.user.id, updates)
      if (updated) setProfile(updated)
      return updated
    },
    enterGuestMode,
    exitGuestMode,
  }
}

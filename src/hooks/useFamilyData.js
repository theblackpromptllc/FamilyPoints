import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

// Loads the whole family board and keeps it live. Because the dataset is tiny
// we apply realtime payloads straight into local state, so every tablet reflects
// an approved point within a second with no refresh. Crossing a daily goal or
// firing the team bonus is detected here and surfaced as a `celebration` event.
export function useFamilyData() {
  const [kids, setKids] = useState([])
  const [behaviors, setBehaviors] = useState([])
  const [rewards, setRewards] = useState([])
  const [pending, setPending] = useState([])
  const [team, setTeam] = useState(null)
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [celebration, setCelebration] = useState(null) // { type, kidName? }

  // Keep a ref of current kids so realtime handlers can diff old vs new.
  const kidsRef = useRef([])
  kidsRef.current = kids

  const fire = useCallback((event) => setCelebration({ ...event, key: Date.now() }), [])
  const clearCelebration = useCallback(() => setCelebration(null), [])

  const loadAll = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    try {
      const [k, b, r, t, s, p] = await Promise.all([
        supabase.from('kids').select('*').order('sort_order'),
        supabase.from('behaviors').select('*').order('sort_order'),
        supabase.from('rewards').select('*').order('sort_order'),
        supabase.from('team_kindness').select('*').limit(1).single(),
        supabase.from('settings').select('*').limit(1).single(),
        supabase
          .from('point_log')
          .select('*')
          .eq('status', 'pending')
          .order('created_at'),
      ])
      if (k.error) throw k.error
      setKids(k.data || [])
      setBehaviors(b.data || [])
      setRewards(r.data || [])
      setTeam(t.data || null)
      setSettings(s.data || null)
      setPending(p.data || [])
      setError(null)
    } catch (e) {
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  useEffect(() => {
    if (!isSupabaseConfigured) return

    const upsertSorted = (setter) => (row, removed = false) =>
      setter((list) => {
        const next = removed
          ? list.filter((x) => x.id !== row.id)
          : list.some((x) => x.id === row.id)
            ? list.map((x) => (x.id === row.id ? row : x))
            : [...list, row]
        return next.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      })

    const channel = supabase
      .channel('family-board')
      // Kids: apply update and detect a kid crossing their own daily goal.
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kids' }, (payload) => {
        const { eventType, new: row, old } = payload
        if (eventType === 'DELETE') {
          upsertSorted(setKids)(old, true)
          return
        }
        const prev =
          old && typeof old.daily_points === 'number'
            ? old
            : kidsRef.current.find((x) => x.id === row.id)
        upsertSorted(setKids)(row)
        if (
          prev &&
          prev.daily_points < row.daily_goal &&
          row.daily_points >= row.daily_goal
        ) {
          fire({ type: 'kid-goal', kidName: row.name })
        }
      })
      // Team kindness: detect the bonus firing for the big family celebration.
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_kindness' }, (payload) => {
        const { new: row, old } = payload
        if (!row) return
        setTeam(row)
        if (old && old.bonus_awarded_today === false && row.bonus_awarded_today === true) {
          fire({ type: 'team-bonus' })
        }
      })
      // Pending queue stays live for Parent Mode.
      .on('postgres_changes', { event: '*', schema: 'public', table: 'point_log' }, (payload) => {
        const { eventType, new: row, old } = payload
        setPending((list) => {
          if (eventType === 'INSERT') {
            return row.status === 'pending' ? [...list, row] : list
          }
          if (eventType === 'UPDATE') {
            // Leaves the queue once approved/denied.
            if (row.status !== 'pending') return list.filter((x) => x.id !== row.id)
            return list.some((x) => x.id === row.id)
              ? list.map((x) => (x.id === row.id ? row : x))
              : [...list, row]
          }
          return list.filter((x) => x.id !== (old?.id ?? row?.id))
        })
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'behaviors' }, (payload) => {
        const { eventType, new: row, old } = payload
        upsertSorted(setBehaviors)(eventType === 'DELETE' ? old : row, eventType === 'DELETE')
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rewards' }, (payload) => {
        const { eventType, new: row, old } = payload
        upsertSorted(setRewards)(eventType === 'DELETE' ? old : row, eventType === 'DELETE')
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, (payload) => {
        if (payload.new) setSettings(payload.new)
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fire])

  return {
    kids,
    behaviors,
    rewards,
    pending,
    team,
    settings,
    loading,
    error,
    celebration,
    clearCelebration,
    reload: loadAll,
  }
}

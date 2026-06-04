import { supabase } from './supabase'

// Thin wrappers around Supabase. The compound, race-sensitive operations go
// through SECURITY DEFINER RPCs defined in supabase/schema.sql so the math is
// atomic even with several tablets open at once.

// Supabase query builders and rpc() calls are thenable; await then surface errors.
async function run(builder) {
  const { data, error } = await builder
  if (error) throw error
  return data
}

// ---- Kid request flow -------------------------------------------------------
export const requestBehavior = (kid, behavior) =>
  run(
    supabase.from('point_log').insert({
      kid_id: kid.id,
      behavior_id: behavior.id,
      points: behavior.points,
      status: 'pending',
      note: behavior.label,
    }),
  )

// ---- Parent actions ---------------------------------------------------------
export const approveRequest = (logId) =>
  run(supabase.rpc('approve_request', { p_log_id: logId }))

export const denyRequest = (logId) =>
  run(supabase.rpc('deny_request', { p_log_id: logId }))

export const awardPoints = (kidId, points, note) =>
  run(supabase.rpc('award_points', { p_kid_id: kidId, p_points: points, p_note: note }))

export const bumpTeam = (amount = 1) =>
  run(supabase.rpc('bump_team_kindness', { p_amount: amount }))

export const redeemReward = (kidId, rewardId) =>
  run(supabase.rpc('redeem_reward', { p_kid_id: kidId, p_reward_id: rewardId }))

export const resetDay = () => run(supabase.rpc('reset_day'))

// ---- Behaviors CRUD ---------------------------------------------------------
export const createBehavior = (patch) => run(supabase.from('behaviors').insert(patch).select())
export const updateBehavior = (id, patch) =>
  run(supabase.from('behaviors').update(patch).eq('id', id))
export const deleteBehavior = (id) => run(supabase.from('behaviors').delete().eq('id', id))

// ---- Rewards CRUD -----------------------------------------------------------
export const createReward = (patch) => run(supabase.from('rewards').insert(patch).select())
export const updateReward = (id, patch) => run(supabase.from('rewards').update(patch).eq('id', id))
export const deleteReward = (id) => run(supabase.from('rewards').delete().eq('id', id))

// ---- Config -----------------------------------------------------------------
export const updateTeamConfig = (id, patch) =>
  run(supabase.from('team_kindness').update(patch).eq('id', id))

export const updateSettings = (id, patch) =>
  run(supabase.from('settings').update(patch).eq('id', id))

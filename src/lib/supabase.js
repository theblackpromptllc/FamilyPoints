import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config'

const url = SUPABASE_URL
const anonKey = SUPABASE_ANON_KEY

// When the env vars are missing we still want the app to render a friendly
// "not configured yet" screen instead of crashing on a null client.
export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      realtime: { params: { eventsPerSecond: 10 } },
    })
  : null

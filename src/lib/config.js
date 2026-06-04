// Supabase connection config.
//
// Values come from build-time env vars (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)
// when set — that's the recommended way and lets you change projects in Vercel
// without touching code. As a fallback we ship the project's PUBLIC keys so the
// deployed build works even if the host hasn't injected env vars.
//
// The anon/publishable key is designed to be public and is safe to commit: it is
// already visible in any shipped frontend bundle. Row Level Security in
// supabase/schema.sql governs what it can do. NEVER put the service_role key here.

const FALLBACK_URL = 'https://rjvmonjubkdwursbmiop.supabase.co'
const FALLBACK_ANON_KEY = 'sb_publishable_wMpPH_3q_183EDM4si5szw_T8wXZWJR'

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || FALLBACK_URL
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || FALLBACK_ANON_KEY

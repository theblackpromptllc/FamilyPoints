import { useState } from 'react'
import { isSupabaseConfigured } from './lib/supabase'
import { useFamilyData } from './hooks/useFamilyData'
import KidCard from './components/KidCard'
import TeamKindnessBar from './components/TeamKindnessBar'
import KidRequestModal from './components/KidRequestModal'
import RewardsStore from './components/RewardsStore'
import ParentMode from './components/ParentMode'
import Celebration from './components/Celebration'

export default function App() {
  const data = useFamilyData()
  const {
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
  } = data

  const [requestKid, setRequestKid] = useState(null)
  const [showRewards, setShowRewards] = useState(false)
  const [showParent, setShowParent] = useState(false)

  if (!isSupabaseConfigured) return <NotConfigured />
  if (loading) return <Splash text="Loading the family board…" />
  if (error) return <ErrorScreen error={error} />

  const requestKidIndex = kids.findIndex((k) => k.id === requestKid?.id)

  return (
    <div className="min-h-full bg-gradient-to-b from-orange-50 via-amber-50 to-rose-50">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pb-2 pt-5">
        <h1 className="flex items-center gap-2 text-3xl font-black text-orange-600 sm:text-4xl">
          <span>⭐</span> Family Points
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowRewards(true)}
            className="rounded-2xl bg-white px-4 py-2.5 font-extrabold text-fuchsia-600 shadow ring-1 ring-fuchsia-100 transition active:scale-95"
          >
            🎁 Rewards
          </button>
          <button
            onClick={() => setShowParent(true)}
            className="relative rounded-2xl bg-stone-800 px-4 py-2.5 font-extrabold text-white shadow transition active:scale-95"
          >
            🔐 Parent
            {pending.length > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-rose-500 px-1.5 text-xs font-black text-white ring-2 ring-white">
                {pending.length}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pb-10 pt-3">
        <TeamKindnessBar team={team} />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {kids.map((kid, i) => (
            <KidCard key={kid.id} kid={kid} index={i} onOpen={setRequestKid} />
          ))}
        </div>

        <p className="pt-2 text-center text-sm font-semibold text-stone-400">
          Tap a kid to send what they did · Grandma approves it in Parent Mode
        </p>
      </main>

      {requestKid && (
        <KidRequestModal
          kid={requestKid}
          kidIndex={requestKidIndex < 0 ? 0 : requestKidIndex}
          behaviors={behaviors}
          onClose={() => setRequestKid(null)}
        />
      )}

      {showRewards && (
        <RewardsStore
          rewards={rewards}
          kids={kids}
          parentPin={settings?.parent_pin ?? '1234'}
          onClose={() => setShowRewards(false)}
        />
      )}

      {showParent && (
        <ParentMode
          kids={kids}
          behaviors={behaviors}
          rewards={rewards}
          team={team}
          settings={settings}
          pending={pending}
          onClose={() => setShowParent(false)}
        />
      )}

      <Celebration event={celebration} onDone={clearCelebration} />
    </div>
  )
}

function Splash({ text }) {
  return (
    <div className="grid min-h-full place-items-center bg-orange-50 p-6 text-center">
      <div>
        <div className="animate-wiggle text-6xl">⭐</div>
        <p className="mt-3 text-lg font-bold text-orange-600">{text}</p>
      </div>
    </div>
  )
}

function ErrorScreen({ error }) {
  return (
    <div className="grid min-h-full place-items-center bg-rose-50 p-6 text-center">
      <div className="max-w-md">
        <div className="text-5xl">😕</div>
        <h2 className="mt-3 text-xl font-black text-rose-700">Couldn’t load the board</h2>
        <p className="mt-2 font-semibold text-stone-600">{error.message}</p>
        <p className="mt-3 text-sm text-stone-500">
          Make sure you ran <code className="rounded bg-stone-200 px-1">supabase/schema.sql</code>{' '}
          in your Supabase project and that the env vars are correct.
        </p>
      </div>
    </div>
  )
}

function NotConfigured() {
  return (
    <div className="grid min-h-full place-items-center bg-gradient-to-b from-orange-50 to-rose-50 p-6 text-center">
      <div className="max-w-lg rounded-3xl bg-white p-8 shadow-xl ring-1 ring-orange-100">
        <div className="text-6xl">⭐</div>
        <h1 className="mt-3 text-2xl font-black text-orange-600">Family Points</h1>
        <p className="mt-3 font-semibold text-stone-600">
          Almost there! This app needs your Supabase keys to connect.
        </p>
        <ol className="mx-auto mt-4 max-w-sm space-y-2 text-left text-sm font-semibold text-stone-600">
          <li>
            1. In Supabase: <b>Project Settings → API</b>
          </li>
          <li>
            2. Copy the <b>Project URL</b> and <b>anon public</b> key
          </li>
          <li>
            3. Set <code className="rounded bg-stone-100 px-1">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-stone-100 px-1">VITE_SUPABASE_ANON_KEY</code>
          </li>
          <li>4. Rebuild / redeploy</li>
        </ol>
        <p className="mt-4 text-xs text-stone-400">See the README for the full walkthrough.</p>
      </div>
    </div>
  )
}

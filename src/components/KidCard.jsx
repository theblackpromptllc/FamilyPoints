import { ProgressBar } from './ui'
import { kidTheme } from '../lib/constants'

// One kid's card on the Family Board: name, daily fill bar toward their own
// goal, and their bank total. Tapping opens that kid's request screen.
export default function KidCard({ kid, index, onOpen }) {
  const theme = kidTheme(index)
  const reached = kid.daily_points >= kid.daily_goal
  const remaining = Math.max(0, kid.daily_goal - kid.daily_points)

  return (
    <button
      onClick={() => onOpen(kid)}
      className={`relative flex w-full flex-col overflow-hidden rounded-3xl bg-gradient-to-br ${theme.card} p-5 text-left text-white shadow-xl ring-1 ring-black/5 transition active:scale-[0.98] sm:p-6`}
    >
      {reached && (
        <div className="pointer-events-none absolute right-3 top-3 animate-wiggle text-3xl">🌟</div>
      )}

      <div className="flex items-baseline justify-between">
        <h3 className="text-3xl font-black tracking-tight sm:text-4xl">{kid.name}</h3>
        <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-bold">age {kid.age}</span>
      </div>

      <div className="mt-5">
        <div className="mb-1.5 flex items-end justify-between">
          <span className="text-sm font-bold uppercase tracking-wide text-white/80">Today</span>
          <span className="text-2xl font-black tabular-nums">
            {kid.daily_points}
            <span className="text-base font-bold text-white/70"> / {kid.daily_goal}</span>
          </span>
        </div>
        <ProgressBar value={kid.daily_points} max={kid.daily_goal} className={theme.bar} height="h-7" />
        <p className="mt-1.5 text-sm font-semibold text-white/85">
          {reached ? '🎉 Goal reached!' : `${remaining} to go!`}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-2xl bg-white/15 px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-white/85">
          <span className="text-xl">🏦</span> Bank
        </span>
        <span className="text-2xl font-black tabular-nums">{kid.bank_points} pts</span>
      </div>

      <span className="mt-4 inline-flex items-center justify-center gap-1 rounded-full bg-white/90 px-4 py-2 text-base font-extrabold text-stone-700">
        Tap to earn points →
      </span>
    </button>
  )
}

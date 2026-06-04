import { ProgressBar } from './ui'

// The shared family goal across the top of the board. Styled distinctly (warm
// rose/pink gradient + heart) so it clearly reads as a whole-family goal that
// is separate from the individual daily bars.
export default function TeamKindnessBar({ team }) {
  if (!team) return null
  const reached = team.team_daily_points >= team.team_goal

  return (
    <div className="rounded-3xl bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-600 p-5 text-white shadow-xl ring-2 ring-white/40 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-xl font-black sm:text-2xl">
          <span className="text-3xl">💞</span> Team Kindness
          <span className="rounded-full bg-white/25 px-3 py-0.5 text-sm font-bold">
            whole family
          </span>
        </h2>
        <span className="text-2xl font-black tabular-nums">
          {team.team_daily_points}
          <span className="text-base font-bold text-white/80"> / {team.team_goal}</span>
        </span>
      </div>

      <div className="mt-3">
        <ProgressBar
          value={team.team_daily_points}
          max={team.team_goal}
          className="bg-gradient-to-r from-amber-200 via-yellow-100 to-white"
          height="h-8"
          shine
        />
      </div>

      <p className="mt-2 text-sm font-semibold text-white/90 sm:text-base">
        {reached
          ? `🎉 Goal reached — everyone earned +${team.bonus_per_kid} bonus points!`
          : `Fill it together and everyone gets +${team.bonus_per_kid} points!`}
      </p>
    </div>
  )
}

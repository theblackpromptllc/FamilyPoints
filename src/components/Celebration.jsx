import { useEffect, useMemo } from 'react'

const COLORS = ['#f97316', '#fbbf24', '#34d399', '#60a5fa', '#f472b6', '#a78bfa']

// Big celebratory confetti overlay. Used for the team-bonus moment (and any
// other full-screen "way to go"). Auto-dismisses.
export default function Celebration({ event, onDone }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        duration: 2.2 + Math.random() * 1.6,
        color: COLORS[i % COLORS.length],
        size: 8 + Math.random() * 10,
      })),
    [event?.key],
  )

  useEffect(() => {
    if (!event) return
    const t = setTimeout(onDone, 4200)
    return () => clearTimeout(t)
  }, [event, onDone])

  if (!event) return null

  const isTeam = event.type === 'team-bonus'
  const title = isTeam ? 'TEAM KINDNESS BONUS!' : `${event.kidName} hit the goal!`
  const subtitle = isTeam
    ? 'The whole family filled the kindness bar together! 🎉'
    : 'Way to go! ⭐'

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 block animate-confetti-fall rounded-sm"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.5,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
      <div className="absolute inset-0 grid place-items-center">
        <div
          className={`animate-pop-in rounded-[2rem] px-8 py-6 text-center shadow-2xl ${
            isTeam
              ? 'bg-gradient-to-br from-rose-500 via-pink-500 to-fuchsia-600'
              : 'bg-gradient-to-br from-amber-400 to-orange-500'
          }`}
        >
          <div className="mb-2 text-6xl">{isTeam ? '💞' : '🌟'}</div>
          <h2 className="text-shadow-soft text-3xl font-black text-white sm:text-4xl">{title}</h2>
          <p className="mt-1 text-lg font-bold text-white/90">{subtitle}</p>
        </div>
      </div>
    </div>
  )
}

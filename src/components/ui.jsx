import { useEffect } from 'react'

// Full-screen modal with a frosted backdrop. Big and touch-friendly.
export function Modal({ open, onClose, children, size = 'md' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  const widths = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-5xl' }
  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/40 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div
        className={`my-auto w-full ${widths[size]} animate-pop-in rounded-3xl bg-white shadow-2xl ring-1 ring-black/5`}
      >
        {children}
      </div>
    </div>
  )
}

export function ModalHeader({ title, emoji, onClose, theme = 'from-orange-400 to-amber-500' }) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-t-3xl bg-gradient-to-r ${theme} px-5 py-4 text-white`}
    >
      <h2 className="flex items-center gap-2 text-xl font-extrabold sm:text-2xl">
        {emoji && <span className="text-2xl">{emoji}</span>}
        {title}
      </h2>
      <button
        onClick={onClose}
        className="grid h-10 w-10 place-items-center rounded-full bg-white/20 text-2xl font-bold leading-none text-white transition active:scale-90"
        aria-label="Close"
      >
        ×
      </button>
    </div>
  )
}

// Rounded progress bar used for both the kid daily bars and the team bar.
export function ProgressBar({ value, max, className = '', height = 'h-6', shine = false }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div className={`relative w-full overflow-hidden rounded-full bg-black/15 ${height}`}>
      <div
        className={`relative h-full rounded-full transition-all duration-700 ease-out ${className}`}
        style={{ width: `${Math.max(pct, value > 0 ? 8 : 0)}%` }}
      >
        {shine && (
          <div className="absolute inset-0 animate-bar-shine rounded-full bg-[linear-gradient(110deg,transparent,rgba(255,255,255,0.6),transparent)] bg-[length:200%_100%]" />
        )}
      </div>
    </div>
  )
}

export function CategoryTag({ category, style }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ring-1 ${style.tag}`}
    >
      <span className="text-sm leading-none">{style.icon}</span>
      {category}
    </span>
  )
}

export function PrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      className={`rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-3 text-lg font-extrabold text-white shadow-lg transition active:scale-95 disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function GhostButton({ children, className = '', ...props }) {
  return (
    <button
      className={`rounded-2xl bg-white px-5 py-3 text-lg font-bold text-orange-700 shadow ring-1 ring-orange-200 transition active:scale-95 disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

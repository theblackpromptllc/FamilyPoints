import { useState } from 'react'
import { Modal, ModalHeader, CategoryTag } from './ui'
import { categoryStyle, kidTheme } from '../lib/constants'
import { requestBehavior } from '../lib/api'

// A kid taps their card -> sees the behaviors they can earn as big buttons.
// Tapping one sends a pending request ("Sent to Grandma") that awards no points
// until a grownup approves it in Parent Mode.
export default function KidRequestModal({ kid, kidIndex, behaviors, onClose }) {
  const [sent, setSent] = useState({}) // behaviorId -> true (transient)
  const [busy, setBusy] = useState(null)
  const theme = kidTheme(kidIndex)

  if (!kid) return null

  const available = behaviors.filter(
    (b) => b.active && (b.assigned_kid == null || b.assigned_kid === kid.id),
  )

  const send = async (behavior) => {
    if (busy) return
    setBusy(behavior.id)
    try {
      await requestBehavior(kid, behavior)
      setSent((s) => ({ ...s, [behavior.id]: true }))
      setTimeout(() => setSent((s) => ({ ...s, [behavior.id]: false })), 2200)
    } catch (e) {
      alert('Could not send that — try again.\n' + (e.message || ''))
    } finally {
      setBusy(null)
    }
  }

  return (
    <Modal open={!!kid} onClose={onClose} size="lg">
      <ModalHeader
        title={`${kid.name}, what did you do?`}
        emoji="✋"
        onClose={onClose}
        theme={theme.card}
      />
      <div className="max-h-[70vh] overflow-y-auto p-4 sm:p-5">
        <p className="mb-4 text-center text-base font-semibold text-stone-500">
          Tap what you did. It gets sent to Grandma to approve!
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {available.map((b) => {
            const style = categoryStyle(b.category)
            const justSent = sent[b.id]
            return (
              <button
                key={b.id}
                onClick={() => send(b)}
                disabled={busy === b.id || justSent}
                className={`relative flex flex-col gap-2 rounded-2xl bg-gradient-to-br ${style.button} p-4 text-left text-white shadow-lg transition active:scale-[0.97] disabled:opacity-90`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-lg font-extrabold leading-snug">{b.label}</span>
                  <span className="shrink-0 rounded-full bg-white/25 px-3 py-1 text-lg font-black">
                    +{b.points}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-stone-700">
                  <span>{style.icon}</span> {b.category}
                </span>
                {justSent && (
                  <div className="absolute inset-0 grid place-items-center rounded-2xl bg-black/55 text-xl font-black text-white">
                    ✅ Sent to Grandma!
                  </div>
                )}
              </button>
            )
          })}
          {available.length === 0 && (
            <p className="col-span-full py-8 text-center text-stone-400">
              No behaviors set up yet. A grownup can add some in Parent Mode.
            </p>
          )}
        </div>
      </div>
    </Modal>
  )
}

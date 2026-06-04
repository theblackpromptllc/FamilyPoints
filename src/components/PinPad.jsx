import { useState } from 'react'

// A friendly 4-digit number pad. Used to unlock Parent Mode and to confirm
// reward redemptions. `expected` is the current parent_pin from settings.
export default function PinPad({ expected, onSuccess, prompt = 'Enter Parent PIN' }) {
  const [entry, setEntry] = useState('')
  const [shake, setShake] = useState(false)

  const press = (digit) => {
    if (entry.length >= 4) return
    const next = entry + digit
    setEntry(next)
    if (next.length === 4) {
      if (next === String(expected)) {
        setTimeout(() => onSuccess(), 120)
      } else {
        setShake(true)
        setTimeout(() => {
          setShake(false)
          setEntry('')
        }, 500)
      }
    }
  }

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

  return (
    <div className="px-6 py-6 text-center">
      <p className="mb-4 text-lg font-bold text-stone-600">{prompt}</p>
      <div className={`mb-6 flex justify-center gap-3 ${shake ? 'animate-wiggle' : ''}`}>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-5 w-5 rounded-full ring-2 ring-orange-300 transition ${
              entry.length > i ? 'bg-orange-500' : 'bg-orange-100'
            }`}
          />
        ))}
      </div>
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-3">
        {keys.map((k) => (
          <button
            key={k}
            onClick={() => press(k)}
            className="h-16 rounded-2xl bg-orange-50 text-2xl font-extrabold text-orange-800 shadow-sm ring-1 ring-orange-200 transition active:scale-90"
          >
            {k}
          </button>
        ))}
        <button
          onClick={() => setEntry('')}
          className="h-16 rounded-2xl text-lg font-bold text-stone-400 transition active:scale-90"
        >
          Clear
        </button>
        <button
          onClick={() => press('0')}
          className="h-16 rounded-2xl bg-orange-50 text-2xl font-extrabold text-orange-800 shadow-sm ring-1 ring-orange-200 transition active:scale-90"
        >
          0
        </button>
        <button
          onClick={() => setEntry(entry.slice(0, -1))}
          className="h-16 rounded-2xl text-2xl font-bold text-stone-400 transition active:scale-90"
        >
          ⌫
        </button>
      </div>
    </div>
  )
}

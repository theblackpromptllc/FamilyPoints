import { useState } from 'react'
import { Modal, ModalHeader } from './ui'
import PinPad from './PinPad'
import { rewardIcon, kidTheme } from '../lib/constants'
import { redeemReward } from '../lib/api'

// Kids can browse what they're saving toward. Redeeming takes the parent PIN,
// then subtracts the cost from that kid's bank and logs a redemption.
export default function RewardsStore({ rewards, kids, parentPin, onClose }) {
  const [step, setStep] = useState('list') // list | kid | pin
  const [reward, setReward] = useState(null)
  const [kid, setKid] = useState(null)
  const [result, setResult] = useState(null) // { ok, text }

  const activeRewards = rewards.filter((r) => r.active)

  const startRedeem = (r) => {
    setReward(r)
    setResult(null)
    setStep('kid')
  }

  const pickKid = (k) => {
    setKid(k)
    setStep('pin')
  }

  const doRedeem = async () => {
    try {
      await redeemReward(kid.id, reward.id)
      setResult({ ok: true, text: `${kid.name} redeemed "${reward.label}"! 🎉` })
    } catch (e) {
      const msg = /Not enough/.test(e.message)
        ? `${kid.name} needs ${reward.cost} pts but only has ${kid.bank_points}.`
        : e.message || 'Could not redeem.'
      setResult({ ok: false, text: msg })
    }
    setStep('list')
    setReward(null)
    setKid(null)
  }

  return (
    <Modal open onClose={onClose} size="lg">
      <ModalHeader
        title="Rewards Store"
        emoji="🎁"
        onClose={onClose}
        theme="from-fuchsia-500 to-purple-600"
      />
      <div className="max-h-[72vh] overflow-y-auto p-4 sm:p-6">
        {result && (
          <div
            className={`mb-4 rounded-2xl px-4 py-3 text-center text-lg font-bold ${
              result.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}
          >
            {result.text}
          </div>
        )}

        {step === 'list' && (
          <>
            <p className="mb-4 text-center font-semibold text-stone-500">
              Save up your bank points to redeem these!
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeRewards.map((r, i) => (
                <div
                  key={r.id}
                  className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-violet-50 to-fuchsia-50 p-4 ring-1 ring-violet-100"
                >
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-3xl shadow">
                    {rewardIcon(i)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-extrabold text-stone-800">{r.label}</p>
                    <p className="text-base font-bold text-fuchsia-600">{r.cost} pts</p>
                  </div>
                  <button
                    onClick={() => startRedeem(r)}
                    className="rounded-xl bg-gradient-to-r from-fuchsia-500 to-purple-600 px-4 py-2.5 font-extrabold text-white shadow transition active:scale-95"
                  >
                    Redeem
                  </button>
                </div>
              ))}
              {activeRewards.length === 0 && (
                <p className="col-span-full py-8 text-center text-stone-400">
                  No rewards yet. Add some in Parent Mode.
                </p>
              )}
            </div>
          </>
        )}

        {step === 'kid' && (
          <div>
            <p className="mb-4 text-center text-lg font-bold text-stone-700">
              Who is redeeming “{reward.label}” ({reward.cost} pts)?
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {kids.map((k, i) => {
                const theme = kidTheme(i)
                const canAfford = k.bank_points >= reward.cost
                return (
                  <button
                    key={k.id}
                    onClick={() => pickKid(k)}
                    className={`rounded-2xl bg-gradient-to-br ${theme.card} p-4 text-white shadow-lg transition active:scale-95`}
                  >
                    <p className="text-2xl font-black">{k.name}</p>
                    <p className="mt-1 font-bold text-white/90">🏦 {k.bank_points} pts</p>
                    <p className="mt-1 text-sm font-semibold text-white/80">
                      {canAfford ? 'Can afford ✅' : 'Not enough yet'}
                    </p>
                  </button>
                )
              })}
            </div>
            <button
              onClick={() => setStep('list')}
              className="mx-auto mt-5 block font-bold text-stone-400"
            >
              ← Back
            </button>
          </div>
        )}

        {step === 'pin' && (
          <div>
            <PinPad
              expected={parentPin}
              prompt={`Parent PIN to redeem “${reward.label}” for ${kid.name}`}
              onSuccess={doRedeem}
            />
            <button
              onClick={() => setStep('kid')}
              className="mx-auto mt-1 block font-bold text-stone-400"
            >
              ← Back
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}

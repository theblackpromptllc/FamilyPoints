import { useState } from 'react'
import { Modal, ModalHeader, CategoryTag } from './ui'
import PinPad from './PinPad'
import { CATEGORY_NAMES, categoryStyle, kidTheme } from '../lib/constants'
import {
  approveRequest,
  denyRequest,
  awardPoints,
  bumpTeam,
  resetDay,
  createBehavior,
  updateBehavior,
  deleteBehavior,
  createReward,
  updateReward,
  deleteReward,
  updateTeamConfig,
  updateSettings,
} from '../lib/api'

const TABS = [
  { id: 'requests', label: 'Requests', icon: '📥' },
  { id: 'award', label: 'Award', icon: '➕' },
  { id: 'behaviors', label: 'Behaviors', icon: '⭐' },
  { id: 'rewards', label: 'Rewards', icon: '🎁' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
]

export default function ParentMode({ kids, behaviors, rewards, team, settings, pending, onClose }) {
  const [unlocked, setUnlocked] = useState(false)
  const [tab, setTab] = useState('requests')

  const kidById = Object.fromEntries(kids.map((k) => [k.id, k]))
  const kidIndex = Object.fromEntries(kids.map((k, i) => [k.id, i]))

  return (
    <Modal open onClose={onClose} size="xl">
      <ModalHeader
        title="Parent Mode"
        emoji="🔐"
        onClose={onClose}
        theme="from-stone-700 to-stone-900"
      />

      {!unlocked ? (
        <PinPad expected={settings?.parent_pin ?? '1234'} onSuccess={() => setUnlocked(true)} />
      ) : (
        <div>
          <div className="flex gap-1 overflow-x-auto border-b border-stone-100 px-3 pt-3">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-t-xl px-4 py-2.5 text-base font-bold transition ${
                  tab === t.id
                    ? 'bg-orange-100 text-orange-700'
                    : 'text-stone-400 hover:text-stone-600'
                }`}
              >
                <span>{t.icon}</span>
                {t.label}
                {t.id === 'requests' && pending.length > 0 && (
                  <span className="ml-1 grid h-6 min-w-6 place-items-center rounded-full bg-rose-500 px-1.5 text-xs font-black text-white">
                    {pending.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="max-h-[68vh] overflow-y-auto p-4 sm:p-5">
            {tab === 'requests' && (
              <RequestsTab pending={pending} kidById={kidById} kidIndex={kidIndex} />
            )}
            {tab === 'award' && <AwardTab kids={kids} team={team} />}
            {tab === 'behaviors' && <BehaviorsTab behaviors={behaviors} kids={kids} />}
            {tab === 'rewards' && <RewardsTab rewards={rewards} />}
            {tab === 'settings' && <SettingsTab team={team} settings={settings} />}
          </div>
        </div>
      )}
    </Modal>
  )
}

// ---------------------------------------------------------------------------
function RequestsTab({ pending, kidById, kidIndex }) {
  const [busy, setBusy] = useState(null)

  const act = async (fn, id) => {
    setBusy(id)
    try {
      await fn(id)
    } catch (e) {
      alert(e.message || 'Action failed')
    } finally {
      setBusy(null)
    }
  }

  if (pending.length === 0) {
    return (
      <div className="py-12 text-center">
        <div className="text-5xl">✅</div>
        <p className="mt-3 text-lg font-bold text-stone-500">All caught up — no pending requests!</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {pending.map((p) => {
        const kid = kidById[p.kid_id]
        const theme = kidTheme(kidIndex[p.kid_id] ?? 0)
        return (
          <div
            key={p.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl bg-stone-50 p-3 ring-1 ring-stone-100"
          >
            <span
              className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br ${theme.card} text-lg font-black text-white`}
            >
              {kid?.name?.[0] ?? '?'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-extrabold text-stone-800">
                {kid?.name ?? 'Unknown'} <span className="text-orange-600">+{p.points}</span>
              </p>
              <p className="truncate text-sm font-semibold text-stone-500">{p.note}</p>
            </div>
            <div className="flex gap-2">
              <button
                disabled={busy === p.id}
                onClick={() => act(approveRequest, p.id)}
                className="rounded-xl bg-emerald-500 px-4 py-2.5 font-extrabold text-white shadow transition active:scale-95 disabled:opacity-50"
              >
                ✓ Approve
              </button>
              <button
                disabled={busy === p.id}
                onClick={() => act(denyRequest, p.id)}
                className="rounded-xl bg-white px-4 py-2.5 font-bold text-rose-600 ring-1 ring-rose-200 transition active:scale-95 disabled:opacity-50"
              >
                Deny
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
function AwardTab({ kids, team }) {
  const [teamBusy, setTeamBusy] = useState(false)

  const quick = async (kidId, amount) => {
    try {
      await awardPoints(kidId, amount, amount > 0 ? 'Bonus from Grandma' : 'Adjustment')
    } catch (e) {
      alert(e.message)
    }
  }

  const teamPlus = async () => {
    setTeamBusy(true)
    try {
      await bumpTeam(1)
    } catch (e) {
      alert(e.message)
    } finally {
      setTeamBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-rose-500 to-fuchsia-600 p-4 text-white shadow">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-lg font-black">💞 Team Kindness</p>
            <p className="text-sm font-semibold text-white/85">
              {team ? `${team.team_daily_points} / ${team.team_goal}` : ''} — caught the group being
              kind?
            </p>
          </div>
          <button
            onClick={teamPlus}
            disabled={teamBusy}
            className="rounded-xl bg-white px-5 py-3 text-lg font-black text-fuchsia-700 shadow transition active:scale-95 disabled:opacity-50"
          >
            Team +1
          </button>
        </div>
      </div>

      {kids.map((k, i) => (
        <KidAwardRow key={k.id} kid={k} index={i} quick={quick} />
      ))}
    </div>
  )
}

function KidAwardRow({ kid, index, quick }) {
  const theme = kidTheme(index)
  const [custom, setCustom] = useState('')
  const [note, setNote] = useState('')

  const giveCustom = async (sign) => {
    const n = parseInt(custom, 10)
    if (!n || n <= 0) return
    await quick(kid.id, sign * n, note)
    setCustom('')
    setNote('')
  }

  return (
    <div className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-100">
      <div className="flex items-center justify-between">
        <p className={`text-xl font-black ${theme.accent}`}>{kid.name}</p>
        <p className="text-sm font-bold text-stone-500">
          Today {kid.daily_points}/{kid.daily_goal} · 🏦 {kid.bank_points}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {[1, 2, 3, 5].map((n) => (
          <button
            key={n}
            onClick={() => quick(kid.id, n, 'Bonus from Grandma')}
            className="rounded-xl bg-emerald-500 px-4 py-2 font-extrabold text-white shadow-sm transition active:scale-95"
          >
            +{n}
          </button>
        ))}
        {[1, 2].map((n) => (
          <button
            key={`m${n}`}
            onClick={() => quick(kid.id, -n, 'Adjustment')}
            className="rounded-xl bg-white px-4 py-2 font-bold text-rose-600 ring-1 ring-rose-200 transition active:scale-95"
          >
            −{n}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="#"
          className="w-20 rounded-xl border border-stone-200 px-3 py-2 font-bold"
        />
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="note (optional)"
          className="min-w-0 flex-1 rounded-xl border border-stone-200 px-3 py-2"
        />
        <button
          onClick={() => giveCustom(1)}
          className="rounded-xl bg-emerald-600 px-3 py-2 font-bold text-white active:scale-95"
        >
          Add
        </button>
        <button
          onClick={() => giveCustom(-1)}
          className="rounded-xl bg-rose-500 px-3 py-2 font-bold text-white active:scale-95"
        >
          Remove
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
const blankBehavior = {
  label: '',
  points: 2,
  category: 'Responsibility',
  assigned_kid: '',
  team_kindness: false,
  active: true,
}

function BehaviorsTab({ behaviors, kids }) {
  const [editing, setEditing] = useState(null) // behavior object or {…blank}
  const kidName = (id) => kids.find((k) => k.id === id)?.name

  const save = async () => {
    const patch = {
      label: editing.label.trim(),
      points: parseInt(editing.points, 10) || 0,
      category: editing.category,
      assigned_kid: editing.assigned_kid || null,
      team_kindness: !!editing.team_kindness,
      active: !!editing.active,
    }
    if (!patch.label) return alert('Give the behavior a name.')
    try {
      if (editing.id) await updateBehavior(editing.id, patch)
      else await createBehavior(patch)
      setEditing(null)
    } catch (e) {
      alert(e.message)
    }
  }

  const remove = async (id) => {
    if (!confirm('Remove this behavior?')) return
    try {
      await deleteBehavior(id)
    } catch (e) {
      alert(e.message)
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="font-bold text-stone-500">{behaviors.length} behaviors</p>
        <button
          onClick={() => setEditing({ ...blankBehavior })}
          className="rounded-xl bg-orange-500 px-4 py-2 font-extrabold text-white shadow active:scale-95"
        >
          + Add behavior
        </button>
      </div>

      <div className="space-y-2">
        {behaviors.map((b) => {
          const style = categoryStyle(b.category)
          return (
            <div
              key={b.id}
              className={`flex flex-wrap items-center gap-2 rounded-2xl p-3 ring-1 ring-stone-100 ${
                b.active ? 'bg-white' : 'bg-stone-100 opacity-60'
              }`}
            >
              <span className="shrink-0 rounded-lg bg-orange-100 px-2 py-1 font-black text-orange-700">
                +{b.points}
              </span>
              <span className="min-w-0 flex-1 font-bold text-stone-800">{b.label}</span>
              <CategoryTag category={b.category} style={style} />
              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-600">
                {b.assigned_kid ? kidName(b.assigned_kid) : 'All kids'}
              </span>
              {b.team_kindness && (
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                  💞 team
                </span>
              )}
              <button
                onClick={() => setEditing({ ...b, assigned_kid: b.assigned_kid || '' })}
                className="rounded-lg bg-stone-100 px-3 py-1.5 font-bold text-stone-600 active:scale-95"
              >
                Edit
              </button>
              <button
                onClick={() => remove(b.id)}
                className="rounded-lg px-3 py-1.5 font-bold text-rose-500 active:scale-95"
              >
                Delete
              </button>
            </div>
          )
        })}
      </div>

      {editing && (
        <Modal open onClose={() => setEditing(null)} size="sm">
          <ModalHeader
            title={editing.id ? 'Edit behavior' : 'New behavior'}
            emoji="⭐"
            onClose={() => setEditing(null)}
          />
          <div className="space-y-3 p-5">
            <Field label="What did they do?">
              <input
                value={editing.label}
                onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-lg"
                placeholder="e.g. Helped clear the table"
              />
            </Field>
            <div className="flex gap-3">
              <Field label="Points" className="w-28">
                <input
                  type="number"
                  value={editing.points}
                  onChange={(e) => setEditing({ ...editing, points: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-lg"
                />
              </Field>
              <Field label="Category" className="flex-1">
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-lg"
                >
                  {CATEGORY_NAMES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Who can earn it?">
              <select
                value={editing.assigned_kid}
                onChange={(e) => setEditing({ ...editing, assigned_kid: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-lg"
              >
                <option value="">All kids</option>
                {kids.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name} only
                  </option>
                ))}
              </select>
            </Field>
            <label className="flex items-center gap-3 rounded-xl bg-rose-50 px-3 py-2.5 font-bold text-rose-700">
              <input
                type="checkbox"
                checked={editing.team_kindness}
                onChange={(e) => setEditing({ ...editing, team_kindness: e.target.checked })}
                className="h-5 w-5 accent-rose-500"
              />
              💞 Counts toward the Team Kindness bar
            </label>
            <label className="flex items-center gap-3 px-1 font-bold text-stone-600">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="h-5 w-5 accent-orange-500"
              />
              Active (shown to kids)
            </label>
            <button
              onClick={save}
              className="w-full rounded-2xl bg-orange-500 py-3 text-lg font-extrabold text-white shadow active:scale-95"
            >
              Save behavior
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
function RewardsTab({ rewards }) {
  const [editing, setEditing] = useState(null)

  const save = async () => {
    const patch = {
      label: editing.label.trim(),
      cost: parseInt(editing.cost, 10) || 0,
      active: !!editing.active,
    }
    if (!patch.label) return alert('Give the reward a name.')
    try {
      if (editing.id) await updateReward(editing.id, patch)
      else await createReward(patch)
      setEditing(null)
    } catch (e) {
      alert(e.message)
    }
  }

  const remove = async (id) => {
    if (!confirm('Remove this reward?')) return
    try {
      await deleteReward(id)
    } catch (e) {
      alert(e.message)
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="font-bold text-stone-500">{rewards.length} rewards</p>
        <button
          onClick={() => setEditing({ label: '', cost: 10, active: true })}
          className="rounded-xl bg-fuchsia-500 px-4 py-2 font-extrabold text-white shadow active:scale-95"
        >
          + Add reward
        </button>
      </div>
      <div className="space-y-2">
        {rewards.map((r) => (
          <div
            key={r.id}
            className={`flex items-center gap-2 rounded-2xl p-3 ring-1 ring-stone-100 ${
              r.active ? 'bg-white' : 'bg-stone-100 opacity-60'
            }`}
          >
            <span className="shrink-0 rounded-lg bg-fuchsia-100 px-2 py-1 font-black text-fuchsia-700">
              {r.cost}
            </span>
            <span className="min-w-0 flex-1 font-bold text-stone-800">{r.label}</span>
            <button
              onClick={() => setEditing({ ...r })}
              className="rounded-lg bg-stone-100 px-3 py-1.5 font-bold text-stone-600 active:scale-95"
            >
              Edit
            </button>
            <button
              onClick={() => remove(r.id)}
              className="rounded-lg px-3 py-1.5 font-bold text-rose-500 active:scale-95"
            >
              Delete
            </button>
          </div>
        ))}
      </div>

      {editing && (
        <Modal open onClose={() => setEditing(null)} size="sm">
          <ModalHeader
            title={editing.id ? 'Edit reward' : 'New reward'}
            emoji="🎁"
            onClose={() => setEditing(null)}
            theme="from-fuchsia-500 to-purple-600"
          />
          <div className="space-y-3 p-5">
            <Field label="Reward">
              <input
                value={editing.label}
                onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-lg"
                placeholder="e.g. Movie night pick"
              />
            </Field>
            <Field label="Cost (points)">
              <input
                type="number"
                value={editing.cost}
                onChange={(e) => setEditing({ ...editing, cost: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-lg"
              />
            </Field>
            <label className="flex items-center gap-3 px-1 font-bold text-stone-600">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="h-5 w-5 accent-fuchsia-500"
              />
              Active (shown in store)
            </label>
            <button
              onClick={save}
              className="w-full rounded-2xl bg-fuchsia-500 py-3 text-lg font-extrabold text-white shadow active:scale-95"
            >
              Save reward
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
function SettingsTab({ team, settings }) {
  const [goal, setGoal] = useState(team?.team_goal ?? 10)
  const [bonus, setBonus] = useState(team?.bonus_per_kid ?? 5)
  const [pin, setPin] = useState('')
  const [resetTime, setResetTime] = useState(settings?.daily_reset_time?.slice(0, 5) ?? '06:00')
  const [saved, setSaved] = useState('')

  const flash = (msg) => {
    setSaved(msg)
    setTimeout(() => setSaved(''), 2000)
  }

  const saveTeam = async () => {
    try {
      await updateTeamConfig(team.id, {
        team_goal: parseInt(goal, 10) || 1,
        bonus_per_kid: parseInt(bonus, 10) || 0,
      })
      flash('Team settings saved ✅')
    } catch (e) {
      alert(e.message)
    }
  }

  const savePin = async () => {
    if (!/^\d{4}$/.test(pin)) return alert('PIN must be exactly 4 digits.')
    try {
      await updateSettings(settings.id, { parent_pin: pin })
      setPin('')
      flash('PIN changed ✅')
    } catch (e) {
      alert(e.message)
    }
  }

  const saveResetTime = async () => {
    try {
      await updateSettings(settings.id, { daily_reset_time: resetTime })
      flash('Reset time saved ✅')
    } catch (e) {
      alert(e.message)
    }
  }

  const doReset = async () => {
    if (!confirm('Reset today? Daily bars and the team bar go to 0. Banks are kept.')) return
    try {
      await resetDay()
      flash('Day reset ✅')
    } catch (e) {
      alert(e.message)
    }
  }

  return (
    <div className="space-y-5">
      {saved && (
        <div className="rounded-xl bg-emerald-100 px-4 py-2 text-center font-bold text-emerald-800">
          {saved}
        </div>
      )}

      <section className="rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-100">
        <h3 className="mb-3 font-black text-rose-700">💞 Team Kindness</h3>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Goal" className="w-28">
            <input
              type="number"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-lg"
            />
          </Field>
          <Field label="Bonus per kid" className="w-36">
            <input
              type="number"
              value={bonus}
              onChange={(e) => setBonus(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-lg"
            />
          </Field>
          <button
            onClick={saveTeam}
            className="rounded-xl bg-rose-500 px-5 py-2.5 font-extrabold text-white shadow active:scale-95"
          >
            Save
          </button>
        </div>
      </section>

      <section className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-100">
        <h3 className="mb-3 font-black text-stone-700">🔑 Change PIN</h3>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="New 4-digit PIN" className="w-44">
            <input
              type="tel"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-lg tracking-[0.5em]"
              placeholder="••••"
            />
          </Field>
          <button
            onClick={savePin}
            className="rounded-xl bg-stone-700 px-5 py-2.5 font-extrabold text-white shadow active:scale-95"
          >
            Update PIN
          </button>
        </div>
      </section>

      <section className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-100">
        <h3 className="mb-3 font-black text-stone-700">🕖 New Day</h3>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Daily reset time" className="w-40">
            <input
              type="time"
              value={resetTime}
              onChange={(e) => setResetTime(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-lg"
            />
          </Field>
          <button
            onClick={saveResetTime}
            className="rounded-xl bg-stone-200 px-4 py-2.5 font-bold text-stone-700 active:scale-95"
          >
            Save time
          </button>
        </div>
        <p className="mt-3 text-sm font-semibold text-stone-500">
          Daily points reset each morning. You can also reset now:
        </p>
        <button
          onClick={doReset}
          className="mt-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-white shadow active:scale-95"
        >
          ↻ Reset day now
        </button>
      </section>
    </div>
  )
}

function Field({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-bold text-stone-500">{label}</span>
      {children}
    </label>
  )
}

import { useMemo, useState, type FormEvent } from 'react'
import {
  Calendar,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react'
import { goalsApi } from '../api'
import { PageHeader } from '../components/Layout'
import {
  Async,
  Card,
  Empty,
  Field,
  Modal,
  Skeleton,
  useToast,
} from '../components/ui'
import { useApi } from '../hooks/useApi'
import type { SavingsGoal } from '../types'
import {
  AMOUNT_ERROR,
  formatDate,
  formatINR,
  formatPercent,
  isValidAmount,
  num,
} from '../utils/format'

type Mode =
  | { kind: 'form'; goal?: SavingsGoal }
  | { kind: 'contribute'; goal: SavingsGoal }
  | { kind: 'delete'; goal: SavingsGoal }
  | null

export default function Goals() {
  const list = useApi(goalsApi.list, [])
  const [mode, setMode] = useState<Mode>(null)
  const toast = useToast()

  const done = (msg: string) => {
    setMode(null)
    toast(msg)
    list.reload()
  }

  const stats = useMemo(() => {
    const items = list.data ?? []
    const totalTarget = items.reduce((s, g) => s + num(g.target_amount), 0)
    const totalSaved = items.reduce((s, g) => s + num(g.current_amount), 0)
    const completed = items.filter(
      (g) => num(g.current_amount) >= num(g.target_amount),
    ).length
    return {
      totalTarget,
      totalSaved,
      pct: totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0,
      completed,
      count: items.length,
    }
  }, [list.data])

  const addBtn = (
    <button
      className="btn-primary text-xs"
      onClick={() => setMode({ kind: 'form' })}
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      New goal
    </button>
  )

  return (
    <>
      <PageHeader
        title="Savings Goals"
        subtitle="Set financial milestones and track contributions toward each target."
        action={addBtn}
      />

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="card-surface p-5">
            <p className="text-xs font-medium text-slate-500">Total saved</p>
            <p className="mt-2 font-display text-2xl font-bold text-gain-dark">
              {formatINR(stats.totalSaved)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatPercent(stats.pct)} of all targets
            </p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-medium text-slate-500">Total targets</p>
            <p className="mt-2 font-display text-2xl font-bold text-ink">
              {formatINR(stats.totalTarget)}
            </p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-medium text-slate-500">Goals achieved</p>
            <p className="mt-2 font-display text-2xl font-bold text-ink">
              {stats.completed} / {stats.count}
            </p>
          </div>
        </div>

        <Card title="Your goals" subtitle="Contribute funds anytime to update progress.">
          <Async state={list} skeleton={<Skeleton className="h-40" />}>
            {(goals) => {
              if (!goals.length) {
                return (
                  <Empty
                    icon={<Target className="h-5 w-5" aria-hidden="true" />}
                    title="No savings goals yet"
                    text="Create a goal like an emergency fund, vacation, or laptop upgrade to start tracking progress."
                    action={addBtn}
                  />
                )
              }
              return (
                <div className="grid gap-4 md:grid-cols-2">
                  {goals.map((g) => {
                    const target = num(g.target_amount)
                    const current = num(g.current_amount)
                    const pct = target > 0 ? (current / target) * 100 : 0
                    const remaining = Math.max(0, target - current)
                    const achieved = current >= target && target > 0

                    return (
                      <div
                        key={g.id}
                        className="flex flex-col rounded-xl border border-slate-200/80 bg-slate-50/40 p-5 transition-all hover:border-slate-300 hover:bg-white"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-semibold text-ink">{g.name}</h3>
                              {achieved && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-gain-soft px-2 py-0.5 text-[11px] font-semibold text-gain-dark">
                                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                  Reached
                                </span>
                              )}
                            </div>
                            {g.target_date && (
                              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
                                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                                Target: {formatDate(g.target_date)}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Edit ${g.name}`}
                              onClick={() => setMode({ kind: 'form', goal: g })}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${g.name}`}
                              onClick={() => setMode({ kind: 'delete', goal: g })}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-loss-soft hover:text-loss"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {g.notes && (
                          <p className="mt-2 text-xs text-slate-500">{g.notes}</p>
                        )}

                        <div className="mt-4">
                          <div className="mb-1.5 flex items-center justify-between text-xs">
                            <span className="font-semibold text-ink">
                              {formatINR(g.current_amount)} / {formatINR(g.target_amount)}
                            </span>
                            <span className="font-semibold text-gain-dark">
                              {Math.min(100, pct).toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-slate-200/70">
                            <div
                              className="h-2.5 rounded-full bg-gain transition-all duration-300"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                          <span className="text-xs text-slate-500">
                            {achieved
                              ? 'Goal completed!'
                              : `${formatINR(remaining)} left to save`}
                          </span>
                          <button
                            type="button"
                            className="btn-ghost min-h-[34px] px-3 text-xs"
                            onClick={() => setMode({ kind: 'contribute', goal: g })}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add funds
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            }}
          </Async>
        </Card>
      </div>

      {mode?.kind === 'form' && (
        <GoalForm
          goal={mode.goal}
          onClose={() => setMode(null)}
          onSaved={() => done(mode.goal ? 'Goal updated' : 'Goal created')}
        />
      )}
      {mode?.kind === 'contribute' && (
        <ContributeModal
          goal={mode.goal}
          onClose={() => setMode(null)}
          onSaved={() => done('Contribution added')}
        />
      )}
      {mode?.kind === 'delete' && (
        <ConfirmDeleteGoal
          goal={mode.goal}
          onClose={() => setMode(null)}
          onDeleted={() => done('Goal deleted')}
        />
      )}
    </>
  )
}

function GoalForm({
  goal,
  onClose,
  onSaved,
}: {
  goal?: SavingsGoal
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(goal?.name ?? '')
  const [target, setTarget] = useState(goal ? String(goal.target_amount) : '')
  const [current, setCurrent] = useState(goal ? String(goal.current_amount) : '0')
  const [targetDate, setTargetDate] = useState(goal?.target_date ?? '')
  const [notes, setNotes] = useState(goal?.notes ?? '')
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [serverErr, setServerErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v: Record<string, string> = {}
    if (!name.trim()) v.name = 'Goal name is required.'
    if (!isValidAmount(target)) v.target = AMOUNT_ERROR
    if (current.trim() !== '' && (isNaN(Number(current)) || Number(current) < 0))
      v.current = 'Enter a non-negative amount.'
    setErrs(v)
    if (Object.keys(v).length) return

    const body = {
      name: name.trim(),
      target_amount: target.trim(),
      current_amount: current.trim() || '0',
      target_date: targetDate || null,
      notes: notes.trim() || null,
    }
    setBusy(true)
    setServerErr(null)
    try {
      if (goal) await goalsApi.update(goal.id, body)
      else await goalsApi.create(body)
      onSaved()
    } catch (err) {
      setServerErr((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal title={goal ? 'Edit savings goal' : 'Create savings goal'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverErr && (
          <p role="alert" className="rounded-xl bg-loss-soft p-3 text-sm text-loss">
            {serverErr}
          </p>
        )}
        <Field label="Goal name" error={errs.name}>
          <input
            className="input"
            maxLength={120}
            placeholder="e.g. Emergency Fund"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Target amount (₹)" error={errs.target}>
          <input
            className="input"
            type="number"
            step="0.01"
            min="0"
            placeholder="100000.00"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
        </Field>
        <Field label="Current saved amount (₹)" error={errs.current}>
          <input
            className="input"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </Field>
        <Field label="Target date (optional)">
          <input
            className="input"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </Field>
        <Field label="Notes (optional)">
          <input
            className="input"
            maxLength={500}
            placeholder="Optional milestone note…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
        <div className="flex gap-2.5 pt-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary flex-1" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? 'Saving…' : goal ? 'Update goal' : 'Create goal'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ContributeModal({
  goal,
  onClose,
  onSaved,
}: {
  goal: SavingsGoal
  onClose: () => void
  onSaved: () => void
}) {
  const [amount, setAmount] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isValidAmount(amount)) {
      setErr(AMOUNT_ERROR)
      return
    }
    setBusy(true)
    setErr(null)
    try {
      await goalsApi.contribute(goal.id, amount.trim())
      onSaved()
    } catch (error) {
      setErr((error as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Add funds"
      subtitle={`Contributing to ${goal.name}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {err && (
          <p role="alert" className="rounded-xl bg-loss-soft p-3 text-sm text-loss">
            {err}
          </p>
        )}
        <p className="text-xs text-slate-500">
          Currently saved:{' '}
          <strong className="text-ink">{formatINR(goal.current_amount)}</strong> of{' '}
          {formatINR(goal.target_amount)}
        </p>
        <Field label="Contribution amount (₹)">
          <input
            className="input"
            type="number"
            step="0.01"
            min="0"
            placeholder="5000.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
          />
        </Field>
        <div className="flex gap-2.5 pt-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary flex-1" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? 'Adding…' : 'Add funds'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ConfirmDeleteGoal({
  goal,
  onClose,
  onDeleted,
}: {
  goal: SavingsGoal
  onClose: () => void
  onDeleted: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const go = async () => {
    setBusy(true)
    try {
      await goalsApi.remove(goal.id)
      onDeleted()
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <Modal title="Delete savings goal?" onClose={onClose}>
      <p className="text-sm text-slate-600">
        <strong className="text-ink">{goal.name}</strong> will be permanently removed.
      </p>
      {err && (
        <p role="alert" className="mt-3 rounded-xl bg-loss-soft p-3 text-sm text-loss">
          {err}
        </p>
      )}
      <div className="mt-5 flex gap-2.5">
        <button className="btn-ghost flex-1" onClick={onClose}>
          Cancel
        </button>
        <button className="btn-danger flex-1" disabled={busy} onClick={go}>
          {busy ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </Modal>
  )
}

import { useMemo, useState, type FormEvent } from 'react'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { analyticsApi, budgetsApi } from '../api'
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
import { BudgetAlertBanner } from '../components/widgets'
import { useApi } from '../hooks/useApi'
import type { Budget } from '../types'
import {
  AMOUNT_ERROR,
  currentMonth,
  formatINR,
  formatMonth,
  formatPercent,
  isValidAmount,
  num,
} from '../utils/format'

type Mode = { kind: 'form'; b?: Budget } | { kind: 'delete'; b: Budget } | null

export default function Budgets() {
  const [month, setMonth] = useState(currentMonth())
  const list = useApi(budgetsApi.list, [])
  const bva = useApi(() => analyticsApi.budgetVsActual(month), [month])
  const [mode, setMode] = useState<Mode>(null)
  const toast = useToast()

  const done = (m: string) => {
    setMode(null)
    toast(m)
    list.reload()
    bva.reload()
  }

  const bvaByCategory = useMemo(() => {
    const map = new Map<
      string,
      { spent: number; remaining: number; pct: number }
    >()
    for (const item of bva.data ?? []) {
      map.set(item.category, {
        spent: num(item.spent),
        remaining: num(item.remaining),
        pct: num(item.percentage_used),
      })
    }
    return map
  }, [bva.data])

  const monthlyTotals = useMemo(() => {
    const rows = (list.data ?? []).filter((b) => b.month.slice(0, 7) === month)
    const budgeted = rows.reduce((s, b) => s + num(b.amount), 0)
    const spent = (bva.data ?? []).reduce((s, i) => s + num(i.spent), 0)
    return {
      budgeted,
      spent,
      remaining: budgeted - spent,
      pct: budgeted > 0 ? (spent / budgeted) * 100 : 0,
    }
  }, [list.data, bva.data, month])

  const addBtn = (
    <button
      className="btn-primary text-xs"
      onClick={() => setMode({ kind: 'form' })}
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      Create budget
    </button>
  )

  return (
    <>
      <PageHeader
        title="Budgets"
        subtitle={`Set monthly spending limits and track utilization for ${formatMonth(month)}.`}
        action={
          <>
            <input
              aria-label="Select budget month"
              type="month"
              className="input w-auto"
              value={month}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
            />
            {addBtn}
          </>
        }
      />

      <div className="space-y-5">
        {bva.data && <BudgetAlertBanner data={bva.data} />}

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="card-surface p-5">
            <p className="text-xs font-medium text-slate-500">Total budgeted</p>
            <p className="mt-2 font-display text-2xl font-bold text-ink">
              {formatINR(monthlyTotals.budgeted)}
            </p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-medium text-slate-500">Total spent</p>
            <p className="mt-2 font-display text-2xl font-bold text-loss-dark">
              {formatINR(monthlyTotals.spent)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatPercent(monthlyTotals.pct)} of monthly budget
            </p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-medium text-slate-500">
              {monthlyTotals.remaining < 0 ? 'Over budget by' : 'Remaining'}
            </p>
            <p
              className={`mt-2 font-display text-2xl font-bold ${
                monthlyTotals.remaining < 0 ? 'text-loss-dark' : 'text-gain-dark'
              }`}
            >
              {formatINR(Math.abs(monthlyTotals.remaining))}
            </p>
          </div>
        </div>

        {/* Unified Budget Cards */}
        <Card
          title={`Category budgets · ${formatMonth(month)}`}
          subtitle="Spending progress is calculated live from your recorded expenses."
        >
          <Async state={list} skeleton={<Skeleton className="h-40" />}>
            {(all) => {
              const rows = all.filter((b) => b.month.slice(0, 7) === month)
              if (!rows.length) {
                return (
                  <Empty
                    title={`No budgets for ${formatMonth(month)}`}
                    text="Create a category budget to receive warnings before you overspend."
                    action={addBtn}
                  />
                )
              }
              return (
                <div className="grid gap-4 md:grid-cols-2">
                  {rows.map((b) => {
                    const stat = bvaByCategory.get(b.category) ?? {
                      spent: 0,
                      remaining: num(b.amount),
                      pct: 0,
                    }
                    const over = stat.pct > 100
                    const warn = !over && stat.pct >= 80
                    return (
                      <div
                        key={b.id}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 transition-all hover:border-slate-300 hover:bg-white"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-semibold text-ink">
                                {b.category}
                              </h3>
                              {over && (
                                <span className="rounded-full bg-loss-soft px-2 py-0.5 text-[11px] font-semibold text-loss-dark">
                                  Exceeded
                                </span>
                              )}
                              {warn && (
                                <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                  Near limit
                                </span>
                              )}
                              {!over && !warn && (
                                <span className="rounded-full bg-gain-soft px-2 py-0.5 text-[11px] font-semibold text-gain-dark">
                                  On track
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              <strong className="text-ink">
                                {formatINR(stat.spent)}
                              </strong>{' '}
                              spent of {formatINR(b.amount)}
                            </p>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Edit ${b.category} budget`}
                              onClick={() => setMode({ kind: 'form', b })}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${b.category} budget`}
                              onClick={() => setMode({ kind: 'delete', b })}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-loss-soft hover:text-loss"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div
                          className="mt-3.5 h-2.5 overflow-hidden rounded-full bg-slate-200/70"
                          role="progressbar"
                          aria-valuenow={Math.round(stat.pct)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${b.category} budget progress`}
                        >
                          <div
                            className={`h-2.5 rounded-full transition-all duration-300 ${
                              over
                                ? 'bg-loss'
                                : warn
                                  ? 'bg-amber-500'
                                  : 'bg-gain'
                            }`}
                            style={{ width: `${Math.min(stat.pct, 100)}%` }}
                          />
                        </div>

                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-600">
                            {formatPercent(stat.pct)} used
                          </span>
                          <span
                            className={
                              over
                                ? 'font-semibold text-loss-dark'
                                : 'font-medium text-slate-600'
                            }
                          >
                            {over
                              ? `Over by ${formatINR(Math.abs(stat.remaining))}`
                              : `${formatINR(stat.remaining)} remaining`}
                          </span>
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
        <BudgetForm
          b={mode.b}
          defaultMonth={month}
          onClose={() => setMode(null)}
          onSaved={() => done(mode.b ? 'Budget updated' : 'Budget created')}
        />
      )}
      {mode?.kind === 'delete' && (
        <ConfirmDelete
          b={mode.b}
          onClose={() => setMode(null)}
          onDeleted={() => done('Budget deleted')}
        />
      )}
    </>
  )
}

function BudgetForm({
  b,
  defaultMonth,
  onClose,
  onSaved,
}: {
  b?: Budget
  defaultMonth: string
  onClose: () => void
  onSaved: () => void
}) {
  const [category, setCategory] = useState(b?.category ?? '')
  const [amount, setAmount] = useState(b ? String(b.amount) : '')
  const [month, setMonth] = useState(b?.month.slice(0, 7) ?? defaultMonth)
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [serverErr, setServerErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v: Record<string, string> = {}
    if (!category.trim()) v.category = 'Category is required.'
    if (!isValidAmount(amount)) v.amount = AMOUNT_ERROR
    if (!month) v.month = 'Pick a month.'
    setErrs(v)
    if (Object.keys(v).length) return
    const body = { category: category.trim(), amount: amount.trim(), month }
    setBusy(true)
    setServerErr(null)
    try {
      if (b) await budgetsApi.update(b.id, body)
      else await budgetsApi.create(body)
      onSaved()
    } catch (err) {
      setServerErr((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={b ? 'Edit budget' : 'Create budget'}
      subtitle="Limit spending for a specific category and month."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverErr && (
          <p
            role="alert"
            className="rounded-xl bg-loss-soft p-3 text-sm text-loss"
          >
            {serverErr}
          </p>
        )}
        <Field label="Category" error={errs.category}>
          <input
            className="input"
            maxLength={100}
            placeholder="e.g. Dining, Groceries, Transport"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </Field>
        <Field label="Monthly limit (₹)" error={errs.amount}>
          <input
            className="input"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Month" error={errs.month}>
          <input
            className="input"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </Field>
        <div className="flex gap-2.5 pt-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary flex-1" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? 'Saving…' : b ? 'Update' : 'Create budget'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ConfirmDelete({
  b,
  onClose,
  onDeleted,
}: {
  b: Budget
  onClose: () => void
  onDeleted: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const go = async () => {
    setBusy(true)
    try {
      await budgetsApi.remove(b.id)
      onDeleted()
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <Modal title="Delete budget?" onClose={onClose}>
      <p className="text-sm text-slate-600">
        The <strong className="text-ink">{b.category}</strong> budget for{' '}
        {formatMonth(b.month)} will be permanently removed.
      </p>
      {err && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-loss-soft p-3 text-sm text-loss"
        >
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

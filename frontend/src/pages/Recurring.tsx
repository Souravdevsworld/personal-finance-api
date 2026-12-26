import { useState, type FormEvent } from 'react'
import {
  CalendarClock,
  Loader2,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react'
import { recurringApi } from '../api'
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
import { Amount, TypeBadge } from '../components/widgets'
import { useApi } from '../hooks/useApi'
import type {
  RecurringFrequency,
  RecurringTransaction,
  TransactionType,
} from '../types'
import {
  AMOUNT_ERROR,
  formatDate,
  formatFrequency,
  formatINR,
  isValidAmount,
  today,
} from '../utils/format'

type Mode =
  | { kind: 'form'; item?: RecurringTransaction }
  | { kind: 'delete'; item: RecurringTransaction }
  | null

export default function Recurring() {
  const list = useApi(recurringApi.list, [])
  const [mode, setMode] = useState<Mode>(null)
  const [postingId, setPostingId] = useState<number | null>(null)
  const toast = useToast()

  const done = (msg: string) => {
    setMode(null)
    toast(msg)
    list.reload()
  }

  const postNow = async (item: RecurringTransaction) => {
    setPostingId(item.id)
    try {
      await recurringApi.postNow(item.id)
      toast(`Posted "${item.category}" and advanced next due date`)
      list.reload()
    } catch (e) {
      toast((e as Error).message, 'err')
    } finally {
      setPostingId(null)
    }
  }

  const addBtn = (
    <button
      className="btn-primary text-xs"
      onClick={() => setMode({ kind: 'form' })}
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      New recurring
    </button>
  )

  return (
    <>
      <PageHeader
        title="Recurring Transactions"
        subtitle="Manage subscriptions, rent, salary, and scheduled bills with one-click posting."
        action={addBtn}
      />

      <Card
        title="Scheduled rules"
        subtitle="Click “Post now” to record a transaction and automatically advance its next due date."
      >
        <Async state={list} skeleton={<Skeleton className="h-40" />}>
          {(items) => {
            if (!items.length) {
              return (
                <Empty
                  icon={<Repeat className="h-5 w-5" aria-hidden="true" />}
                  title="No recurring transactions yet"
                  text="Add monthly rent, subscriptions, or salary so you can record them in a single click."
                  action={addBtn}
                />
              )
            }

            return (
              <div className="space-y-3">
                {items.map((item) => {
                  const isDue = item.next_due_date <= today()
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 transition-all hover:border-slate-300 hover:bg-white sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-ink">{item.category}</p>
                          <TypeBadge type={item.transaction_type} />
                          <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {formatFrequency(item.frequency)}
                          </span>
                          {!item.is_active && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                              Paused
                            </span>
                          )}
                          {item.is_active && isDue && (
                            <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              Due
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="mt-1 text-xs text-slate-500">
                            {item.description}
                          </p>
                        )}
                        <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500">
                          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                          Next due: <strong className="text-ink">{formatDate(item.next_due_date)}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <Amount t={item} />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={postingId === item.id || !item.is_active}
                            onClick={() => postNow(item)}
                            className="btn-ghost min-h-[34px] px-3 text-xs"
                          >
                            {postingId === item.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Play className="h-3.5 w-3.5 text-gain" aria-hidden="true" />
                            )}
                            Post now
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit ${item.category}`}
                            onClick={() => setMode({ kind: 'form', item })}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.category}`}
                            onClick={() => setMode({ kind: 'delete', item })}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-loss-soft hover:text-loss"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          }}
        </Async>
      </Card>

      {mode?.kind === 'form' && (
        <RecurringForm
          item={mode.item}
          onClose={() => setMode(null)}
          onSaved={() =>
            done(
              mode.item
                ? 'Recurring rule updated'
                : 'Recurring rule created',
            )
          }
        />
      )}
      {mode?.kind === 'delete' && (
        <ConfirmDeleteRecurring
          item={mode.item}
          onClose={() => setMode(null)}
          onDeleted={() => done('Recurring rule deleted')}
        />
      )}
    </>
  )
}

function RecurringForm({
  item,
  onClose,
  onSaved,
}: {
  item?: RecurringTransaction
  onClose: () => void
  onSaved: () => void
}) {
  const [type, setType] = useState<TransactionType>(
    item?.transaction_type ?? 'expense',
  )
  const [amount, setAmount] = useState(item ? String(item.amount) : '')
  const [category, setCategory] = useState(item?.category ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [frequency, setFrequency] = useState<RecurringFrequency>(
    item?.frequency ?? 'monthly',
  )
  const [nextDue, setNextDue] = useState(item?.next_due_date ?? today())
  const [isActive, setIsActive] = useState(item?.is_active ?? true)
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [serverErr, setServerErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v: Record<string, string> = {}
    if (!isValidAmount(amount)) v.amount = AMOUNT_ERROR
    if (!category.trim()) v.category = 'Category is required.'
    if (!nextDue) v.nextDue = 'Pick a next due date.'
    setErrs(v)
    if (Object.keys(v).length) return

    const body = {
      amount: amount.trim(),
      transaction_type: type,
      category: category.trim(),
      description: description.trim() || null,
      frequency,
      next_due_date: nextDue,
      is_active: isActive,
    }
    setBusy(true)
    setServerErr(null)
    try {
      if (item) await recurringApi.update(item.id, body)
      else await recurringApi.create(body)
      onSaved()
    } catch (err) {
      setServerErr((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={item ? 'Edit recurring rule' : 'Create recurring rule'}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverErr && (
          <p role="alert" className="rounded-xl bg-loss-soft p-3 text-sm text-loss">
            {serverErr}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          {(['expense', 'income'] as TransactionType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`rounded-lg py-2 text-sm font-semibold capitalize transition-all ${
                type === t
                  ? t === 'income'
                    ? 'bg-gain text-white shadow-sm'
                    : 'bg-navy-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-ink'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <Field label="Amount (₹)" error={errs.amount}>
          <input
            className="input"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Category" error={errs.category}>
          <input
            className="input"
            maxLength={100}
            placeholder="e.g. Rent, Salary, Netflix"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Frequency">
            <select
              className="input"
              value={frequency}
              onChange={(e) =>
                setFrequency(e.target.value as RecurringFrequency)
              }
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </Field>
          <Field label="Next due date" error={errs.nextDue}>
            <input
              className="input"
              type="date"
              value={nextDue}
              onChange={(e) => setNextDue(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Description (optional)">
          <input
            className="input"
            maxLength={500}
            placeholder="Optional description…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-gain focus:ring-gain"
          />
          Active schedule
        </label>
        <div className="flex gap-2.5 pt-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary flex-1" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? 'Saving…' : item ? 'Update' : 'Create rule'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ConfirmDeleteRecurring({
  item,
  onClose,
  onDeleted,
}: {
  item: RecurringTransaction
  onClose: () => void
  onDeleted: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const go = async () => {
    setBusy(true)
    try {
      await recurringApi.remove(item.id)
      onDeleted()
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <Modal title="Delete recurring rule?" onClose={onClose}>
      <p className="text-sm text-slate-600">
        <strong className="text-ink">{item.category}</strong> ({formatINR(item.amount)},{' '}
        {item.frequency}) will be removed. Already-posted transactions remain intact.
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

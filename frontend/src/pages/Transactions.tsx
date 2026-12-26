import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowUpDown,
  Download,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { transactionsApi } from '../api'
import { PageHeader } from '../components/Layout'
import { Amount, TypeBadge } from '../components/widgets'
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
import type { Transaction, TransactionInput, TransactionType } from '../types'
import {
  AMOUNT_ERROR,
  formatDate,
  formatINR,
  isValidAmount,
  num,
  today,
} from '../utils/format'

type Mode =
  | { kind: 'form'; tx?: Transaction }
  | { kind: 'delete'; tx: Transaction }
  | null

type SortKey = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'

export default function Transactions() {
  const [searchParams, setSearchParams] = useSearchParams()
  const list = useApi(transactionsApi.list, [])
  const [mode, setMode] = useState<Mode>(() =>
    searchParams.get('new') === '1' ? { kind: 'form' } : null,
  )
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sort, setSort] = useState<SortKey>('date_desc')
  const [exporting, setExporting] = useState(false)
  const toast = useToast()

  const closeModal = () => {
    setMode(null)
    if (searchParams.has('new')) {
      searchParams.delete('new')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const done = (msg: string) => {
    closeModal()
    toast(msg)
    list.reload()
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await transactionsApi.exportCsv()
      toast('Transactions exported to CSV')
    } catch (e) {
      toast((e as Error).message, 'err')
    } finally {
      setExporting(false)
    }
  }

  const categories = useMemo(() => {
    const set = new Set((list.data ?? []).map((t) => t.category))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [list.data])

  const hasFilters =
    search.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    dateFrom !== '' ||
    dateTo !== ''

  const clearFilters = () => {
    setSearch('')
    setTypeFilter('all')
    setCategoryFilter('all')
    setDateFrom('')
    setDateTo('')
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const items = (list.data ?? []).filter((t) => {
      if (typeFilter !== 'all' && t.transaction_type !== typeFilter) return false
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false
      if (dateFrom && t.transaction_date < dateFrom) return false
      if (dateTo && t.transaction_date > dateTo) return false
      if (q) {
        const hay = `${t.category} ${t.description ?? ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return [...items].sort((a, b) => {
      if (sort === 'date_desc')
        return b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
      if (sort === 'date_asc')
        return a.transaction_date.localeCompare(b.transaction_date) || a.id - b.id
      if (sort === 'amount_desc') return num(b.amount) - num(a.amount)
      return num(a.amount) - num(b.amount)
    })
  }, [list.data, search, typeFilter, categoryFilter, dateFrom, dateTo, sort])

  const totals = useMemo(() => {
    let income = 0
    let expense = 0
    for (const t of filtered) {
      if (t.transaction_type === 'income') income += num(t.amount)
      else expense += num(t.amount)
    }
    return { income, expense, net: income - expense }
  }, [filtered])

  const addBtn = (
    <button
      className="btn-primary text-xs"
      onClick={() => setMode({ kind: 'form' })}
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      Add transaction
    </button>
  )

  return (
    <>
      <PageHeader
        title="Transactions"
        subtitle="Search, filter, sort, export, and manage every record."
        action={
          <>
            <button
              className="btn-ghost text-xs"
              onClick={handleExport}
              disabled={exporting || !(list.data?.length)}
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              Export CSV
            </button>
            {addBtn}
          </>
        }
      />

      <div className="space-y-4">
        {/* Filters Card */}
        <Card className="p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative sm:col-span-2 lg:col-span-4">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search transactions"
                placeholder="Search category or description…"
                className="input pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="Filter by type"
              className="input lg:col-span-2"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'all' | TransactionType)
              }
            >
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>

            <select
              aria-label="Filter by category"
              className="input lg:col-span-2"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <input
              type="date"
              aria-label="From date"
              className="input lg:col-span-2"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />

            <input
              type="date"
              aria-label="To date"
              className="input lg:col-span-2"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-500">
              <span>
                Showing <strong className="text-ink">{filtered.length}</strong>{' '}
                record{filtered.length === 1 ? '' : 's'}
              </span>
              {filtered.length > 0 && (
                <>
                  <span>
                    In:{' '}
                    <strong className="text-gain-dark">
                      {formatINR(totals.income)}
                    </strong>
                  </span>
                  <span>
                    Out:{' '}
                    <strong className="text-loss-dark">
                      {formatINR(totals.expense)}
                    </strong>
                  </span>
                  <span>
                    Net:{' '}
                    <strong className="text-ink">
                      {formatINR(totals.net)}
                    </strong>
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear
                </button>
              )}
              <div className="flex items-center gap-1.5">
                <ArrowUpDown
                  className="h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <select
                  aria-label="Sort transactions"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-ink focus:border-gain focus:outline-none"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                >
                  <option value="date_desc">Newest first</option>
                  <option value="date_asc">Oldest first</option>
                  <option value="amount_desc">Highest amount</option>
                  <option value="amount_asc">Lowest amount</option>
                </select>
              </div>
            </div>
          </div>
        </Card>

        {/* Results Card */}
        <Card className="p-0 sm:p-0 overflow-hidden">
          <div className="p-4 sm:p-6">
            <Async
              state={list}
              skeleton={
                <div className="space-y-2.5">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-12" />
                  ))}
                </div>
              }
              empty={(d) =>
                d.length === 0 ? (
                  <Empty
                    title="No transactions yet"
                    text="Log your first income or expense to start tracking your cash flow."
                    action={addBtn}
                  />
                ) : filtered.length === 0 ? (
                  <Empty
                    title="No matching transactions"
                    text="Try adjusting your search query or filters."
                    action={
                      <button
                        className="btn-ghost text-xs"
                        onClick={clearFilters}
                      >
                        Clear filters
                      </button>
                    }
                  />
                ) : null
              }
            >
              {() => (
                <>
                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[660px] text-left text-sm">
                      <thead className="border-b border-slate-100 text-xs font-medium uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="py-3 font-medium">Date</th>
                          <th className="py-3 font-medium">Category</th>
                          <th className="py-3 font-medium">Type</th>
                          <th className="py-3 font-medium">Description</th>
                          <th className="py-3 text-right font-medium">Amount</th>
                          <th className="py-3 text-right font-medium">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filtered.map((t) => (
                          <tr
                            key={t.id}
                            className="transition-colors hover:bg-slate-50/80"
                          >
                            <td className="whitespace-nowrap py-3 text-slate-600">
                              {formatDate(t.transaction_date)}
                            </td>
                            <td className="py-3 font-semibold text-ink">
                              {t.category}
                            </td>
                            <td className="py-3">
                              <TypeBadge type={t.transaction_type} />
                            </td>
                            <td className="max-w-[240px] truncate py-3 text-slate-500">
                              {t.description || '—'}
                            </td>
                            <td className="py-3 text-right">
                              <Amount t={t} />
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Edit ${t.category}`}
                                  onClick={() => setMode({ kind: 'form', tx: t })}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink"
                                >
                                  <Pencil
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${t.category}`}
                                  onClick={() =>
                                    setMode({ kind: 'delete', tx: t })
                                  }
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-loss-soft hover:text-loss"
                                >
                                  <Trash2
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card List */}
                  <ul className="divide-y divide-slate-100 md:hidden">
                    {filtered.map((t) => (
                      <li key={t.id} className="py-3.5 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-ink">
                              {t.category}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {formatDate(t.transaction_date)}
                              {t.description ? ` · ${t.description}` : ''}
                            </p>
                            <div className="mt-2">
                              <TypeBadge type={t.transaction_type} />
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <Amount t={t} />
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Edit ${t.category}`}
                                onClick={() => setMode({ kind: 'form', tx: t })}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${t.category}`}
                                onClick={() => setMode({ kind: 'delete', tx: t })}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-loss hover:bg-loss-soft"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Async>
          </div>
        </Card>
      </div>

      {mode?.kind === 'form' && (
        <TxForm
          tx={mode.tx}
          existingCategories={categories}
          onClose={closeModal}
          onSaved={() =>
            done(mode.tx ? 'Transaction updated' : 'Transaction added')
          }
        />
      )}
      {mode?.kind === 'delete' && (
        <ConfirmDelete
          tx={mode.tx}
          onClose={closeModal}
          onDeleted={() => done('Transaction deleted')}
        />
      )}
    </>
  )
}

function TxForm({
  tx,
  existingCategories,
  onClose,
  onSaved,
}: {
  tx?: Transaction
  existingCategories: string[]
  onClose: () => void
  onSaved: () => void
}) {
  const [amount, setAmount] = useState(tx ? String(tx.amount) : '')
  const [type, setType] = useState<TransactionType>(
    tx?.transaction_type ?? 'expense',
  )
  const [category, setCategory] = useState(tx?.category ?? '')
  const [description, setDescription] = useState(tx?.description ?? '')
  const [date, setDate] = useState(tx?.transaction_date.slice(0, 10) ?? today())
  const [errs, setErrs] = useState<Record<string, string>>({})
  const [serverErr, setServerErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v: Record<string, string> = {}
    if (!isValidAmount(amount)) v.amount = AMOUNT_ERROR
    if (category.trim().length > 100)
      v.category = 'Category must be 100 characters or fewer.'
    if (!category.trim()) v.category = 'Category is required.'
    if (!date) v.date = 'Pick a date.'
    setErrs(v)
    if (Object.keys(v).length) return
    const body: TransactionInput = {
      amount: amount.trim(),
      transaction_type: type,
      category: category.trim(),
      description: description.trim() || null,
      transaction_date: date,
    }
    setBusy(true)
    setServerErr(null)
    try {
      if (tx) await transactionsApi.update(tx.id, body)
      else await transactionsApi.create(body)
      onSaved()
    } catch (err) {
      setServerErr((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={tx ? 'Edit transaction' : 'Add transaction'}
      subtitle="Record an income or expense entry in your ledger."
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
            inputMode="decimal"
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
            list="category-suggestions"
            maxLength={100}
            placeholder="e.g. Groceries, Rent, Salary"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <datalist id="category-suggestions">
            {existingCategories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Date" error={errs.date}>
          <input
            className="input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label="Description (optional)">
          <input
            className="input"
            maxLength={500}
            placeholder="Add a note…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <div className="flex gap-2.5 pt-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary flex-1" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? 'Saving…' : tx ? 'Update' : 'Add transaction'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ConfirmDelete({
  tx,
  onClose,
  onDeleted,
}: {
  tx: Transaction
  onClose: () => void
  onDeleted: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const go = async () => {
    setBusy(true)
    try {
      await transactionsApi.remove(tx.id)
      onDeleted()
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <Modal title="Delete transaction?" onClose={onClose}>
      <p className="text-sm text-slate-600">
        <strong className="text-ink">{tx.category}</strong> ·{' '}
        {formatINR(tx.amount)} on {formatDate(tx.transaction_date)} will be
        permanently removed.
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

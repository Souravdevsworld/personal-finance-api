import { useState } from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Percent,
  Receipt,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import type {
  BudgetVsActual,
  CategoryExpense,
  MonthlyTrend,
  SavingsRate,
  Summary,
  Transaction,
} from '../types'
import {
  formatDate,
  formatINR,
  formatINRCompact,
  formatMonthShort,
  formatPercent,
  num,
} from '../utils/format'
import { Empty } from './ui'

export const PALETTE = [
  '#059669',
  '#0f172a',
  '#2563eb',
  '#d97706',
  '#0891b2',
  '#dc2626',
  '#4f46e5',
  '#64748b',
]

export const TypeBadge = ({ type }: { type: Transaction['transaction_type'] }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
      type === 'income'
        ? 'bg-gain-soft text-gain-dark'
        : 'bg-loss-soft text-loss-dark'
    }`}
  >
    {type === 'income' ? (
      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
    ) : (
      <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
    )}
    {type === 'income' ? 'Income' : 'Expense'}
  </span>
)

export const Amount = ({
  t,
}: {
  t: Pick<Transaction, 'amount' | 'transaction_type'>
}) => (
  <span
    className={`font-semibold whitespace-nowrap ${
      t.transaction_type === 'income' ? 'text-gain-dark' : 'text-loss-dark'
    }`}
  >
    {t.transaction_type === 'income' ? '+' : '−'}
    {formatINR(t.amount)}
  </span>
)

export function SummaryCards({
  s,
  rate,
}: {
  s: Summary
  rate: SavingsRate | null
}) {
  const balance = num(s.balance)
  const items = [
    {
      label: 'Total balance',
      value: formatINR(s.balance),
      icon: Wallet,
      iconBg: 'bg-navy-900 text-emerald-400',
      valueTone: balance >= 0 ? 'text-ink' : 'text-loss',
      featured: true,
    },
    {
      label: 'Total income',
      value: formatINR(s.total_income),
      icon: TrendingUp,
      iconBg: 'bg-gain-soft text-gain',
      valueTone: 'text-gain-dark',
    },
    {
      label: 'Total expenses',
      value: formatINR(s.total_expenses),
      icon: TrendingDown,
      iconBg: 'bg-loss-soft text-loss',
      valueTone: 'text-loss-dark',
    },
    {
      label: 'Savings rate',
      value: rate ? formatPercent(rate.savings_rate) : '—',
      icon: Percent,
      iconBg: 'bg-slate-100 text-navy-800',
      valueTone:
        rate && num(rate.savings_rate) < 0 ? 'text-loss-dark' : 'text-ink',
    },
    {
      label: 'Transactions',
      value: String(s.transaction_count),
      icon: Receipt,
      iconBg: 'bg-slate-100 text-slate-600',
      valueTone: 'text-ink',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <div
            key={item.label}
            className={`card-surface p-4 transition-shadow duration-150 hover:shadow-md sm:p-5 ${
              item.featured ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className={`mt-3 truncate font-display text-xl font-bold tracking-tight sm:text-[22px] ${item.valueTone}`}
              title={item.value}
            >
              {item.value}
            </p>
          </div>
        )
      })}
    </div>
  )
}

export function BudgetAlertBanner({ data }: { data: BudgetVsActual[] }) {
  const alerts = data.filter((b) => num(b.percentage_used) >= 80)
  if (!alerts.length) return null
  const overCount = alerts.filter((b) => num(b.percentage_used) > 100).length

  return (
    <div
      role="status"
      className={`flex flex-wrap items-start gap-3 rounded-2xl border p-4 text-sm ${
        overCount > 0
          ? 'border-loss/25 bg-loss-soft text-loss-dark'
          : 'border-amber-200 bg-warn-soft text-amber-900'
      }`}
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {overCount > 0
            ? `${overCount} budget${overCount > 1 ? 's' : ''} exceeded this month`
            : `${alerts.length} budget${alerts.length > 1 ? 's' : ''} approaching limit`}
        </p>
        <p className="mt-0.5 text-xs opacity-90">
          {alerts
            .map(
              (a) =>
                `${a.category} (${formatPercent(a.percentage_used)} used)`,
            )
            .join(' · ')}
        </p>
      </div>
    </div>
  )
}

export function TrendChart({ data }: { data: MonthlyTrend[] }) {
  const [hovered, setHovered] = useState<number | null>(null)
  if (!data.length)
    return <Empty text="Not enough financial data to display this chart." />

  const maxRaw = Math.max(
    ...data.flatMap((d) => [num(d.income), num(d.expenses)]),
    1,
  )
  const niceMax = Math.ceil(maxRaw / 100) * 100 || maxRaw
  const W = 640
  const H = 250
  const padL = 56
  const padR = 16
  const padT = 18
  const padB = 34
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const slot = plotW / data.length
  const bw = Math.min(24, Math.max(10, slot * 0.28))
  const y = (v: number) => padT + plotH - (v / niceMax) * plotH
  const ticks = [0, 0.25, 0.5, 0.75, 1]

  const active = hovered !== null ? data[hovered] : null

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-sm bg-gain" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-sm bg-navy-800" />
            Expenses
          </span>
        </div>
        {active && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-ink">
            <span className="font-semibold">{formatMonthShort(active.month)}:</span>
            <span className="text-gain-dark">+{formatINR(active.income)}</span>
            <span className="text-loss-dark">−{formatINR(active.expenses)}</span>
            <span className="text-slate-600">
              Net {formatINR(num(active.income) - num(active.expenses))}
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Monthly income and expenses bar chart"
        onMouseLeave={() => setHovered(null)}
      >
        {ticks.map((t) => {
          const ty = padT + plotH * (1 - t)
          return (
            <g key={t}>
              <line
                x1={padL}
                x2={W - padR}
                y1={ty}
                y2={ty}
                stroke={t === 0 ? '#cbd5e1' : '#e2e8f0'}
                strokeDasharray={t === 0 ? undefined : '4 4'}
              />
              <text
                x={padL - 8}
                y={ty + 4}
                textAnchor="end"
                fontSize="11"
                fill="#64748b"
              >
                {formatINRCompact(niceMax * t)}
              </text>
            </g>
          )
        })}

        {data.map((d, i) => {
          const cx = padL + slot * i + slot / 2
          const inc = num(d.income)
          const exp = num(d.expenses)
          const isH = hovered === i
          return (
            <g
              key={d.month}
              className="cursor-pointer"
              onMouseEnter={() => setHovered(i)}
            >
              <rect
                x={padL + slot * i}
                y={padT}
                width={slot}
                height={plotH}
                fill={isH ? '#f1f5f9' : 'transparent'}
                rx="8"
              />
              <rect
                x={cx - bw - 2}
                y={y(inc)}
                width={bw}
                height={Math.max(0, padT + plotH - y(inc))}
                rx="4"
                fill={isH ? '#047857' : '#059669'}
                className="transition-all duration-150"
              >
                <title>{`${formatMonthShort(d.month)} income: ${formatINR(d.income)}`}</title>
              </rect>
              <rect
                x={cx + 2}
                y={y(exp)}
                width={bw}
                height={Math.max(0, padT + plotH - y(exp))}
                rx="4"
                fill={isH ? '#0f172a' : '#334155'}
                className="transition-all duration-150"
              >
                <title>{`${formatMonthShort(d.month)} expenses: ${formatINR(d.expenses)}`}</title>
              </rect>
              <text
                x={cx}
                y={H - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight={isH ? '600' : '400'}
                fill={isH ? '#0f172a' : '#64748b'}
              >
                {formatMonthShort(d.month)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function CategoryBars({ data }: { data: CategoryExpense[] }) {
  if (!data.length)
    return <Empty text="Add expense transactions to see spending by category." />
  const total = data.reduce((s, d) => s + num(d.amount), 0) || 1
  const sorted = [...data].sort((a, b) => num(b.amount) - num(a.amount))

  return (
    <ul className="space-y-3.5">
      {sorted.map((d, i) => {
        const pct = (num(d.amount) / total) * 100
        return (
          <li key={d.category}>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2 font-medium text-ink">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: PALETTE[i % PALETTE.length] }}
                />
                {d.category}
              </span>
              <span className="text-xs font-medium text-slate-600">
                <strong className="font-semibold text-ink">
                  {formatINR(d.amount)}
                </strong>{' '}
                · {pct.toFixed(0)}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${pct}%`,
                  background: PALETTE[i % PALETTE.length],
                }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function CategoryDonut({ data }: { data: CategoryExpense[] }) {
  if (!data.length)
    return <Empty text="No expense categories recorded for this period." />
  const sorted = [...data].sort((a, b) => num(b.amount) - num(a.amount))
  const total = sorted.reduce((s, d) => s + num(d.amount), 0) || 1
  const r = 64
  const c = 2 * Math.PI * r
  let offset = 0

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={r}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth="22"
          />
          {sorted.map((d, i) => {
            const frac = num(d.amount) / total
            const dash = frac * c
            const seg = (
              <circle
                key={d.category}
                cx="80"
                cy="80"
                r={r}
                fill="none"
                stroke={PALETTE[i % PALETTE.length]}
                strokeWidth="22"
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-offset}
              >
                <title>{`${d.category}: ${formatINR(d.amount)} (${(frac * 100).toFixed(1)}%)`}</title>
              </circle>
            )
            offset += dash
            return seg
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-medium text-slate-500">Total</span>
          <span className="font-display text-base font-bold text-ink">
            {formatINRCompact(total)}
          </span>
        </div>
      </div>

      <ul className="w-full flex-1 space-y-2.5 text-sm">
        {sorted.slice(0, 6).map((d, i) => (
          <li key={d.category} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-slate-700">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: PALETTE[i % PALETTE.length] }}
              />
              <span className="truncate">{d.category}</span>
            </span>
            <span className="shrink-0 text-xs font-semibold text-ink">
              {((num(d.amount) / total) * 100).toFixed(0)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function BudgetProgress({ data }: { data: BudgetVsActual[] }) {
  if (!data.length)
    return <Empty text="No budgets configured for this month." />
  return (
    <ul className="space-y-4">
      {data.map((b) => {
        const pct = num(b.percentage_used)
        const over = pct > 100
        const warn = !over && pct >= 80
        return (
          <li key={b.category}>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-ink">{b.category}</span>
                {over && (
                  <span className="rounded-full bg-loss-soft px-2 py-0.5 text-[11px] font-semibold text-loss-dark">
                    Over budget
                  </span>
                )}
                {warn && (
                  <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    Near limit
                  </span>
                )}
              </div>
              <span className="text-xs font-medium text-slate-600">
                <strong className="text-ink">{formatINR(b.spent)}</strong> /{' '}
                {formatINR(b.budget)}
              </span>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={Math.round(pct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${b.category} budget used`}
            >
              <div
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  over ? 'bg-loss' : warn ? 'bg-amber-500' : 'bg-gain'
                }`}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
            <p
              className={`mt-1 text-xs ${
                over
                  ? 'font-medium text-loss-dark'
                  : warn
                    ? 'font-medium text-amber-700'
                    : 'text-slate-500'
              }`}
            >
              {formatPercent(pct)} used ·{' '}
              {over
                ? `Exceeded by ${formatINR(Math.abs(num(b.remaining)))}`
                : `${formatINR(b.remaining)} remaining`}
            </p>
          </li>
        )
      })}
    </ul>
  )
}

export function SavingsCard({ r }: { r: SavingsRate }) {
  const rate = num(r.savings_rate)
  const clamped = Math.max(0, Math.min(100, rate))
  const radius = 52
  const circ = 2 * Math.PI * radius
  const dash = (clamped / 100) * circ

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth="12"
          />
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke={rate >= 0 ? '#059669' : '#dc2626'}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circ}`}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`font-display text-xl font-bold ${
              rate >= 0 ? 'text-gain-dark' : 'text-loss-dark'
            }`}
          >
            {formatPercent(r.savings_rate)}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Saved
          </span>
        </div>
      </div>

      <dl className="grid w-full grid-cols-1 gap-2.5 text-sm">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
          <dt className="text-xs font-medium text-slate-500">Income</dt>
          <dd className="font-semibold text-gain-dark">
            {formatINR(r.total_income)}
          </dd>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
          <dt className="text-xs font-medium text-slate-500">Expenses</dt>
          <dd className="font-semibold text-loss-dark">
            {formatINR(r.total_expenses)}
          </dd>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
          <dt className="text-xs font-medium text-slate-500">Net savings</dt>
          <dd
            className={`font-semibold ${
              num(r.savings) >= 0 ? 'text-ink' : 'text-loss-dark'
            }`}
          >
            {formatINR(r.savings)}
          </dd>
        </div>
      </dl>
    </div>
  )
}

export const RecentList = ({ items }: { items: Transaction[] }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-[460px] text-left text-sm">
      <thead className="border-b border-slate-100 text-xs font-medium uppercase tracking-wider text-slate-400">
        <tr>
          <th className="py-2.5 font-medium">Category</th>
          <th className="py-2.5 font-medium">Type</th>
          <th className="py-2.5 font-medium">Date</th>
          <th className="py-2.5 text-right font-medium">Amount</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {items.map((t) => (
          <tr
            key={t.id}
            className="transition-colors hover:bg-slate-50/80"
          >
            <td className="py-3">
              <p className="font-medium text-ink">{t.category}</p>
              {t.description && (
                <p className="max-w-[240px] truncate text-xs text-slate-400">
                  {t.description}
                </p>
              )}
            </td>
            <td className="py-3">
              <TypeBadge type={t.transaction_type} />
            </td>
            <td className="whitespace-nowrap py-3 text-slate-600">
              {formatDate(t.transaction_date)}
            </td>
            <td className="py-3 text-right">
              <Amount t={t} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

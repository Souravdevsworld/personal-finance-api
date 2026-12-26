import { useMemo, useState } from 'react'
import { Lightbulb, Sparkles } from 'lucide-react'
import { analyticsApi } from '../api'
import { PageHeader } from '../components/Layout'
import { Async, Card, Skeleton } from '../components/ui'
import {
  BudgetProgress,
  CategoryBars,
  CategoryDonut,
  SavingsCard,
  SummaryCards,
  TrendChart,
} from '../components/widgets'
import { useApi } from '../hooks/useApi'
import {
  currentMonth,
  formatINR,
  formatMonth,
  formatPercent,
  num,
} from '../utils/format'

export default function Analytics() {
  const [months, setMonths] = useState(6)
  const [month, setMonth] = useState(currentMonth())
  const [period, setPeriod] = useState('') // empty = all time
  const summary = useApi(() => analyticsApi.summary(period || undefined), [period])
  const trend = useApi(() => analyticsApi.trend(months), [months])
  const cats = useApi(() => analyticsApi.categories(period || undefined), [period])
  const bva = useApi(() => analyticsApi.budgetVsActual(month), [month])
  const rate = useApi(() => analyticsApi.savingsRate(period || undefined), [period])
  const sk = <Skeleton className="h-48" />

  // Generate factual insights strictly from real API data
  const insights = useMemo(() => {
    const notes: string[] = []
    if (rate.data && num(rate.data.total_income) > 0) {
      const sr = num(rate.data.savings_rate)
      if (sr >= 20) {
        notes.push(
          `Your savings rate is ${formatPercent(sr)}, saving ${formatINR(rate.data.savings)} out of ${formatINR(rate.data.total_income)} in income.`,
        )
      } else if (sr >= 0) {
        notes.push(
          `Your savings rate is ${formatPercent(sr)}. Raising it to 20% would require saving ${formatINR(num(rate.data.total_income) * 0.2 - num(rate.data.savings))} more.`,
        )
      } else {
        notes.push(
          `Expenses exceed income by ${formatINR(Math.abs(num(rate.data.savings)))} for the selected period.`,
        )
      }
    }

    if (cats.data && cats.data.length > 0) {
      const top = [...cats.data].sort((a, b) => num(b.amount) - num(a.amount))[0]
      const totalExp = cats.data.reduce((s, c) => s + num(c.amount), 0)
      if (totalExp > 0) {
        notes.push(
          `Top spending category is ${top.category} at ${formatINR(top.amount)} (${((num(top.amount) / totalExp) * 100).toFixed(0)}% of expenses).`,
        )
      }
    }

    if (bva.data && bva.data.length > 0) {
      const over = bva.data.filter((b) => num(b.percentage_used) > 100)
      if (over.length > 0) {
        notes.push(
          `${over.length} budget categor${over.length > 1 ? 'ies' : 'y'} exceeded in ${formatMonth(month)}: ${over.map((o) => o.category).join(', ')}.`,
        )
      } else {
        notes.push(
          `All ${bva.data.length} budget categories for ${formatMonth(month)} are currently within limits.`,
        )
      }
    }

    if (trend.data && trend.data.length >= 2) {
      const activeMonths = trend.data.filter(
        (m) => num(m.income) > 0 || num(m.expenses) > 0,
      )
      if (activeMonths.length > 0) {
        const avgExp =
          activeMonths.reduce((s, m) => s + num(m.expenses), 0) /
          activeMonths.length
        notes.push(
          `Average monthly spending across ${activeMonths.length} active month${activeMonths.length > 1 ? 's' : ''} is ${formatINR(avgExp)}.`,
        )
      }
    }

    return notes
  }, [rate.data, cats.data, bva.data, trend.data, month])

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Explore cash flow trends, category breakdowns, and data-driven insights."
        action={
          <div className="flex items-center gap-2">
            <input
              aria-label="Filter period month"
              type="month"
              className="input w-auto"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            />
            {period ? (
              <button
                className="btn-ghost text-xs"
                onClick={() => setPeriod('')}
              >
                All time
              </button>
            ) : (
              <span className="rounded-lg bg-slate-200/70 px-2.5 py-2 text-xs font-medium text-slate-600">
                All time
              </span>
            )}
          </div>
        }
      />

      <div className="space-y-5">
        <Async state={summary} skeleton={<Skeleton className="h-28" />}>
          {(s) => <SummaryCards s={s} rate={rate.data} />}
        </Async>

        {insights.length > 0 && (
          <Card
            title="Financial insights"
            subtitle="Generated directly from your live transaction and budget records"
            action={
              <Sparkles className="h-4 w-4 text-gain" aria-hidden="true" />
            }
          >
            <ul className="grid gap-3 sm:grid-cols-2">
              {insights.map((note, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm text-slate-700"
                >
                  <Lightbulb
                    className="mt-0.5 h-4 w-4 shrink-0 text-gain"
                    aria-hidden="true"
                  />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card
          title="Monthly income & expense trend"
          subtitle="Hover any month to inspect exact net cash flow"
          action={
            <select
              aria-label="Number of months"
              className="input w-auto"
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
            >
              {[3, 6, 12].map((m) => (
                <option key={m} value={m}>
                  Last {m} months
                </option>
              ))}
            </select>
          }
        >
          <Async state={trend} skeleton={sk}>
            {(d) => <TrendChart data={d} />}
          </Async>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card
            title="Spending distribution"
            subtitle={period ? formatMonth(period) : 'All recorded expenses'}
          >
            <Async state={cats} skeleton={sk}>
              {(d) => <CategoryDonut data={d} />}
            </Async>
          </Card>

          <Card
            title="Savings rate analysis"
            subtitle={period ? formatMonth(period) : 'All time performance'}
          >
            <Async state={rate} skeleton={sk}>
              {(r) => <SavingsCard r={r} />}
            </Async>
          </Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card
            title="Top expense categories"
            subtitle="Ranked by total spend"
          >
            <Async state={cats} skeleton={sk}>
              {(d) => <CategoryBars data={d} />}
            </Async>
          </Card>

          <Card
            title="Budget vs actual"
            subtitle={`Comparison for ${formatMonth(month)}`}
            action={
              <input
                aria-label="Budget comparison month"
                type="month"
                className="input w-auto"
                value={month}
                onChange={(e) => e.target.value && setMonth(e.target.value)}
              />
            }
          >
            <Async state={bva} skeleton={sk}>
              {(d) => <BudgetProgress data={d} />}
            </Async>
          </Card>
        </div>
      </div>
    </>
  )
}

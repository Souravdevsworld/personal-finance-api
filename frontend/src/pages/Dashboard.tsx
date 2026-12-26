import { Link } from 'react-router-dom'
import { ArrowRight, PiggyBank, Plus, Repeat, Target } from 'lucide-react'
import { analyticsApi, goalsApi, transactionsApi } from '../api'
import { PageHeader } from '../components/Layout'
import { Async, Card, Empty, Skeleton } from '../components/ui'
import {
  BudgetAlertBanner,
  BudgetProgress,
  CategoryBars,
  RecentList,
  SavingsCard,
  SummaryCards,
  TrendChart,
} from '../components/widgets'
import { useApi } from '../hooks/useApi'
import { currentMonth, formatINR, formatMonth, num } from '../utils/format'

export default function Dashboard() {
  const month = currentMonth()
  const summary = useApi(analyticsApi.summary, [])
  const rate = useApi(() => analyticsApi.savingsRate(), [])
  const trend = useApi(() => analyticsApi.trend(6), [])
  const cats = useApi(analyticsApi.categories, [])
  const bva = useApi(() => analyticsApi.budgetVsActual(month), [month])
  const txs = useApi(transactionsApi.list, [])
  const goals = useApi(goalsApi.list, [])
  const sk = <Skeleton className="h-48" />

  return (
    <>
      <PageHeader
        title="Financial overview"
        subtitle={`Real-time snapshot of your accounts · ${formatMonth(month)}`}
        action={
          <>
            <Link to="/budgets" className="btn-ghost text-xs">
              <PiggyBank className="h-4 w-4" aria-hidden="true" />
              Budgets
            </Link>
            <Link to="/transactions?new=1" className="btn-primary text-xs">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add transaction
            </Link>
          </>
        }
      />

      <div className="space-y-5">
        {bva.data && <BudgetAlertBanner data={bva.data} />}

        <Async state={summary} skeleton={<Skeleton className="h-28" />}>
          {(s) => <SummaryCards s={s} rate={rate.data} />}
        </Async>

        {/* Quick Actions Bar */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            to="/transactions?new=1"
            className="card-surface flex items-center justify-between p-4 transition-all hover:border-gain/40 hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gain-soft text-gain">
                <Plus className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">Log transaction</p>
                <p className="text-xs text-slate-500">Income or expense</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </Link>

          <Link
            to="/goals"
            className="card-surface flex items-center justify-between p-4 transition-all hover:border-gain/40 hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900/5 text-navy-800">
                <Target className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">Savings goals</p>
                <p className="text-xs text-slate-500">Track your targets</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </Link>

          <Link
            to="/recurring"
            className="card-surface flex items-center justify-between p-4 transition-all hover:border-gain/40 hover:shadow-md"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Repeat className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">Recurring bills</p>
                <p className="text-xs text-slate-500">Manage schedules</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-5">
          <Card
            title="Income vs expenses"
            subtitle="Last 6 months cash flow trend"
            className="lg:col-span-3"
          >
            <Async state={trend} skeleton={sk}>
              {(d) => <TrendChart data={d} />}
            </Async>
          </Card>

          <Card
            title="Savings rate"
            subtitle="Share of income retained"
            className="lg:col-span-2"
          >
            <Async state={rate} skeleton={sk}>
              {(r) => <SavingsCard r={r} />}
            </Async>
          </Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card
            title="Spending by category"
            subtitle="All recorded expenses"
            action={
              <Link
                to="/analytics"
                className="text-xs font-semibold text-gain hover:underline"
              >
                Full analytics
              </Link>
            }
          >
            <Async state={cats} skeleton={sk}>
              {(d) => <CategoryBars data={d} />}
            </Async>
          </Card>

          <Card
            title="Budget utilization"
            subtitle={`Progress for ${formatMonth(month)}`}
            action={
              <Link
                to="/budgets"
                className="text-xs font-semibold text-gain hover:underline"
              >
                Manage budgets
              </Link>
            }
          >
            <Async state={bva} skeleton={sk}>
              {(d) => <BudgetProgress data={d} />}
            </Async>
          </Card>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <Card
            title="Recent transactions"
            subtitle="Your latest activity"
            className="lg:col-span-2"
            action={
              <Link
                to="/transactions"
                className="inline-flex items-center gap-1 text-xs font-semibold text-gain hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          >
            <Async
              state={txs}
              skeleton={sk}
              empty={(d) =>
                d.length ? null : (
                  <Empty
                    title="No transactions yet"
                    text="Add your first income or expense to bring your dashboard to life."
                    action={
                      <Link to="/transactions?new=1" className="btn-primary text-xs">
                        Add transaction
                      </Link>
                    }
                  />
                )
              }
            >
              {(d) => (
                <RecentList
                  items={[...d]
                    .sort((a, b) =>
                      b.transaction_date.localeCompare(a.transaction_date),
                    )
                    .slice(0, 6)}
                />
              )}
            </Async>
          </Card>

          <Card
            title="Savings goals"
            subtitle="Active progress"
            action={
              <Link
                to="/goals"
                className="text-xs font-semibold text-gain hover:underline"
              >
                Manage
              </Link>
            }
          >
            <Async
              state={goals}
              skeleton={sk}
              empty={(d) =>
                d.length ? null : (
                  <Empty
                    title="No goals yet"
                    text="Create a savings target for an emergency fund, travel, or big purchase."
                    action={
                      <Link to="/goals" className="btn-ghost text-xs">
                        Create goal
                      </Link>
                    }
                  />
                )
              }
            >
              {(d) => (
                <ul className="space-y-4">
                  {d.slice(0, 4).map((g) => {
                    const pct =
                      num(g.target_amount) > 0
                        ? (num(g.current_amount) / num(g.target_amount)) * 100
                        : 0
                    return (
                      <li key={g.id}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="truncate font-semibold text-ink">
                            {g.name}
                          </span>
                          <span className="text-xs font-semibold text-gain-dark">
                            {Math.min(100, pct).toFixed(0)}%
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-2 rounded-full bg-gain transition-all duration-300"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatINR(g.current_amount)} of{' '}
                          {formatINR(g.target_amount)}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Async>
          </Card>
        </div>
      </div>
    </>
  )
}

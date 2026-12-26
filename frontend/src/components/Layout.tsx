import { useState, type ReactNode } from 'react'
import { NavLink, Navigate, Outlet } from 'react-router-dom'
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Repeat,
  Target,
  Wallet,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Skeleton } from './ui'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/goals', label: 'Savings Goals', icon: Target },
  { to: '/recurring', label: 'Recurring', icon: Repeat },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
]

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gain text-white shadow-sm shadow-gain/30">
        <Wallet className="h-5 w-5" aria-hidden="true" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <p className="font-display text-[15px] font-bold tracking-tight text-white">
            FinLedger
          </p>
          <p className="text-[11px] font-medium text-slate-400">
            Personal Finance
          </p>
        </div>
      )}
    </div>
  )
}

export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth()
  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-8">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-32" />
      </div>
    )
  }
  return isAuthenticated ? <Layout /> : <Navigate to="/login" replace />
}

function Layout() {
  const { email, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const initials = (email?.charAt(0) ?? 'U').toUpperCase()

  const navContent = (
    <nav className="flex h-full flex-col px-3 py-5 text-slate-300" aria-label="Main">
      <div className="mb-7 flex items-center justify-between px-2">
        <BrandMark />
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Workspace
      </p>
      <ul className="space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `group flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-gain/15 text-emerald-300 ring-1 ring-gain/25'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                      isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="mt-auto border-t border-white/10 pt-4">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gain/20 text-xs font-bold text-emerald-300 ring-1 ring-gain/30">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-white">
              {email ?? 'Account'}
            </p>
            <p className="text-[11px] text-slate-400">Personal plan</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="mt-2 flex min-h-[40px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Log out
        </button>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen bg-[#f6f8fb] lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-navy-950 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-navy-950 px-4 py-3 text-white lg:hidden">
        <BrandMark />
        <button
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/15"
          aria-expanded={open}
          aria-label="Open menu"
          onClick={() => setOpen(true)}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-[2px]" />
          <div
            className="relative h-full w-64 bg-navy-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="animate-fade-in mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export const PageHeader = ({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[26px]">
        {title}
      </h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {action && <div className="flex flex-wrap items-center gap-2.5">{action}</div>}
  </div>
)

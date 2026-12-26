import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { AlertCircle, CheckCircle2, Inbox, RefreshCw, X } from 'lucide-react'

export const Card = ({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title?: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) => (
  <section className={`card-surface p-5 sm:p-6 ${className}`}>
    {(title || action) && (
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          {title && (
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
      </header>
    )}
    {children}
  </section>
)

export const Skeleton = ({ className = 'h-24' }: { className?: string }) => (
  <div
    className={`animate-pulse rounded-xl bg-slate-200/70 ${className}`}
    aria-hidden="true"
  />
)

export const ErrorBox = ({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) => (
  <div
    role="alert"
    className="flex flex-col gap-3 rounded-xl border border-loss/20 bg-loss-soft p-4 text-sm text-loss sm:flex-row sm:items-center sm:justify-between"
  >
    <div className="flex items-start gap-2.5">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>{message}</p>
    </div>
    {onRetry && (
      <button onClick={onRetry} className="btn-ghost shrink-0 text-xs">
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Retry
      </button>
    )}
  </div>
)

export const Empty = ({
  title,
  text,
  action,
  icon,
}: {
  title?: string
  text: string
  action?: ReactNode
  icon?: ReactNode
}) => (
  <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-xs ring-1 ring-slate-200/70">
      {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
    </div>
    <div className="max-w-xs">
      {title && <p className="text-sm font-semibold text-ink">{title}</p>}
      <p className={`${title ? 'mt-1' : ''} text-sm text-slate-500`}>{text}</p>
    </div>
    {action && <div className="mt-1">{action}</div>}
  </div>
)

/** Wraps loading / error / empty handling so pages stay small. */
export function Async<T>({
  state,
  empty,
  skeleton,
  children,
}: {
  state: { data: T | null; loading: boolean; error: string | null; reload: () => void }
  empty?: (d: T) => ReactNode | null
  skeleton?: ReactNode
  children: (d: T) => ReactNode
}) {
  if (state.loading && !state.data)
    return <>{skeleton ?? <Skeleton className="h-40" />}</>
  if (state.error) return <ErrorBox message={state.error} onRetry={state.reload} />
  if (!state.data) return null
  return <>{empty?.(state.data) ?? children(state.data)}</>
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-md',
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  maxWidth?: string
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={`animate-fade-in max-h-[92vh] w-full ${maxWidth} overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200/80 sm:rounded-2xl`}
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export const Field = ({
  label,
  error,
  hint,
  children,
}: {
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) => (
  <label className="block">
    <span className="mb-1.5 block text-xs font-semibold text-slate-700">
      {label}
    </span>
    {children}
    {hint && !error && (
      <span className="mt-1 block text-xs text-slate-400">{hint}</span>
    )}
    {error && (
      <span role="alert" className="mt-1 block text-xs font-medium text-loss">
        {error}
      </span>
    )}
  </label>
)

interface Toast {
  id: number
  text: string
  kind: 'ok' | 'err'
}
const ToastCtx = createContext<(text: string, kind?: Toast['kind']) => void>(
  () => {},
)
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((text: string, kind: Toast['kind'] = 'ok') => {
    const id = Date.now() + Math.random()
    setItems((s) => [...s, { id, text, kind }])
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3600)
  }, [])

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[60] flex max-w-sm flex-col gap-2"
        aria-live="polite"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className={`animate-fade-in flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
              t.kind === 'ok'
                ? 'bg-navy-900 ring-1 ring-gain/40'
                : 'bg-loss'
            }`}
          >
            {t.kind === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

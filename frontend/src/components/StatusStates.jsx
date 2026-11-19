// Loading, empty and error states used on every data-driven page.
import { Link } from 'react-router-dom';
import { Loader2, AlertTriangle, RotateCw } from 'lucide-react';

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden="true" />;
}

export function LoadingState({ label = 'Loading…', className = 'py-24' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 text-slate-400 ${className}`} role="status">
      <Spinner className="h-8 w-8 text-electric" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

/** Grid of shimmering placeholders shaped like game cards. */
export function CardSkeletons({ count = 8, className = 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4' }) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-2xl border border-vault-700/50 bg-vault-900">
          <div className="aspect-[3/4] bg-vault-800" />
          <div className="space-y-2 p-3">
            <div className="h-4 w-3/4 rounded bg-vault-800" />
            <div className="h-3 w-1/2 rounded bg-vault-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, message, action, actionTo, onAction }) {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      {Icon && (
        <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-electric/20 to-violet/20 text-electric-light">
          <Icon className="h-8 w-8" />
        </div>
      )}
      <h3 className="text-xl font-semibold">{title}</h3>
      {message && <p className="mt-2 max-w-md text-sm text-slate-400">{message}</p>}
      {action && actionTo && <Link to={actionTo} className="btn-primary mt-6">{action}</Link>}
      {action && onAction && <button onClick={onAction} className="btn-primary mt-6">{action}</button>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center border-rose-500/30 px-6 py-12 text-center">
      <AlertTriangle className="mb-3 h-10 w-10 text-rose-400" />
      <h3 className="text-lg font-semibold">Something went wrong</h3>
      <p className="mt-1 max-w-md text-sm text-slate-400">{message}</p>
      {onRetry && (
        <button onClick={() => onRetry()} className="btn-secondary mt-5"><RotateCw className="h-4 w-4" /> Try again</button>
      )}
    </div>
  );
}

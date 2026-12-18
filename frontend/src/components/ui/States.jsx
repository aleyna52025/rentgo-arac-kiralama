import { AlertCircle, Inbox, RefreshCw } from 'lucide-react'
import { cn } from '../../utils/cn'
import { errorMessage } from '../../utils/errors'
import Button from './Button'
import { tx } from '../../i18n'

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-md border border-dashed border-border px-6 py-14 text-center', className)}>
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-sm bg-surface-alt text-muted">
        <Icon size={28} aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-text">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, title = tx('Bir sorun oluştu'), message, onRetry, className }) {
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center rounded-md border border-danger/25 bg-danger-soft px-6 py-12 text-center', className)}>
      <AlertCircle size={32} className="mb-3 text-danger" aria-hidden="true" />
      <h3 className="text-base font-bold text-text">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted">{message ?? (error ? errorMessage(error) : tx('Lütfen tekrar deneyin.'))}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-5" onClick={onRetry} leftIcon={<RefreshCw size={16} />}>
          {tx('Tekrar dene')}
        </Button>
      )}
    </div>
  )
}

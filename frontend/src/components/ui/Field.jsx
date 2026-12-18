import { cn } from '../../utils/cn'

export function Field({ id, label, error, hint, required, children, className }) {
  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-text">
          {label}
          {required && <span className="ml-0.5 text-primary" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  )
}

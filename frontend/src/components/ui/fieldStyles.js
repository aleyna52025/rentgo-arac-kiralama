import { cn } from '../../utils/cn'

export const controlClass = (error, hasIcon) =>
  cn(
    'h-11 w-full rounded-sm border bg-white px-3 text-[15px] text-text placeholder:text-muted/80 transition-colors',
    'focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary',
    'disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted',
    hasIcon && 'pl-10',
    error ? 'border-danger' : 'border-border hover:border-[#c3c8cf]',
  )

export const describedBy = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined)

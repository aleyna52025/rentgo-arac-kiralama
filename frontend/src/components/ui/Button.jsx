import { forwardRef } from 'react'
import { cn } from '../../utils/cn'
import { Spinner } from './Spinner'

const VARIANTS = {
  primary: 'bg-primary text-white hover:bg-primary-hover active:bg-primary-hover',
  secondary: 'bg-text text-white hover:bg-[#2f3640]',
  outline: 'border border-border bg-white text-text hover:border-text',
  ghost: 'text-text hover:bg-surface-alt',
  danger: 'bg-danger text-white hover:bg-[#a52318]',
  light: 'bg-white text-text hover:bg-surface',
  brandOutline: 'border border-primary bg-white text-primary hover:bg-primary-soft',
}

const SIZES = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-5 text-[15px] gap-2',
  lg: 'h-12 px-6 text-base gap-2',
}

const Button = forwardRef(function Button(
  { as: Component = 'button', variant = 'primary', size = 'md', loading = false, leftIcon, rightIcon, fullWidth, className, children, disabled, ...props },
  ref,
) {
  const isButton = Component === 'button'
  return (
    <Component
      ref={ref}
      {...(isButton ? { type: props.type ?? 'button', disabled: disabled || loading } : {})}
      aria-busy={loading || undefined}
      aria-disabled={!isButton && (disabled || loading) ? true : undefined}
      className={cn(
        'inline-flex select-none items-center justify-center rounded-sm font-semibold transition-colors duration-150',
        'disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 active:translate-y-px',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? <Spinner size={16} /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </Component>
  )
})

export default Button

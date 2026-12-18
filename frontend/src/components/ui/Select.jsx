import { forwardRef, useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { Field } from './Field'
import { controlClass, describedBy } from './fieldStyles'

const Select = forwardRef(function Select(
  { label, error, hint, required, className, id: idProp, options, placeholder, children, ...props },
  ref,
) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required} className={className}>
      <div className="relative">
        <select
          ref={ref}
          id={id}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={controlClass(error) + ' appearance-none pr-10'}
          {...props}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options?.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
          {children}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
      </div>
    </Field>
  )
})

export default Select

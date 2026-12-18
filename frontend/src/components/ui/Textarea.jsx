import { forwardRef, useId } from 'react'
import { Field } from './Field'
import { controlClass, describedBy } from './fieldStyles'
import { cn } from '../../utils/cn'

const Textarea = forwardRef(function Textarea(
  { label, error, hint, required, className, id: idProp, rows = 4, ...props },
  ref,
) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required} className={className}>
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(controlClass(error), 'h-auto min-h-24 py-3')}
        {...props}
      />
    </Field>
  )
})

export default Textarea

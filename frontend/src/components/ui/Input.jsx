import { forwardRef, useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Field } from './Field'
import { controlClass, describedBy } from './fieldStyles'
import { tx } from '../../i18n'

const Input = forwardRef(function Input(
  { label, error, hint, icon: Icon, required, className, id: idProp, type = 'text', ...props },
  ref,
) {
  const autoId = useId()
  const id = idProp ?? autoId
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'

  return (
    <Field id={id} label={label} error={error} hint={hint} required={required} className={className}>
      <div className="relative">
        {Icon && <Icon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />}
        <input
          ref={ref}
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={controlClass(error, Boolean(Icon)) + (isPassword ? ' pr-11' : '')}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? tx('Parolayı gizle') : tx('Parolayı göster')}
            aria-pressed={visible}
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-sm text-muted hover:bg-surface-alt hover:text-text"
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </Field>
  )
})

export default Input

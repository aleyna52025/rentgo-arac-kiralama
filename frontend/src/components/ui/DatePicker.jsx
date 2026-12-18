import { forwardRef, useId } from 'react'
import ReactDatePicker, { registerLocale } from 'react-datepicker'
import { enGB, tr } from 'date-fns/locale'
import { CalendarDays } from 'lucide-react'
import 'react-datepicker/dist/react-datepicker.css'
import { Field } from './Field'
import { controlClass, describedBy } from './fieldStyles'
import { lang, tx } from '../../i18n'

registerLocale('tr', tr)
registerLocale('en', enGB)

const PORTAL_ID = 'datepicker-portal'

const DatePicker = forwardRef(function DatePicker(
  { label, error, hint, required, className, id: idProp, value, onChange, minDate, maxDate, placeholder = tx('gg.aa.yyyy'), disabled, selectsStart, selectsEnd, startDate, endDate, name, onBlur, ...pickerProps },
  ref,
) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required} className={className}>
      <div className="relative">
        <CalendarDays size={18} className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-muted" aria-hidden="true" />
        <ReactDatePicker
          ref={ref}
          id={id}
          name={name}
          selected={value ?? null}
          onChange={(date) => onChange?.(date)}
          onBlur={onBlur}
          locale={lang}
          dateFormat="dd.MM.yyyy"
          placeholderText={placeholder}
          minDate={minDate}
          maxDate={maxDate}
          disabled={disabled}
          selectsStart={selectsStart}
          selectsEnd={selectsEnd}
          startDate={startDate}
          endDate={endDate}
          portalId={PORTAL_ID}
          popperPlacement="bottom-start"
          autoComplete="off"
          strictParsing
          showPopperArrow={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={controlClass(error, true)}
          {...pickerProps}
        />
      </div>
    </Field>
  )
})

export default DatePicker

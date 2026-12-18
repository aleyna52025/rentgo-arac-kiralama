import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import { cn } from '../../utils/cn'
import { fold } from '../../utils/text'
import { controlClass, describedBy } from '../ui/fieldStyles'
import { Field } from '../ui/Field'
import { tx } from '../../i18n'

const isAirport = (b) => /havalimani|havaalani/.test(fold(b.name))

export default function BranchCombobox({ label, branches = [], value, onChange, error, placeholder = tx('Şehir, havalimanı veya şube'), required, loading }) {
  const id = useId()
  const listId = `${id}-list`
  const wrapRef = useRef(null)
  const selected = branches.find((b) => String(b.id) === String(value))
  const [query, setQuery] = useState('')
  const [typing, setTyping] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const text = typing ? query : selected ? `${selected.name}, ${selected.city}` : ''
  const options = useMemo(() => {
    const q = fold(typing ? query : '').trim()
    const list = q ? branches.filter((b) => fold(`${b.name} ${b.city}`).includes(q)) : branches
    return [...list].sort((a, b) => a.city.localeCompare(b.city, 'tr') || a.name.localeCompare(b.name, 'tr'))
  }, [branches, query, typing])

  useEffect(() => {
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) {
        setOpen(false)
        setTyping(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const choose = (b) => {
    onChange(String(b.id))
    setTyping(false)
    setOpen(false)
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, options.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && open && options[active]) {
      e.preventDefault()
      choose(options[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
      setTyping(false)
    }
  }

  return (
    <Field id={id} label={label} error={error} required={required}>
      <div className="relative" ref={wrapRef}>
        <MapPin size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${id}-opt-${options[active].id}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error)}
          autoComplete="off"
          placeholder={loading ? tx('Şubeler yükleniyor…') : placeholder}
          value={text}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setTyping(true)
            setOpen(true)
            setActive(0)
            if (!e.target.value) onChange('')
          }}
          onKeyDown={onKeyDown}
          className={controlClass(error, true)}
        />
        {open && (
          <ul
            id={listId}
            role="listbox"
            aria-label={label}
            className="absolute z-40 mt-1 max-h-64 w-full overflow-auto rounded-md border border-border bg-white py-1 shadow-pop"
          >
            {options.length === 0 && <li className="px-3 py-3 text-sm text-muted">{tx('Eşleşen şube bulunamadı')}</li>}
            {options.map((b, i) => (
              <li
                key={b.id}
                id={`${id}-opt-${b.id}`}
                role="option"
                aria-selected={String(b.id) === String(value)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(b)}
                onMouseEnter={() => setActive(i)}
                className={cn('flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-sm', i === active && 'bg-surface', String(b.id) === String(value) && 'font-semibold')}
              >
                <span>
                  <span className="text-text">{b.name}</span>
                  <span className="text-muted"> · {b.city}</span>
                </span>
                {isAirport(b) && <span className="rounded-sm bg-primary-soft px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary">{tx('Havalimanı')}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Field>
  )
}

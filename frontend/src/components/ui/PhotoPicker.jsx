import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Camera, X } from 'lucide-react'
import { Field } from './Field'
import { cn } from '../../utils/cn'
import { MAX_PHOTO_MB } from '../../utils/constants'
import { tx } from '../../i18n'

const ACCEPT = 'image/jpeg,image/png,image/webp'
const ALLOWED = new Set(ACCEPT.split(','))

export default function PhotoPicker({ label, value = [], onChange, max = 8, error, hint, required, multiple = true }) {
  const id = useId()
  const inputRef = useRef(null)
  const [localError, setLocalError] = useState('')
  const previews = useMemo(() => value.map((f) => ({ file: f, url: URL.createObjectURL(f) })), [value])
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews])

  const add = (list) => {
    const picked = Array.from(list ?? [])
    const bad = picked.find((f) => !ALLOWED.has(f.type))
    const big = picked.find((f) => f.size > MAX_PHOTO_MB * 1024 * 1024)
    const ok = picked.filter((f) => ALLOWED.has(f.type) && f.size <= MAX_PHOTO_MB * 1024 * 1024)
    const next = multiple ? [...value, ...ok].slice(0, max) : ok.slice(0, 1)
    if (bad) setLocalError(tx('Yalnızca JPG, PNG veya WEBP fotoğraf yükleyebilirsiniz.'))
    else if (big) setLocalError(tx('Her fotoğraf en fazla {MAX_PHOTO_MB} MB olabilir.', { MAX_PHOTO_MB }))
    else if (multiple && value.length + ok.length > max) setLocalError(tx('En fazla {max} fotoğraf ekleyebilirsiniz.', { max }))
    else setLocalError('')
    onChange(next)
    if (inputRef.current) inputRef.current.value = ''
  }

  const remove = (i) => onChange(value.filter((_, idx) => idx !== i))
  const canAdd = multiple ? value.length < max : value.length === 0

  return (
    <Field id={id} label={label} required={required} error={localError || error}
      hint={hint ?? (multiple ? tx('JPG, PNG veya WEBP · en fazla {max} fotoğraf, her biri {MAX_PHOTO_MB} MB', { max, MAX_PHOTO_MB }) : tx('JPG, PNG veya WEBP · en fazla {MAX_PHOTO_MB} MB', { MAX_PHOTO_MB }))}>
      <div className="flex flex-wrap gap-3">
        {previews.map((p, i) => (
          <div key={p.url} className="relative h-20 w-28 overflow-hidden rounded-sm border border-border bg-surface">
            <img src={p.url} alt={tx('Seçilen fotoğraf {v1}', { v1: i + 1 })} className="h-full w-full object-cover" />
            <button type="button" onClick={() => remove(i)} aria-label={tx('{v1}. fotoğrafı kaldır', { v1: i + 1 })}
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-text/75 text-white hover:bg-text">
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
        {canAdd && (
          <label htmlFor={id}
            className={cn('flex h-20 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-sm border border-dashed text-xs font-medium transition-colors hover:border-primary hover:text-primary',
              (localError || error) ? 'border-danger text-danger' : 'border-border text-muted')}>
            <Camera size={20} aria-hidden="true" />
            {value.length ? tx('Ekle') : tx('Fotoğraf seç')}
          </label>
        )}
      </div>
      <input ref={inputRef} id={id} type="file" accept={ACCEPT} multiple={multiple} capture="environment" className="sr-only"
        aria-required={required || undefined} aria-invalid={(localError || error) ? true : undefined}
        onChange={(e) => add(e.target.files)} />
    </Field>
  )
}

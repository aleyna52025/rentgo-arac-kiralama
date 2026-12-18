import { useEffect, useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { addDays } from 'date-fns'
import { Button, DatePicker, Select } from '../ui'
import { useBranches } from '../../hooks/queries'
import { searchSchema } from '../../schemas/search'
import { cn } from '../../utils/cn'
import { DRIVER_AGE_OPTIONS } from '../../utils/constants'
import { searchDefaults } from '../../utils/searchDefaults'
import { today, toApiDate } from '../../utils/format'
import BranchCombobox from './BranchCombobox'
import { tx } from '../../i18n'

export default function BookingPanel({ initial, onSubmit, submitLabel = tx('Araçları Göster'), className, bare = false, compact = false }) {
  const { data: branches = [], isLoading } = useBranches()
  const defaults = useMemo(() => searchDefaults(initial), [initial])

  const { control, register, handleSubmit, trigger, reset, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(searchSchema),
    mode: 'onChange',
    defaultValues: defaults,
  })
  useEffect(() => reset(defaults), [defaults, reset])

  const sameReturn = useWatch({ control, name: 'same_return' })
  const start = useWatch({ control, name: 'start' })
  const end = useWatch({ control, name: 'end' })

  const submit = handleSubmit((v) =>
    onSubmit({
      start: toApiDate(v.start),
      end: toApiDate(v.end),
      pickup_branch: v.pickup_branch,
      return_branch: v.same_return ? v.pickup_branch : v.return_branch,
      age: v.age,
    }),
  )

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={tx('Araç arama formu')}
      className={cn(!bare && 'rounded-md border border-border bg-white p-6 shadow-panel', className)}
    >
      <div className={cn('grid gap-4', compact && 'md:grid-cols-2 xl:grid-cols-4')}>
        <Controller
          control={control}
          name="pickup_branch"
          render={({ field }) => (
            <BranchCombobox label={tx('Teslim Alma Yeri')} branches={branches} loading={isLoading} value={field.value} onChange={field.onChange} error={errors.pickup_branch?.message} />
          )}
        />

        {!sameReturn && (
          <Controller
            control={control}
            name="return_branch"
            render={({ field }) => (
              <BranchCombobox label={tx('İade Yeri')} branches={branches} value={field.value} onChange={field.onChange} error={errors.return_branch?.message} />
            )}
          />
        )}

        <div className={cn('grid grid-cols-2 gap-3', compact && 'md:col-span-2 xl:col-span-2')}>
          <Controller
            control={control}
            name="start"
            render={({ field }) => (
              <DatePicker
                label={tx('Başlangıç')}
                value={field.value}
                minDate={today()}
                selectsStart
                startDate={start}
                endDate={end}
                onChange={(d) => {
                  field.onChange(d)
                  if (d && (!end || end <= d)) setValue('end', addDays(d, 3), { shouldValidate: true })
                  else trigger('end')
                }}
                error={errors.start?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="end"
            render={({ field }) => (
              <DatePicker
                label={tx('Bitiş')}
                value={field.value}
                minDate={start ? addDays(start, 1) : addDays(today(), 1)}
                selectsEnd
                startDate={start}
                endDate={end}
                onChange={field.onChange}
                error={errors.end?.message}
              />
            )}
          />
        </div>

        <Select label={tx('Sürücü Yaşı')} options={DRIVER_AGE_OPTIONS} {...register('age')} />
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm text-text">
        <input type="checkbox" className="h-4 w-4 rounded-sm accent-primary" {...register('same_return')} />
        {tx('Aynı yere iade edeceğim')}
      </label>

      <Button type="submit" size="lg" fullWidth loading={isSubmitting} className="mt-5">
        {submitLabel}
      </Button>
    </form>
  )
}

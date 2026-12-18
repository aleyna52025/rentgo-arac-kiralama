import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { differenceInYears } from 'date-fns'
import { Lock, Phone } from 'lucide-react'
import toast from 'react-hot-toast'
import { changePassword, updateMe } from '../../api/auth'
import { tokenStore } from '../../api/tokenStore'
import { Badge, Button, Container, DatePicker, Input, PageBanner, Seo } from '../../components/ui'
import PasswordStrength from '../../components/ui/PasswordStrength'
import { useAuth } from '../../hooks/useAuth'
import { ROLE_LABELS, ROUTES } from '../../utils/constants'
import { formatDate, fromApiDate, toApiDate, today } from '../../utils/format'
import { handleApiError } from '../../utils/errors'
import { tx } from '../../i18n'

const profileSchema = z
  .object({
    first_name: z.string().trim().min(2, tx('Adınızı girin')),
    last_name: z.string().trim().min(2, tx('Soyadınızı girin')),
    phone: z.string().trim().refine((v) => !v || /^[0-9+()\s-]{10,20}$/.test(v), tx('Geçerli bir telefon numarası girin')),
    birth_date: z.date().nullable().refine((d) => !d || differenceInYears(today(), d) >= 18, tx('En az 18 yaşında olmalısınız')),
    license_date: z.date().nullable().refine((d) => !d || d <= today(), tx('Ehliyet tarihi gelecekte olamaz')),
  })
  .superRefine((v, ctx) => {
    if (v.birth_date && v.license_date && differenceInYears(v.license_date, v.birth_date) < 18) {
      ctx.addIssue({ code: 'custom', path: ['license_date'], message: tx('Ehliyet tarihi 18. yaş gününüzden önce olamaz') })
    }
  })

const passwordSchema = z
  .object({
    old_password: z.string().min(1, tx('Mevcut parolanızı girin')),
    new_password: z.string().min(8, tx('Yeni parola en az 8 karakter olmalı')),
    new_password2: z.string().min(1, tx('Yeni parolayı tekrar girin')),
  })
  .refine((v) => v.new_password === v.new_password2, { path: ['new_password2'], message: tx('Parolalar eşleşmiyor') })

function Card({ title, description, children }) {
  return (
    <section className="rounded-md border border-border bg-white p-6 shadow-card">
      <h2 className="text-lg font-semibold text-text">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function ProfileForm({ user, onSaved }) {
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting, isDirty }, reset } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      first_name: user.first_name, last_name: user.last_name, phone: user.phone ?? '',
      birth_date: fromApiDate(user.birth_date), license_date: fromApiDate(user.license_date),
    },
  })
  const onSubmit = async (v) => {
    try {
      const saved = await updateMe({ ...v, birth_date: v.birth_date ? toApiDate(v.birth_date) : null, license_date: v.license_date ? toApiDate(v.license_date) : null })
      onSaved(saved)
      reset(v)
      toast.success(tx('Bilgileriniz güncellendi.'))
    } catch (error) {
      handleApiError(error, { setError, fields: ['first_name', 'last_name', 'phone', 'birth_date', 'license_date'] })
    }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 sm:grid-cols-2">
      <Input label={tx('Ad')} required autoComplete="given-name" {...register('first_name')} error={errors.first_name?.message} />
      <Input label={tx('Soyad')} required autoComplete="family-name" {...register('last_name')} error={errors.last_name?.message} />
      <Input label={tx('E-posta')} value={user.email} disabled hint={tx('E-posta değiştirilemez')} className="sm:col-span-2" />
      <Input label={tx('Telefon')} type="tel" icon={Phone} autoComplete="tel" {...register('phone')} error={errors.phone?.message} className="sm:col-span-2" />
      <Controller control={control} name="birth_date" render={({ field }) => (
        <DatePicker label={tx('Doğum tarihi')} value={field.value} onChange={field.onChange} maxDate={today()} showYearDropdown showMonthDropdown dropdownMode="select" error={errors.birth_date?.message} />
      )} />
      <Controller control={control} name="license_date" render={({ field }) => (
        <DatePicker label={tx('Ehliyet alım tarihi')} value={field.value} onChange={field.onChange} maxDate={today()} showYearDropdown showMonthDropdown dropdownMode="select"
          hint={tx('Araç kategorisi kuralları için kullanılır')} error={errors.license_date?.message} />
      )} />
      <div className="sm:col-span-2"><Button type="submit" loading={isSubmitting} disabled={!isDirty}>{tx('Değişiklikleri kaydet')}</Button></div>
    </form>
  )
}

function PasswordForm() {
  const { register, control, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { old_password: '', new_password: '', new_password2: '' },
  })
  const newPassword = useWatch({ control, name: 'new_password' })
  const onSubmit = async (v) => {
    try {
      const tokens = await changePassword({ old_password: v.old_password, new_password: v.new_password })
      tokenStore.setTokens(tokens)
      reset()
      toast.success(tx('Parolanız değişti. Diğer cihazlardaki oturumlar kapatıldı.'))
    } catch (error) {
      handleApiError(error, { setError, fields: ['old_password', 'new_password'] })
    }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <Input label={tx('Mevcut parola')} type="password" icon={Lock} autoComplete="current-password" required {...register('old_password')} error={errors.old_password?.message} />
      <div>
        <Input label={tx('Yeni parola')} type="password" icon={Lock} autoComplete="new-password" required {...register('new_password')} error={errors.new_password?.message} />
        <PasswordStrength password={newPassword} />
      </div>
      <Input label={tx('Yeni parola (tekrar)')} type="password" icon={Lock} autoComplete="new-password" required {...register('new_password2')} error={errors.new_password2?.message} />
      <Button type="submit" variant="outline" loading={isSubmitting}>{tx('Parolayı değiştir')}</Button>
    </form>
  )
}

export default function Profile() {
  const { user, role, setUser } = useAuth()
  if (!user) return null
  return (
    <>
      <Seo title={tx('Profilim')} noIndex />
      <PageBanner title={tx('Profilim')} description={tx('Kişisel bilgilerinizi ve parolanızı yönetin.')} breadcrumbs={[{ label: tx('Ana sayfa'), to: ROUTES.HOME }, { label: tx('Profilim') }]} />
      <Container className="py-10">
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <Card title={tx('Kişisel bilgiler')} description={tx('Doğum ve ehliyet tarihiniz, kiralamada kategori kurallarını denetlemek için kullanılır.')}>
            <ProfileForm key={user.id} user={user} onSaved={setUser} />
          </Card>
          <div className="space-y-6">
            <section className="rounded-md border border-border bg-surface p-6">
              <p className="text-sm text-muted">{tx('Hesap')}</p>
              <p className="mt-1 font-semibold text-text">{user.email}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone="accent">{ROLE_LABELS[role]}</Badge>
                {user.branch && <span className="text-sm text-muted">{user.branch.name}</span>}
              </div>
              <p className="mt-3 text-xs text-muted">{tx('Üyelik:')} {formatDate(user.date_joined)}</p>
            </section>
            <Card title={tx('Parola değiştir')} description={tx('Değiştirince diğer cihazlardaki oturumlarınız kapanır.')}>
              <PasswordForm />
            </Card>
          </div>
        </div>
      </Container>
    </>
  )
}

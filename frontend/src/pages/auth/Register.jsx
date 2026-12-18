import { Link, useNavigate } from 'react-router-dom'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock, Mail, Phone } from 'lucide-react'
import toast from 'react-hot-toast'
import AuthShell from '../../components/auth/AuthShell'
import { Button, DatePicker, Input, Seo } from '../../components/ui'
import PasswordStrength from '../../components/ui/PasswordStrength'
import { useAuth } from '../../hooks/useAuth'
import { registerSchema } from '../../schemas/auth'
import { ROUTES, verifyEmailPath } from '../../utils/constants'
import { handleApiError } from '../../utils/errors'
import { toApiDate, today } from '../../utils/format'

const BIRTH_OPEN_DATE = new Date(2000, 0, 1)

const FIELDS = ['first_name', 'last_name', 'email', 'phone', 'birth_date', 'license_date', 'password', 'password2']

export default function Register() {
  const { register: registerUser } = useAuth()
  const navigate = useNavigate()
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: { first_name: '', last_name: '', email: '', phone: '', password: '', password2: '', kvkk: false },
  })
  const password = useWatch({ control, name: 'password' })

  const onSubmit = async (v) => {
    try {
      const created = await registerUser({
        first_name: v.first_name.trim(),
        last_name: v.last_name.trim(),
        email: v.email.trim(),
        phone: v.phone.trim(),
        birth_date: toApiDate(v.birth_date),
        license_date: toApiDate(v.license_date),
        password: v.password,
        password2: v.password2,
      })
      toast.success('Hesabınız oluşturuldu. E-postanıza gelen kodla hesabınızı doğrulayın.')
      navigate(verifyEmailPath(created.email), { state: { emailSent: created.email_sent } })
    } catch (error) {
      handleApiError(error, { setError, fields: FIELDS })
    }
  }

  return (
    <AuthShell
      wide
      title="Hesap oluştur"
      subtitle="Birkaç bilgiyle hemen rezervasyon yapmaya başla."
      footer={<>Zaten hesabın var mı? <Link to={ROUTES.LOGIN} className="font-semibold text-primary hover:underline">Giriş yap</Link></>}
    >
      <Seo title="Kayıt Ol" />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Ad" autoComplete="given-name" placeholder="Adınız" required {...register('first_name')} error={errors.first_name?.message} />
          <Input label="Soyad" autoComplete="family-name" placeholder="Soyadınız" required {...register('last_name')} error={errors.last_name?.message} />
        </div>
        <Input label="E-posta" type="email" autoComplete="email" icon={Mail} placeholder="ornek@mail.com" required {...register('email')} error={errors.email?.message} />
        <Input label="Telefon" type="tel" autoComplete="tel" icon={Phone} placeholder="05xx xxx xx xx" hint="İsteğe bağlı" {...register('phone')} error={errors.phone?.message} />

        <div className="grid gap-5 sm:grid-cols-2">
          <Controller control={control} name="birth_date" render={({ field }) => (
            <DatePicker label="Doğum tarihi" required value={field.value} onChange={field.onChange} onBlur={field.onBlur}
              maxDate={today()} showYearDropdown showMonthDropdown dropdownMode="select" openToDate={BIRTH_OPEN_DATE}
              hint="En az 18 yaşında olmalısınız" error={errors.birth_date?.message} />
          )} />
          <Controller control={control} name="license_date" render={({ field }) => (
            <DatePicker label="Ehliyet alım tarihi" required value={field.value} onChange={field.onChange} onBlur={field.onBlur}
              maxDate={today()} showYearDropdown showMonthDropdown dropdownMode="select"
              hint="Araç kategorisi kuralları için gerekli" error={errors.license_date?.message} />
          )} />
        </div>

        <div>
          <Input label="Parola" type="password" autoComplete="new-password" icon={Lock} placeholder="En az 8 karakter" required {...register('password')} error={errors.password?.message} />
          <PasswordStrength password={password} />
        </div>
        <Input label="Parola (tekrar)" type="password" autoComplete="new-password" icon={Lock} placeholder="Parolanızı tekrar girin" required {...register('password2')} error={errors.password2?.message} />

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm text-text">
            <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 rounded accent-primary" {...register('kvkk')} aria-invalid={errors.kvkk ? true : undefined} />
            <span>
              <Link to={ROUTES.KVKK} target="_blank" className="font-semibold text-primary underline">KVKK Aydınlatma Metni</Link>'ni okudum ve{' '}
              <Link to={ROUTES.TERMS} target="_blank" className="font-semibold text-primary underline">Kiralama Koşulları</Link>'nı kabul ediyorum.
            </span>
          </label>
          {errors.kvkk && <p role="alert" className="mt-1.5 text-sm font-medium text-danger">{errors.kvkk.message}</p>}
        </div>

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>Hesap Oluştur</Button>
        <p className="text-center text-sm text-muted">Aracınızı kiraya vermek mi istiyorsunuz? <Link to={ROUTES.OWNER_PROGRAM} className="font-semibold text-primary hover:underline">Araç sahibi hesabı açın</Link></p>
      </form>
    </AuthShell>
  )
}

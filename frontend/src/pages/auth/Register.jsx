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
import { enOnly, tx } from '../../i18n'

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
      toast.success(tx('Hesabınız oluşturuldu. E-postanıza gelen kodla hesabınızı doğrulayın.'))
      navigate(verifyEmailPath(created.email), { state: { emailSent: created.email_sent } })
    } catch (error) {
      handleApiError(error, { setError, fields: FIELDS })
    }
  }

  return (
    <AuthShell
      wide
      title={tx('Hesap oluştur')}
      subtitle={tx('Birkaç bilgiyle hemen rezervasyon yapmaya başla.')}
      footer={<>{tx('Zaten hesabın var mı?')} <Link to={ROUTES.LOGIN} className="font-semibold text-primary hover:underline">{tx('Giriş yap')}</Link></>}
    >
      <Seo title={tx('Kayıt Ol')} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label={tx('Ad')} autoComplete="given-name" placeholder={tx('Adınız')} required {...register('first_name')} error={errors.first_name?.message} />
          <Input label={tx('Soyad')} autoComplete="family-name" placeholder={tx('Soyadınız')} required {...register('last_name')} error={errors.last_name?.message} />
        </div>
        <Input label={tx('E-posta')} type="email" autoComplete="email" icon={Mail} placeholder="ornek@mail.com" required {...register('email')} error={errors.email?.message} />
        <Input label={tx('Telefon')} type="tel" autoComplete="tel" icon={Phone} placeholder="05xx xxx xx xx" hint={tx('İsteğe bağlı')} {...register('phone')} error={errors.phone?.message} />

        <div className="grid gap-5 sm:grid-cols-2">
          <Controller control={control} name="birth_date" render={({ field }) => (
            <DatePicker label={tx('Doğum tarihi')} required value={field.value} onChange={field.onChange} onBlur={field.onBlur}
              maxDate={today()} showYearDropdown showMonthDropdown dropdownMode="select" openToDate={BIRTH_OPEN_DATE}
              hint={tx('En az 18 yaşında olmalısınız')} error={errors.birth_date?.message} />
          )} />
          <Controller control={control} name="license_date" render={({ field }) => (
            <DatePicker label={tx('Ehliyet alım tarihi')} required value={field.value} onChange={field.onChange} onBlur={field.onBlur}
              maxDate={today()} showYearDropdown showMonthDropdown dropdownMode="select"
              hint={tx('Araç kategorisi kuralları için gerekli')} error={errors.license_date?.message} />
          )} />
        </div>

        <div>
          <Input label={tx('Parola')} type="password" autoComplete="new-password" icon={Lock} placeholder={tx('En az 8 karakter')} required {...register('password')} error={errors.password?.message} />
          <PasswordStrength password={password} />
        </div>
        <Input label={tx('Parola (tekrar)')} type="password" autoComplete="new-password" icon={Lock} placeholder={tx('Parolanızı tekrar girin')} required {...register('password2')} error={errors.password2?.message} />

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm text-text">
            <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 rounded accent-primary" {...register('kvkk')} aria-invalid={errors.kvkk ? true : undefined} />
            <span>
              {enOnly('I have read the ')}<Link to={ROUTES.KVKK} target="_blank" className="font-semibold text-primary underline">{tx('KVKK Aydınlatma Metni')}</Link>{tx('\'ni okudum ve')}{' '}
              <Link to={ROUTES.TERMS} target="_blank" className="font-semibold text-primary underline">{tx('Kiralama Koşulları')}</Link>{tx('\'nı kabul ediyorum.')}
            </span>
          </label>
          {errors.kvkk && <p role="alert" className="mt-1.5 text-sm font-medium text-danger">{errors.kvkk.message}</p>}
        </div>

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>{tx('Hesap Oluştur')}</Button>
        <p className="text-center text-sm text-muted">{tx('Aracınızı kiraya vermek mi istiyorsunuz?')} <Link to={ROUTES.OWNER_PROGRAM} className="font-semibold text-primary hover:underline">{tx('Araç sahibi hesabı açın')}</Link></p>
      </form>
    </AuthShell>
  )
}

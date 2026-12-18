import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock, Mail } from 'lucide-react'
import toast from 'react-hot-toast'
import AuthShell from '../../components/auth/AuthShell'
import { Button, Input, Seo } from '../../components/ui'
import { useAuth } from '../../hooks/useAuth'
import { loginSchema } from '../../schemas/auth'
import { resendVerification } from '../../api/auth'
import { ROUTES, verifyEmailPath } from '../../utils/constants'
import { handleApiError, parseApiError } from '../../utils/errors'
import { fullName } from '../../utils/format'
import { tx } from '../../i18n'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState('')
  const { register, handleSubmit, setError, getValues, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: location.state?.email ?? '', password: '' },
  })

  const onSubmit = async (values) => {
    setFormError('')
    try {
      const result = await login(values.email.trim(), values.password)
      if (result.codeRequired) {
        const { challenge, email, emailSent } = result
        navigate(ROUTES.LOGIN_CODE, { state: { challenge, email, emailSent, from: location.state?.from } })
        return
      }
      toast.success(tx('Hoş geldiniz, {result}', { result: fullName(result) }))
    } catch (error) {
      const parsed = parseApiError(error)
      if (parsed.code === 'email_not_verified') {
        const email = values.email.trim()
        const emailSent = await resendVerification(email).then(() => true, () => undefined)
        toast(parsed.message)
        navigate(verifyEmailPath(email), { state: { emailSent, from: location.state?.from } })
        return
      }
      if (parsed.status === 401 || parsed.status === 429) setFormError(parsed.message)
      else handleApiError(error, { setError, fields: ['email', 'password'] })
    }
  }

  return (
    <AuthShell
      title={tx('Giriş yap')}
      subtitle={tx('Rezervasyonlarını yönetmek için hesabına giriş yap.')}
      footer={<>{tx('Hesabın yok mu?')} <Link to={ROUTES.REGISTER} className="font-semibold text-primary hover:underline">{tx('Kayıt ol')}</Link></>}
    >
      <Seo title={tx('Giriş Yap')} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {formError && (
          <div role="alert" className="rounded-sm border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
            {formError}
          </div>
        )}
        <Input label={tx('E-posta')} type="email" autoComplete="email" icon={Mail} placeholder="ornek@mail.com" required {...register('email')} error={errors.email?.message} />
        <div>
          <Input label={tx('Parola')} type="password" autoComplete="current-password" icon={Lock} placeholder={tx('Parolanızı girin')} required {...register('password')} error={errors.password?.message} />
          <div className="mt-2 text-right">
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              onClick={(e) => {
                e.preventDefault()
                navigate(ROUTES.FORGOT_PASSWORD, { state: { email: getValues('email').trim() } })
              }}
              className="text-sm font-semibold text-primary hover:underline">{tx('Şifremi unuttum')}</Link>
          </div>
        </div>
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>{tx('Giriş Yap')}</Button>
      </form>
    </AuthShell>
  )
}

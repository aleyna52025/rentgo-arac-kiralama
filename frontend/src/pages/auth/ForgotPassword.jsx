import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail } from 'lucide-react'
import toast from 'react-hot-toast'
import AuthShell from '../../components/auth/AuthShell'
import CodeForm, { RESEND_SECONDS } from '../../components/auth/CodeForm'
import PasswordStrength from '../../components/ui/PasswordStrength'
import { Button, Input, Seo } from '../../components/ui'
import { requestPasswordReset, resetPassword } from '../../api/auth'
import { ROUTES } from '../../utils/constants'
import { parseApiError } from '../../utils/errors'
import { tx } from '../../i18n'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPassword() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [step, setStep] = useState('email')
  const [emailError, setEmailError] = useState('')
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [pwErrors, setPwErrors] = useState({})

  const sendCode = async (e) => {
    e.preventDefault()
    setFormError('')
    const value = email.trim()
    if (!value) return setEmailError(tx('E-posta adresini girin'))
    if (!EMAIL_RE.test(value)) return setEmailError(tx('Geçerli bir e-posta adresi girin'))
    setEmailError('')
    setSending(true)
    try {
      await requestPasswordReset(value)
      setEmail(value)
      setStep('code')
    } catch (error) {
      const parsed = parseApiError(error)
      if (parsed.fieldErrors.email) setEmailError(parsed.fieldErrors.email[0])
      else setFormError(parsed.message)
    } finally {
      setSending(false)
    }
  }

  const checkPasswords = (reason) => {
    if (reason === 'resend') return ''
    const next = {}
    if (password.length < 8) next.password = tx('Parola en az 8 karakter olmalı')
    if (!password2) next.password2 = tx('Parolayı tekrar girin')
    else if (password !== password2) next.password2 = tx('Parolalar eşleşmiyor')
    setPwErrors(next)
    return Object.keys(next).length ? tx('Yeni parolanızı kontrol edin.') : ''
  }

  const footer = <>{tx('Parolanı hatırladın mı?')} <Link to={ROUTES.LOGIN} className="font-semibold text-primary hover:underline">{tx('Giriş yap')}</Link></>

  if (step === 'email') {
    return (
      <AuthShell title={tx('Şifremi unuttum')} subtitle={tx('Hesabına kayıtlı e-posta adresini gir, parolanı sıfırlaman için sana bir kod gönderelim.')} footer={footer}>
        <Seo title={tx('Şifremi Unuttum')} />
        <form onSubmit={sendCode} noValidate className="space-y-5">
          {formError && (
            <div role="alert" className="rounded-sm border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              {formError}
            </div>
          )}
          <Input label={tx('E-posta')} type="email" autoComplete="email" icon={Mail} placeholder="ornek@mail.com" required autoFocus
            value={email} onChange={(e) => setEmail(e.target.value)} error={emailError} />
          <Button type="submit" size="lg" fullWidth loading={sending}>{tx('Sıfırlama Kodu Gönder')}</Button>
        </form>
      </AuthShell>
    )
  }

  return (
    <AuthShell title={tx('Yeni parolanı belirle')} subtitle={tx('E-postana gelen 6 haneli kodu ve yeni parolanı gir.')} footer={footer}>
      <Seo title={tx('Parola Sıfırlama')} />
      <CodeForm
        notice={<><strong className="break-all">{email}</strong> {tx('adresine kayıtlı bir hesap varsa parola sıfırlama kodu gönderildi. Kod 15 dakika geçerlidir; gelen kutunuzda yoksa spam klasörüne bakın.')}</>}
        initialCooldown={RESEND_SECONDS}
        submitLabel={tx('Parolayı Değiştir')}
        validate={checkPasswords}
        onResend={() => requestPasswordReset(email)}
        onVerify={async (code) => {
          await resetPassword({ email, code, new_password: password })
          toast.success(tx('Parolanız değiştirildi. Yeni parolanızla giriş yapabilirsiniz.'))
          navigate(ROUTES.LOGIN, { replace: true, state: { email } })
        }}
        onError={(parsed) => {
          const messages = parsed.fieldErrors.new_password
          if (!messages) return false
          setPwErrors({ password: messages.join(' ') })
          return true
        }}
        beforeCode={(
          <button type="button" onClick={() => setStep('email')} className="text-sm font-semibold text-primary hover:underline">
            {tx('E-posta adresini değiştir')}
          </button>
        )}
        afterCode={(
          <>
            <div>
              <Input label={tx('Yeni parola')} type="password" autoComplete="new-password" icon={Lock} placeholder={tx('En az 8 karakter')} required
                value={password} onChange={(e) => setPassword(e.target.value)} error={pwErrors.password} />
              <PasswordStrength password={password} />
            </div>
            <Input label={tx('Yeni parola (tekrar)')} type="password" autoComplete="new-password" icon={Lock} placeholder={tx('Yeni parolanızı tekrar girin')} required
              value={password2} onChange={(e) => setPassword2(e.target.value)} error={pwErrors.password2} />
          </>
        )}
      />
    </AuthShell>
  )
}

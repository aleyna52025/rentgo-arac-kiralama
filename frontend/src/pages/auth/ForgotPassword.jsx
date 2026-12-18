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
    if (!value) return setEmailError('E-posta adresini girin')
    if (!EMAIL_RE.test(value)) return setEmailError('Geçerli bir e-posta adresi girin')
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
    if (password.length < 8) next.password = 'Parola en az 8 karakter olmalı'
    if (!password2) next.password2 = 'Parolayı tekrar girin'
    else if (password !== password2) next.password2 = 'Parolalar eşleşmiyor'
    setPwErrors(next)
    return Object.keys(next).length ? 'Yeni parolanızı kontrol edin.' : ''
  }

  const footer = <>Parolanı hatırladın mı? <Link to={ROUTES.LOGIN} className="font-semibold text-primary hover:underline">Giriş yap</Link></>

  if (step === 'email') {
    return (
      <AuthShell title="Şifremi unuttum" subtitle="Hesabına kayıtlı e-posta adresini gir, parolanı sıfırlaman için sana bir kod gönderelim." footer={footer}>
        <Seo title="Şifremi Unuttum" />
        <form onSubmit={sendCode} noValidate className="space-y-5">
          {formError && (
            <div role="alert" className="rounded-sm border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              {formError}
            </div>
          )}
          <Input label="E-posta" type="email" autoComplete="email" icon={Mail} placeholder="ornek@mail.com" required autoFocus
            value={email} onChange={(e) => setEmail(e.target.value)} error={emailError} />
          <Button type="submit" size="lg" fullWidth loading={sending}>Sıfırlama Kodu Gönder</Button>
        </form>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Yeni parolanı belirle" subtitle="E-postana gelen 6 haneli kodu ve yeni parolanı gir." footer={footer}>
      <Seo title="Parola Sıfırlama" />
      <CodeForm
        notice={<><strong className="break-all">{email}</strong> adresine kayıtlı bir hesap varsa parola sıfırlama kodu gönderildi. Kod 15 dakika geçerlidir; gelen kutunuzda yoksa spam klasörüne bakın.</>}
        initialCooldown={RESEND_SECONDS}
        submitLabel="Parolayı Değiştir"
        validate={checkPasswords}
        onResend={() => requestPasswordReset(email)}
        onVerify={async (code) => {
          await resetPassword({ email, code, new_password: password })
          toast.success('Parolanız değiştirildi. Yeni parolanızla giriş yapabilirsiniz.')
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
            E-posta adresini değiştir
          </button>
        )}
        afterCode={(
          <>
            <div>
              <Input label="Yeni parola" type="password" autoComplete="new-password" icon={Lock} placeholder="En az 8 karakter" required
                value={password} onChange={(e) => setPassword(e.target.value)} error={pwErrors.password} />
              <PasswordStrength password={password} />
            </div>
            <Input label="Yeni parola (tekrar)" type="password" autoComplete="new-password" icon={Lock} placeholder="Yeni parolanızı tekrar girin" required
              value={password2} onChange={(e) => setPassword2(e.target.value)} error={pwErrors.password2} />
          </>
        )}
      />
    </AuthShell>
  )
}

import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Mail } from 'lucide-react'
import toast from 'react-hot-toast'
import AuthShell from '../../components/auth/AuthShell'
import CodeForm, { RESEND_SECONDS } from '../../components/auth/CodeForm'
import { Input, Seo } from '../../components/ui'
import { resendVerification } from '../../api/auth'
import { useAuth } from '../../hooks/useAuth'
import { ROUTES } from '../../utils/constants'
import { fullName } from '../../utils/format'
import { tx } from '../../i18n'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function VerifyEmail() {
  const { verifyEmail } = useAuth()
  const location = useLocation()
  const [params] = useSearchParams()
  const initialEmail = params.get('email') ?? ''
  const [email, setEmail] = useState(initialEmail)
  const emailSent = location.state?.emailSent

  const notice = emailSent === false
    ? tx('Kod şu anda gönderilemedi. Birazdan "Kodu yeniden gönder" ile tekrar deneyin.')
    : <>{tx('Doğrulama kodu')} {initialEmail ? <strong className="break-all">{initialEmail}</strong> : tx('e-posta adresinize')} {tx('gönderildi. Kod 15 dakika geçerlidir; gelen kutunuzda yoksa spam klasörüne bakın.')}</>

  return (
    <AuthShell
      title={tx('E-postanı doğrula')}
      subtitle={tx('Hesabını kullanmaya başlamak için e-postana gönderdiğimiz 6 haneli kodu gir.')}
      footer={<>{tx('Yanlış adres mi girdin?')} <Link to={ROUTES.REGISTER} className="font-semibold text-primary hover:underline">{tx('Yeniden kayıt ol')}</Link></>}
    >
      <Seo title={tx('E-posta Doğrulama')} />
      <CodeForm
        notice={notice}
        initialCooldown={emailSent ? RESEND_SECONDS : 0}
        validate={() => (EMAIL_RE.test(email.trim()) ? '' : tx('Geçerli bir e-posta adresi girin.'))}
        onVerify={async (code) => {
          const user = await verifyEmail(email.trim(), code)
          toast.success(tx('E-posta adresiniz doğrulandı. Hoş geldiniz, {user}', { user: fullName(user) }))
        }}
        onResend={() => resendVerification(email.trim())}
        beforeCode={!initialEmail && (
          <Input label={tx('E-posta')} type="email" autoComplete="email" icon={Mail} placeholder="ornek@mail.com" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
        )}
      />
    </AuthShell>
  )
}

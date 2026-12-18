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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function VerifyEmail() {
  const { verifyEmail } = useAuth()
  const location = useLocation()
  const [params] = useSearchParams()
  const initialEmail = params.get('email') ?? ''
  const [email, setEmail] = useState(initialEmail)
  const emailSent = location.state?.emailSent

  const notice = emailSent === false
    ? 'Kod şu anda gönderilemedi. Birazdan "Kodu yeniden gönder" ile tekrar deneyin.'
    : <>Doğrulama kodu {initialEmail ? <strong className="break-all">{initialEmail}</strong> : 'e-posta adresinize'} gönderildi. Kod 15 dakika geçerlidir; gelen kutunuzda yoksa spam klasörüne bakın.</>

  return (
    <AuthShell
      title="E-postanı doğrula"
      subtitle="Hesabını kullanmaya başlamak için e-postana gönderdiğimiz 6 haneli kodu gir."
      footer={<>Yanlış adres mi girdin? <Link to={ROUTES.REGISTER} className="font-semibold text-primary hover:underline">Yeniden kayıt ol</Link></>}
    >
      <Seo title="E-posta Doğrulama" />
      <CodeForm
        notice={notice}
        initialCooldown={emailSent ? RESEND_SECONDS : 0}
        validate={() => (EMAIL_RE.test(email.trim()) ? '' : 'Geçerli bir e-posta adresi girin.')}
        onVerify={async (code) => {
          const user = await verifyEmail(email.trim(), code)
          toast.success(`E-posta adresiniz doğrulandı. Hoş geldiniz, ${fullName(user)}`)
        }}
        onResend={() => resendVerification(email.trim())}
        beforeCode={!initialEmail && (
          <Input label="E-posta" type="email" autoComplete="email" icon={Mail} placeholder="ornek@mail.com" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
        )}
      />
    </AuthShell>
  )
}

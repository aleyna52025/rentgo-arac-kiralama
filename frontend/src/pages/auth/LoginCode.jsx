import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import AuthShell from '../../components/auth/AuthShell'
import CodeForm, { RESEND_SECONDS } from '../../components/auth/CodeForm'
import { Seo } from '../../components/ui'
import { resendLoginCode } from '../../api/auth'
import { useAuth } from '../../hooks/useAuth'
import { ROUTES } from '../../utils/constants'
import { fullName } from '../../utils/format'
import { tx } from '../../i18n'

export default function LoginCode() {
  const { verifyLogin } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { challenge, email, emailSent, from } = location.state ?? {}
  if (!challenge) return <Navigate to={ROUTES.LOGIN} replace />

  const notice = emailSent === false
    ? tx('Kod şu anda gönderilemedi. Birazdan "Kodu yeniden gönder" ile tekrar deneyin.')
    : <>{tx('Giriş kodu')} <strong className="break-all">{email}</strong> {tx('adresine gönderildi. Kod 15 dakika geçerlidir; gelen kutunuzda yoksa spam klasörüne bakın.')}</>

  return (
    <AuthShell
      title={tx('Giriş kodunu gir')}
      subtitle={tx('Hesabının güvenliği için e-postana gönderdiğimiz 6 haneli kodu gir.')}
      footer={<>{tx('Farklı bir hesapla mı gireceksin?')} <Link to={ROUTES.LOGIN} state={{ from }} className="font-semibold text-primary hover:underline">{tx('Giriş sayfasına dön')}</Link></>}
    >
      <Seo title={tx('Giriş Kodu')} />
      <CodeForm
        notice={notice}
        initialCooldown={emailSent ? RESEND_SECONDS : 0}
        onVerify={async (code) => {
          const user = await verifyLogin(challenge, code)
          toast.success(tx('Hoş geldiniz, {user}', { user: fullName(user) }))
        }}
        onResend={() => resendLoginCode(challenge)}
        onError={(parsed) => {
          if (parsed.code !== 'login_expired') return false
          toast.error(parsed.message)
          navigate(ROUTES.LOGIN, { replace: true, state: { from } })
          return true
        }}
      />
    </AuthShell>
  )
}

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BadgeCheck, Camera, ClipboardList, Lock, Mail, Phone, ShieldCheck, Wallet } from 'lucide-react'
import toast from 'react-hot-toast'
import { getCommission, registerOwner } from '../../api/owner'
import { RevealGroup, RevealItem } from '../../components/motion/Reveal'
import { Button, Container, Input, PageBanner, Seo } from '../../components/ui'
import PasswordStrength from '../../components/ui/PasswordStrength'
import { useAuth } from '../../hooks/useAuth'
import { ownerRegisterSchema } from '../../schemas/auth'
import { APP_NAME, ROLES, ROUTES, homeForRole, verifyEmailPath } from '../../utils/constants'
import { handleApiError } from '../../utils/errors'
import { formatPercent, formatPrice } from '../../utils/format'
import { enOnly, tx, txCount } from '../../i18n'

const DEFAULT_RATE = 20

const STEPS = [
  { icon: ClipboardList, title: tx('Başvurunu yap'), text: tx('Aracının bilgilerini ve fotoğrafını gönder, sana en yakın şubeyi seç, günlük kiralama bedelini sen belirle.') },
  { icon: BadgeCheck, title: tx('Şube onaylasın'), text: tx('Seçtiğin şubenin yetkilisi başvurunu inceler. Onaylanan araç aynı gün filoya eklenir ve kiralanmaya başlar.') },
  { icon: Wallet, title: tx('Her kiralamadan kazan'), text: tx('Müşteri bulma, teslim, iade ve ödeme süreçlerini biz yürütürüz. Kiralama bedelinin komisyon sonrası kalanı senindir.') },
]

const FIELDS = ['first_name', 'last_name', 'email', 'phone', 'password', 'password2']

function EarningsCalculator({ rate }) {
  const [daily, setDaily] = useState(1800)
  const [days, setDays] = useState(12)
  const gross = daily * days
  const commission = Math.round(gross * rate) / 100
  return (
    <div className="rounded-md border border-border bg-white p-6 shadow-card">
      <h2 className="text-lg font-semibold text-text">{tx('Ne kadar kazanırım?')}</h2>
      <p className="mt-1 text-sm text-muted">{tx('Aylık tahmini kazancınızı hesaplayın.')}</p>
      <div className="mt-5 space-y-5">
        <div>
          <label htmlFor="calc-daily" className="flex justify-between text-[13px] font-medium text-text">{tx('Günlük kiralama bedeli')} <span className="font-semibold">{formatPrice(daily, { round: true })}</span></label>
          <input id="calc-daily" type="range" min="800" max="8000" step="50" value={daily} onChange={(e) => setDaily(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </div>
        <div>
          <label htmlFor="calc-days" className="flex justify-between text-[13px] font-medium text-text">{tx('Ayda kiralanan gün')} <span className="font-semibold">{days} {txCount(days, 'gün')}</span></label>
          <input id="calc-days" type="range" min="1" max="30" value={days} onChange={(e) => setDays(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </div>
      </div>
      <dl className="mt-6 space-y-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between"><dt className="text-muted">{tx('Kiralama bedeli')}</dt><dd className="text-text">{formatPrice(gross, { round: true })}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">{APP_NAME} {tx('komisyonu')} ({formatPercent(rate)})</dt><dd className="text-text">−{formatPrice(commission)}</dd></div>
        <div className="flex justify-between border-t border-border pt-2 text-base"><dt className="font-semibold text-text">{tx('Size kalan')}</dt><dd className="font-bold text-primary">{formatPrice(gross - commission)}</dd></div>
      </dl>
    </div>
  )
}

function OwnerRegisterForm() {
  const navigate = useNavigate()
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(ownerRegisterSchema),
    mode: 'onTouched',
    defaultValues: { first_name: '', last_name: '', email: '', phone: '', password: '', password2: '', kvkk: false },
  })
  const password = useWatch({ control, name: 'password' })

  const onSubmit = async (v) => {
    const payload = { first_name: v.first_name.trim(), last_name: v.last_name.trim(), email: v.email.trim(), phone: v.phone.trim(), password: v.password, password2: v.password2 }
    try {
      const created = await registerOwner(payload)
      toast.success(tx('Hesabınız oluşturuldu. E-postanıza gelen kodla hesabınızı doğrulayın.'))
      navigate(verifyEmailPath(created.email), {
        state: { emailSent: created.email_sent, from: { pathname: ROUTES.OWNER_NEW_APPLICATION } },
      })
    } catch (error) {
      handleApiError(error, { setError, fields: FIELDS })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label={tx('Ad')} autoComplete="given-name" placeholder={tx('Adınız')} required {...register('first_name')} error={errors.first_name?.message} />
        <Input label={tx('Soyad')} autoComplete="family-name" placeholder={tx('Soyadınız')} required {...register('last_name')} error={errors.last_name?.message} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label={tx('E-posta')} type="email" autoComplete="email" icon={Mail} placeholder="ornek@mail.com" required {...register('email')} error={errors.email?.message} />
        <Input label={tx('Cep telefonu')} type="tel" autoComplete="tel" icon={Phone} placeholder="05xx xxx xx xx" required hint={tx('Şube yetkilisi sizinle bu numaradan iletişime geçer')} {...register('phone')} error={errors.phone?.message} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Input label={tx('Parola')} type="password" autoComplete="new-password" icon={Lock} placeholder={tx('En az 8 karakter')} required {...register('password')} error={errors.password?.message} />
          <PasswordStrength password={password} />
        </div>
        <Input label={tx('Parola (tekrar)')} type="password" autoComplete="new-password" icon={Lock} placeholder={tx('Parolanızı tekrar girin')} required {...register('password2')} error={errors.password2?.message} />
      </div>
      <div>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-text">
          <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 rounded accent-primary" {...register('kvkk')} aria-invalid={errors.kvkk ? true : undefined} />
          <span>{enOnly('I have read the ')}<Link to={ROUTES.KVKK} target="_blank" className="font-semibold text-primary underline">{tx('KVKK Aydınlatma Metni')}</Link>{tx('\'ni okudum, araç sahibi program koşullarını kabul ediyorum.')}</span>
        </label>
        {errors.kvkk && <p role="alert" className="mt-1.5 text-sm font-medium text-danger">{errors.kvkk.message}</p>}
      </div>
      <Button type="submit" size="lg" fullWidth loading={isSubmitting}>{tx('Araç sahibi hesabı oluştur')}</Button>
      <p className="text-center text-sm text-muted">{tx('Zaten araç sahibi hesabınız var mı?')} <Link to={ROUTES.LOGIN} className="font-semibold text-primary hover:underline">{tx('Giriş yapın')}</Link></p>
    </form>
  )
}

function JoinPanel() {
  const { isAuthenticated, role } = useAuth()
  if (isAuthenticated && role === ROLES.OWNER) {
    return (
      <div className="space-y-4">
        <p className="text-text">{tx('Araç sahibi hesabınızla giriş yaptınız. Yeni bir araç ekleyebilir veya başvurularınızı takip edebilirsiniz.')}</p>
        <div className="flex flex-wrap gap-3">
          <Button as={Link} to={ROUTES.OWNER_NEW_APPLICATION} rightIcon={<ArrowRight size={16} />}>{tx('Yeni araç başvurusu')}</Button>
          <Button as={Link} to={ROUTES.OWNER} variant="outline">{tx('Panelime git')}</Button>
        </div>
      </div>
    )
  }
  if (isAuthenticated) {
    return (
      <div className="space-y-4">
        <p className="text-text">{tx('Araç kiraya vermek için ayrı bir')} <strong>{tx('araç sahibi hesabı')}</strong> {tx('gerekir. Çıkış yapıp farklı bir e-posta adresiyle bu sayfadan hesap açabilirsiniz.')}</p>
        <Button as={Link} to={homeForRole(role)} variant="outline">{tx('Hesabıma dön')}</Button>
      </div>
    )
  }
  return <OwnerRegisterForm />
}

export default function OwnerProgram() {
  const commission = useQuery({ queryKey: ['owner', 'commission'], queryFn: getCommission, staleTime: 60 * 60 * 1000 })
  const rate = Number(commission.data?.commission_rate ?? DEFAULT_RATE)

  return (
    <>
      <Seo title={tx('Aracını Kiraya Ver')} description={tx('Aracınızı {APP_NAME} filosuna ekleyin, her kiralamadan kazanın.', { APP_NAME })} />
      <PageBanner
        title={tx('Aracını kiraya ver, kazanmaya başla')}
        description={tx('Boşta duran aracınızı en yakın {APP_NAME} şubesine kaydedin. Kiralama, teslim ve ödeme süreçlerini biz yönetelim; siz her kiralamadan kazanın.', { APP_NAME })}
        breadcrumbs={[{ label: tx('Ana sayfa'), to: ROUTES.HOME }, { label: tx('Aracını Kiraya Ver') }]}
      />
      <Container className="py-12">
        <RevealGroup as="ol" className="grid gap-8 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <RevealItem as="li" key={title} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><Icon size={20} aria-hidden="true" /></span>
              <div>
                <h2 className="font-semibold text-text"><span className="text-muted">{i + 1}.</span> {title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_24rem]">
          <section className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-text">{tx('Komisyon nasıl hesaplanır?')}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                {APP_NAME}{tx(', her kiralamanın')} <strong className="text-text">{tx('kiralama bedeli')}</strong> {tx('üzerinden')} <strong className="text-text">{formatPercent(rate)}</strong> {tx('komisyon alır; kalan')} <strong className="text-text">{formatPercent(100 - rate)}</strong> {tx('size ödenir. Oran başvuru anında sabitlenir, sonradan değişse bile mevcut aracınız için aynı kalır.')}
              </p>
            </div>
            <ul className="space-y-3 text-sm text-text">
              <li className="flex gap-3"><Wallet size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />{tx('Ek hizmet ücretleri ve kampanya indirimleri')} {APP_NAME}{tx('\'ya aittir; sizin kazancınızı azaltmaz.')}</li>
              <li className="flex gap-3"><Camera size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />{tx('Her teslim ve iadede aracınızın fotoğrafları çekilir, panelinizden görebilirsiniz.')}</li>
              <li className="flex gap-3"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />{tx('Kiracıların kimlik ve ehliyet kontrolleri şubede yapılır; kişisel bilgileri sizinle paylaşılmaz.')}</li>
            </ul>
            <div className="rounded-md border border-border bg-white p-6 shadow-card">
              <h2 className="mb-5 text-lg font-semibold text-text">{tx('Araç sahibi hesabı')}</h2>
              <JoinPanel />
            </div>
          </section>
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <EarningsCalculator rate={rate} />
          </aside>
        </div>
      </Container>
    </>
  )
}

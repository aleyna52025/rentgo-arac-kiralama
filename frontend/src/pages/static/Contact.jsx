import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react'
import { sendContactMessage } from '../../api/contact'
import { Button, Container, Input, PageBanner, Seo, Textarea } from '../../components/ui'
import { useAuth } from '../../hooks/useAuth'
import { contactSchema } from '../../schemas/auth'
import { BRAND } from '../../config/brand'
import { ROUTES } from '../../utils/constants'
import { fullName } from '../../utils/format'
import { handleApiError } from '../../utils/errors'

const INFO = [
  { icon: Phone, label: 'Telefon', value: BRAND.phone },
  { icon: Mail, label: 'E-posta', value: BRAND.email },
  { icon: MapPin, label: 'Adres', value: 'İstanbul, Türkiye' },
  { icon: Clock, label: 'Çalışma saatleri', value: BRAND.supportHours },
]

export default function Contact() {
  const { user } = useAuth()
  const [sent, setSent] = useState(false)
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: user ? fullName(user) : '', email: user?.email ?? '', subject: '', message: '' },
  })

  const mutation = useMutation({
    mutationFn: sendContactMessage,
    onSuccess: () => {
      setSent(true)
      reset({ name: '', email: '', subject: '', message: '' })
    },
    onError: (error) => handleApiError(error, { setError, fields: ['name', 'email', 'subject', 'message'] }),
  })

  return (
    <>
      <Seo title="İletişim" description="Sorularınız, önerileriniz ve destek talepleriniz için bize ulaşın." />
      <PageBanner title="İletişim" description="Mesajınızı bırakın, en kısa sürede dönüş yapalım." breadcrumbs={[{ label: 'Ana sayfa', to: ROUTES.HOME }, { label: 'İletişim' }]} />
      <Container className="py-12">
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <section aria-label="İletişim formu" className="rounded-md border border-border bg-white p-6 shadow-card sm:p-8">
          {sent ? (
            <div role="status" className="flex flex-col items-center py-10 text-center">
              <CheckCircle2 size={56} className="text-success" aria-hidden="true" />
              <h2 className="mt-4 text-2xl font-bold text-text">Mesajınız alındı</h2>
              <p className="mt-2 max-w-sm text-muted">Teşekkür ederiz. Ekibimiz mesajınızı inceleyip size dönüş yapacak.</p>
              <Button variant="outline" className="mt-6" onClick={() => setSent(false)}>Yeni mesaj gönder</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="Ad soyad" autoComplete="name" placeholder="Adınız ve soyadınız" required {...register('name')} error={errors.name?.message} />
                <Input label="E-posta" type="email" autoComplete="email" placeholder="ornek@mail.com" required {...register('email')} error={errors.email?.message} />
              </div>
              <Input label="Konu" placeholder="Örn. Rezervasyon değişikliği" required {...register('subject')} error={errors.subject?.message} />
              <Textarea label="Mesajınız" rows={6} placeholder="Size nasıl yardımcı olabiliriz?" required {...register('message')} error={errors.message?.message} />
              <Button type="submit" size="lg" loading={mutation.isPending}>Mesajı Gönder</Button>
            </form>
          )}
        </section>

        <aside aria-label="İletişim bilgileri" className="space-y-4">
          {INFO.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-4 rounded-md border border-border bg-white p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary"><Icon size={20} aria-hidden="true" /></span>
              <div>
                <p className="text-sm text-muted">{label}</p>
                <p className="font-semibold text-text">{value}</p>
              </div>
            </div>
          ))}
        </aside>
      </div>
      </Container>
    </>
  )
}

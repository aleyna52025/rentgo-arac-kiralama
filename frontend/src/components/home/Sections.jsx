import { Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { ArrowRight, BadgeCheck, CalendarCheck, Car, Headphones, KeyRound, MapPin, Phone, Quote, ShieldCheck, Tag } from 'lucide-react'
import { listVehicleReviews } from '../../api/vehicles'
import { Accordion, Button, Container, StarRating } from '../ui'
import { Reveal, RevealGroup, RevealItem } from '../motion/Reveal'
import { EXTRA_ROUTES } from '../layout/siteNav'
import CampaignCard from './CampaignCard'
import { CAMPAIGNS } from '../../data/campaigns'
import { FAQ_ITEMS } from '../../data/faq'
import { qk, useBranches, useCategories, useVehicleList } from '../../hooks/queries'
import { ROUTES } from '../../utils/constants'
import { formatDate } from '../../utils/format'
import { tx } from '../../i18n'

export function SectionHeading({ title, description, action, id }) {
  return (
    <Reveal className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 id={id} className="text-[28px] font-bold text-text">{title}</h2>
        {description && <p className="mt-2 max-w-2xl text-[15px] text-muted">{description}</p>}
      </div>
      {action}
    </Reveal>
  )
}

export function CampaignStrip() {
  return (
    <section className="py-14" aria-labelledby="camp-title">
      <Container>
        <SectionHeading
          id="camp-title"
          title={tx('Kampanyalar ve avantajlar')}
          action={<Link to={EXTRA_ROUTES.CAMPAIGNS} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">{tx('Tümünü gör')} <ArrowRight size={15} aria-hidden="true" /></Link>}
        />
        <RevealGroup as="ul" className="grid gap-5 md:grid-cols-3">
          {CAMPAIGNS.slice(0, 3).map((c) => <CampaignCard key={c.id} campaign={c} />)}
        </RevealGroup>
      </Container>
    </section>
  )
}

export function CategoryCards() {
  const { data: categories = [], isLoading } = useCategories()
  return (
    <section className="bg-surface py-14" aria-labelledby="cat-title">
      <Container>
        <SectionHeading id="cat-title" title={tx('İhtiyacınıza uygun araç sınıfı')} description={tx('Bütçenize ve yolculuğunuza göre kategoriyi seçin.')} />
        <RevealGroup as="ul" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }, (_, i) => <li key={i} className="h-36 animate-pulse rounded-md bg-surface-alt" aria-hidden="true" />)
            : categories.map((c) => (
                <RevealItem as="li" key={c.id}>
                  <Link
                    to={`${ROUTES.VEHICLES}?category=${c.id}`}
                    className="group flex h-full flex-col rounded-md border border-border bg-white p-5 shadow-card transition-colors hover:border-primary"
                  >
                    <h3 className="text-lg font-semibold text-text">{tx(c.name)}</h3>
                    <p className="mt-1 flex-1 text-sm text-muted">{tx(c.description) || tx('Geniş araç seçenekleri')}</p>
                    <p className="mt-4 text-xs text-muted">
                      {c.min_age}{tx('+ yaş')}{c.min_license_years > 0 ? tx(' · {min_license_years}+ yıl ehliyet', { min_license_years: c.min_license_years }) : ''}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                      {tx('Araçları gör')} <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </RevealItem>
              ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

const WHY = [
  { icon: ShieldCheck, title: tx('Tam kasko seçeneği'), text: tx('Ek hizmet olarak tam kaskoyu ekleyin, yolda içiniz rahat olsun.') },
  { icon: Headphones, title: '7/24 destek', text: tx('Her saat ulaşabileceğiniz destek ekibimiz yanınızda.') },
  { icon: Tag, title: tx('Şeffaf fiyat'), text: tx('Toplam tutarı rezervasyondan önce görürsünüz; gizli ücret yok.') },
  { icon: BadgeCheck, title: tx('Bakımlı filo'), text: tx('Araçlarımız düzenli bakımdan geçer ve teslimde kontrol edilir.') },
]

export function WhyUs() {
  return (
    <section className="py-14" aria-labelledby="why-title">
      <Container>
        <SectionHeading id="why-title" title={tx('Neden RentGo?')} />
        <RevealGroup as="ul" className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map(({ icon: Icon, title, text }) => (
            <RevealItem as="li" key={title} className="flex gap-4">
              <Icon size={28} strokeWidth={1.5} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <h3 className="font-semibold text-text">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

const STEPS = [
  { icon: Car, title: tx('Aracınızı seçin'), text: tx('Şube ve tarihi belirleyin, müsait araçlar arasından size uygun olanı seçin.') },
  { icon: CalendarCheck, title: tx('Rezerve edin ve ödeyin'), text: tx('Ek hizmetleri ekleyin, kuponunuzu uygulayın, ödemenizi tamamlayın.') },
  { icon: KeyRound, title: tx('Anahtarı teslim alın'), text: tx('Onay sonrası seçtiğiniz şubede aracınızı teslim alın ve yola çıkın.') },
]

export function Steps() {
  return (
    <section className="bg-surface py-14" aria-labelledby="steps-title">
      <Container>
        <SectionHeading id="steps-title" title={tx('3 adımda kiralama')} />
        <RevealGroup as="ol" className="grid gap-8 md:grid-cols-3" gap={0.12}>
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <RevealItem as="li" key={title} className="relative">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-base font-bold text-white" aria-hidden="true">{i + 1}</span>
                {i < STEPS.length - 1 && <span className="hidden h-px flex-1 bg-border md:block" aria-hidden="true" />}
              </div>
              <Icon size={22} strokeWidth={1.6} className="mt-5 text-muted" aria-hidden="true" />
              <h3 className="mt-2 text-lg font-semibold text-text">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

export function BranchesPreview() {
  const { data: branches = [] } = useBranches()
  if (!branches.length) return null
  return (
    <section className="py-14" aria-labelledby="branches-title">
      <Container>
        <SectionHeading
          id="branches-title"
          title={tx('Şubelerimiz')}
          description={tx('Aracınızı size en yakın şubeden teslim alın, dilediğiniz şubeye bırakın.')}
          action={<Button as={Link} to={EXTRA_ROUTES.BRANCHES} variant="outline" rightIcon={<ArrowRight size={16} />}>{tx('Tüm şubeler')}</Button>}
        />
        <RevealGroup as="ul" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {branches.slice(0, 4).map((b) => (
            <RevealItem as="li" key={b.id} className="rounded-md border border-border bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">{b.city}</p>
              <h3 className="mt-1 font-semibold text-text">{b.name}</h3>
              <p className="mt-2 flex items-start gap-2 text-sm text-muted"><MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />{b.address}</p>
              {b.phone && <p className="mt-1.5 flex items-center gap-2 text-sm text-muted"><Phone size={15} className="shrink-0" aria-hidden="true" />{b.phone}</p>}
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

export function Testimonials() {
  const { data } = useVehicleList({ ordering: '-created_at' }, 6)
  const vehicles = (data?.results ?? []).filter((v) => v.review_count > 0).slice(0, 4)
  const results = useQueries({
    queries: vehicles.map((v) => ({
      queryKey: qk.reviews(v.id, { page_size: 2, home: true }),
      queryFn: () => listVehicleReviews(v.id, { page_size: 2 }),
      staleTime: 5 * 60_000,
    })),
  })
  const reviews = results
    .flatMap((r, i) => (r.data?.results ?? []).map((rev) => ({ ...rev, vehicle: vehicles[i] })))
    .filter((r) => r.rating >= 4 && r.comment)
    .slice(0, 3)

  if (!reviews.length) return null
  return (
    <section className="bg-surface py-14" aria-labelledby="reviews-title">
      <Container>
        <SectionHeading id="reviews-title" title={tx('Müşterilerimiz ne diyor?')} />
        <RevealGroup as="ul" className="grid gap-5 md:grid-cols-3">
          {reviews.map((r) => (
            <RevealItem as="li" key={r.id} className="flex flex-col rounded-md border border-border bg-white p-6 shadow-card">
              <Quote size={22} className="mb-3 text-primary" aria-hidden="true" />
              <p className="flex-1 leading-relaxed text-text">“{r.comment}”</p>
              <div className="mt-5 border-t border-border pt-4">
                <StarRating value={r.rating} size={15} showValue={false} />
                <p className="mt-1.5 font-semibold text-text">{r.author}</p>
                <p className="text-sm text-muted">{r.vehicle.brand} {r.vehicle.model} · {formatDate(r.created_at)}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </section>
  )
}

export function FaqPreview() {
  return (
    <section className="py-14" aria-labelledby="faq-title">
      <Container className="max-w-4xl">
        <SectionHeading
          id="faq-title"
          title={tx('Merak edilenler')}
          action={<Button as={Link} to={ROUTES.FAQ} variant="outline" rightIcon={<ArrowRight size={16} />}>{tx('Tüm sorular')}</Button>}
        />
        <Reveal>
          <Accordion items={FAQ_ITEMS.slice(0, 4)} />
        </Reveal>
      </Container>
    </section>
  )
}

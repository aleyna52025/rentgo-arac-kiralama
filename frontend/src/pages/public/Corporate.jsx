import { Link } from 'react-router-dom'
import { ArrowRight, CalendarRange, Receipt, UsersRound } from 'lucide-react'
import { RevealGroup, RevealItem } from '../../components/motion/Reveal'
import { Button, Container, PageBanner, Seo } from '../../components/ui'
import { APP_NAME, ROUTES } from '../../utils/constants'

const POINTS = [
  { icon: CalendarRange, title: 'Haftalık ve aylık paketler', text: 'Uzun süreli kiralamalarda süreniz en ucuz paket kombinasyonuyla fiyatlandırılır.' },
  { icon: Receipt, title: 'Şeffaf fiyat', text: 'Toplam tutar, rezervasyonu tamamlamadan önce ek hizmetler dahil olarak gösterilir.' },
  { icon: UsersRound, title: 'Farklı araç sınıfları', text: 'Ekonomiden premiuma kadar ekibinizin ihtiyacına uygun araçlar tek filoda.' },
]

export default function Corporate() {
  return (
    <>
      <Seo title="Kurumsal Kiralama" description={`${APP_NAME} ile şirketiniz için araç kiralama.`} />
      <PageBanner
        title="Kurumsal kiralama"
        description="Şirketiniz ve ekibiniz için esnek süreli araç kiralama."
        breadcrumbs={[{ label: 'Ana sayfa', to: ROUTES.HOME }, { label: 'Kurumsal' }]}
      />
      <Container className="py-12">
        <RevealGroup as="ul" className="grid gap-8 md:grid-cols-3">
          {POINTS.map(({ icon: Icon, title, text }) => (
            <RevealItem as="li" key={title} className="flex gap-4">
              <Icon size={28} strokeWidth={1.5} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <h2 className="font-semibold text-text">{title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
        <div className="mt-12 flex flex-col items-start justify-between gap-4 bg-surface p-6 sm:flex-row sm:items-center">
          <p className="text-text"><span className="font-semibold">Kurumsal bir teklif mi istiyorsunuz?</span> İhtiyacınızı yazın, ekibimiz size dönüş yapsın.</p>
          <div className="flex flex-wrap gap-3">
            <Button as={Link} to={ROUTES.CONTACT} rightIcon={<ArrowRight size={16} />}>Bize ulaşın</Button>
            <Button as={Link} to={ROUTES.VEHICLES} variant="outline">Filoyu inceleyin</Button>
          </div>
        </div>
        <div className="mt-4 flex flex-col items-start justify-between gap-4 border border-border p-6 sm:flex-row sm:items-center">
          <p className="text-text"><span className="font-semibold">Aracınız boşta mı duruyor?</span> En yakın şubemize kaydedin, her kiralamadan kazanın.</p>
          <Button as={Link} to={ROUTES.OWNER_PROGRAM} variant="outline" rightIcon={<ArrowRight size={16} />}>Aracını kiraya ver</Button>
        </div>
      </Container>
    </>
  )
}

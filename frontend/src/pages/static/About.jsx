import { Link } from 'react-router-dom'
import { Gauge, HeartHandshake, Leaf, ShieldCheck } from 'lucide-react'
import { RevealGroup, RevealItem } from '../../components/motion/Reveal'
import { Button, Container, PageBanner, Seo } from '../../components/ui'
import { APP_NAME, ROUTES } from '../../utils/constants'

const VALUES = [
  { icon: ShieldCheck, title: 'Güven', text: 'Şeffaf fiyat, net koşullar ve bakımlı araçlarla her kiralamada içiniz rahat olsun.' },
  { icon: Gauge, title: 'Hız', text: 'Aracınızı birkaç dakikada bulun, rezerve edin ve yola çıkın.' },
  { icon: HeartHandshake, title: 'Müşteri odaklılık', text: 'Destek ekibimiz sorularınız için her zaman yanınızda.' },
  { icon: Leaf, title: 'Sürdürülebilirlik', text: 'Hibrit ve elektrikli araç seçeneklerimizi her geçen gün genişletiyoruz.' },
]

export default function About() {
  return (
    <>
      <Seo title="Hakkımızda" description={`${APP_NAME} hakkında: misyonumuz, değerlerimiz ve hizmet anlayışımız.`} />
      <PageBanner
        title="Kiralamayı sade, şeffaf ve güvenli hale getiriyoruz"
        description={`${APP_NAME}, araç kiralama sürecini baştan sona dijitalleştiren bir platformdur. Amacımız; doğru aracı doğru fiyata, beklemeden ve sürprizsiz sunmaktır.`}
        breadcrumbs={[{ label: 'Ana sayfa', to: ROUTES.HOME }, { label: 'Hakkımızda' }]}
      />

      <Container className="py-14">
        <h2 className="mb-8 text-[28px] font-bold text-text">Değerlerimiz</h2>
        <RevealGroup as="ul" className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(({ icon: Icon, title, text }) => (
            <RevealItem as="li" key={title} className="flex gap-4">
              <Icon size={28} strokeWidth={1.5} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <h3 className="font-semibold text-text">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>

        <div className="mt-14">
          <Button as={Link} to={ROUTES.VEHICLES} size="lg">Araçlarımızı inceleyin</Button>
        </div>
      </Container>
    </>
  )
}

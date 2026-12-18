import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import CampaignCard from '../../components/home/CampaignCard'
import { Reveal, RevealGroup } from '../../components/motion/Reveal'
import { Button, Container, PageBanner, Seo } from '../../components/ui'
import { CAMPAIGNS } from '../../data/campaigns'
import { ROUTES } from '../../utils/constants'

export default function Campaigns() {
  return (
    <>
      <Seo title="Kampanyalar" description="Kupon kodları, paket fiyatlar ve ek hizmet avantajları." />
      <PageBanner
        title="Kampanyalar ve avantajlar"
        description="Rezervasyonunuzda kullanabileceğiniz kupon ve fiyat avantajları."
        breadcrumbs={[{ label: 'Ana sayfa', to: ROUTES.HOME }, { label: 'Kampanyalar' }]}
      />
      <Container className="py-12">
        <RevealGroup as="ul" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CAMPAIGNS.map((c) => <CampaignCard key={c.id} campaign={c} headingLevel="h2" large />)}
        </RevealGroup>
        <Reveal className="mt-12 flex flex-col items-start justify-between gap-4 border border-border p-6 sm:flex-row sm:items-center">
          <p className="text-text"><span className="font-semibold">Kuponu nasıl kullanırım?</span> Rezervasyon adımında kupon alanına kodu yazın; indirim toplam tutara yansır.</p>
          <Button as={Link} to={ROUTES.VEHICLES} rightIcon={<ArrowRight size={16} />}>Araçlara göz at</Button>
        </Reveal>
      </Container>
    </>
  )
}

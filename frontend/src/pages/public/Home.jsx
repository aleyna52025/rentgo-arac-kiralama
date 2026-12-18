import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { BranchesPreview, CampaignStrip, CategoryCards, FaqPreview, Steps, Testimonials, WhyUs } from '../../components/home/Sections'
import FleetShowcase from '../../components/home/FleetShowcase'
import HomeHero from '../../components/home/HomeHero'
import { Seo } from '../../components/ui'
import { ROUTES } from '../../utils/constants'
import { toSearchParams } from '../../utils/vehicleFilters'
import { tx } from '../../i18n'

export default function Home() {
  const navigate = useNavigate()
  const handleSearch = (values) => navigate(`${ROUTES.VEHICLES}?${toSearchParams(values)}`)
  const initial = useMemo(() => ({ age: '25' }), [])

  return (
    <>
      <Seo
        title={tx('Online Araç Kiralama')}
        description={tx('Uygun fiyatlı, şeffaf ve güvenli online araç kiralama. Şubeni ve tarihini seç, müsait araçları gör, dakikalar içinde rezerve et.')}
      />
      <HomeHero initial={initial} onSubmit={handleSearch} />
      <FleetShowcase />
      <CampaignStrip />
      <CategoryCards />
      <WhyUs />
      <Steps />
      <BranchesPreview />
      <Testimonials />
      <FaqPreview />
    </>
  )
}

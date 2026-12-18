import { Link } from 'react-router-dom'
import { Accordion, Button, Container, PageBanner, Seo } from '../../components/ui'
import { FAQ_ITEMS } from '../../data/faq'
import { ROUTES } from '../../utils/constants'

export default function Faq() {
  return (
    <>
      <Seo title="Sıkça Sorulan Sorular" description="Araç kiralama, fiyatlandırma, ödeme ve iptal hakkında merak edilenler." />
      <PageBanner
        title="Sıkça Sorulan Sorular"
        description="Aradığınız cevabı bulamazsanız bize yazın."
        breadcrumbs={[{ label: 'Ana sayfa', to: ROUTES.HOME }, { label: 'Yardım' }]}
      />
      <Container className="max-w-4xl py-12">
        <Accordion items={FAQ_ITEMS} />
        <div className="mt-10 bg-surface p-8 text-center">
          <h2 className="text-lg font-semibold text-text">Hâlâ sorunuz mu var?</h2>
          <p className="mt-1 text-muted">Destek ekibimiz size yardımcı olmaktan memnuniyet duyar.</p>
          <Button as={Link} to={ROUTES.CONTACT} className="mt-5">Bize ulaşın</Button>
        </div>
      </Container>
    </>
  )
}

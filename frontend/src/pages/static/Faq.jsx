import { Link } from 'react-router-dom'
import { Accordion, Button, Container, PageBanner, Seo } from '../../components/ui'
import { FAQ_ITEMS } from '../../data/faq'
import { ROUTES } from '../../utils/constants'
import { tx } from '../../i18n'

export default function Faq() {
  return (
    <>
      <Seo title={tx('Sıkça Sorulan Sorular')} description={tx('Araç kiralama, fiyatlandırma, ödeme ve iptal hakkında merak edilenler.')} />
      <PageBanner
        title={tx('Sıkça Sorulan Sorular')}
        description={tx('Aradığınız cevabı bulamazsanız bize yazın.')}
        breadcrumbs={[{ label: tx('Ana sayfa'), to: ROUTES.HOME }, { label: tx('Yardım') }]}
      />
      <Container className="max-w-4xl py-12">
        <Accordion items={FAQ_ITEMS} />
        <div className="mt-10 bg-surface p-8 text-center">
          <h2 className="text-lg font-semibold text-text">{tx('Hâlâ sorunuz mu var?')}</h2>
          <p className="mt-1 text-muted">{tx('Destek ekibimiz size yardımcı olmaktan memnuniyet duyar.')}</p>
          <Button as={Link} to={ROUTES.CONTACT} className="mt-5">{tx('Bize ulaşın')}</Button>
        </div>
      </Container>
    </>
  )
}

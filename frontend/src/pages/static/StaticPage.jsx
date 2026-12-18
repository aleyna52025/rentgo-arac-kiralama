import { Container, PageBanner, Seo } from '../../components/ui'
import { ROUTES } from '../../utils/constants'
import { tx } from '../../i18n'

export function ProsePage({ title, description, updated, children }) {
  return (
    <>
      <Seo title={title} description={description} />
      <PageBanner title={title} description={description} breadcrumbs={[{ label: tx('Ana sayfa'), to: ROUTES.HOME }, { label: title }]} />
      <Container className="max-w-3xl py-12">
        {updated && <p className="mb-8 text-sm text-muted">{tx('Son güncelleme:')} {updated}</p>}
        <div className="space-y-8 leading-relaxed text-muted [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-text [&_li]:mt-1.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-text [&_ul]:list-disc [&_ul]:pl-6">
          {children}
        </div>
      </Container>
    </>
  )
}

export function Section({ title, children }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

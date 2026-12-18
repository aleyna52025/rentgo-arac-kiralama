import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { Button, Container, Seo } from '../../components/ui'
import { ROUTES } from '../../utils/constants'
import { tx } from '../../i18n'

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <Seo title={tx('Sayfa bulunamadı')} noIndex />
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-sm bg-surface text-muted">
        <SearchX size={40} aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">{tx('Hata 404')}</p>
      <h1 className="mt-2 text-3xl font-bold text-text sm:text-4xl">{tx('Aradığınız sayfa bulunamadı')}</h1>
      <p className="mt-3 max-w-md text-muted">{tx('Adres hatalı yazılmış ya da sayfa kaldırılmış olabilir.')}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button as={Link} to={ROUTES.HOME}>{tx('Ana sayfaya dön')}</Button>
        <Button as={Link} to={ROUTES.VEHICLES} variant="outline">{tx('Araçlara göz at')}</Button>
      </div>
    </Container>
  )
}

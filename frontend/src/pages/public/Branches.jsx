import { Link } from 'react-router-dom'
import { MapPin, Phone } from 'lucide-react'
import { RevealGroup, RevealItem } from '../../components/motion/Reveal'
import { Button, Container, ErrorState, PageBanner, Seo, Skeleton } from '../../components/ui'
import { useBranches } from '../../hooks/queries'
import { ROUTES } from '../../utils/constants'
import { tx } from '../../i18n'

export default function Branches() {
  const { data: branches = [], isLoading, isError, error, refetch } = useBranches()
  const cities = Object.entries(
    branches.reduce((acc, b) => ({ ...acc, [b.city]: [...(acc[b.city] ?? []), b] }), {}),
  ).sort(([a], [b]) => a.localeCompare(b, 'tr'))

  return (
    <>
      <Seo title={tx('Şubeler')} description={tx('Teslim alma ve iade şubelerimiz.')} />
      <PageBanner
        title={tx('Şubelerimiz')}
        description={tx('Aracınızı dilediğiniz şubeden teslim alın, dilediğiniz şubeye bırakın.')}
        breadcrumbs={[{ label: tx('Ana sayfa'), to: ROUTES.HOME }, { label: tx('Şubeler') }]}
      />
      <Container className="py-12">
        {isError ? (
          <ErrorState error={error} onRetry={refetch} title={tx('Şubeler yüklenemedi')} />
        ) : isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-36" />)}</div>
        ) : (
          <div className="space-y-10">
            {cities.map(([city, list]) => (
              <section key={city} aria-labelledby={`city-${city}`}>
                <h2 id={`city-${city}`} className="mb-4 border-b border-border pb-2 text-xl font-semibold text-text">{city}</h2>
                <RevealGroup as="ul" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((b) => (
                    <RevealItem as="li" key={b.id} className="flex flex-col rounded-md border border-border bg-white p-5 shadow-card">
                      <h3 className="font-semibold text-text">{b.name}</h3>
                      <p className="mt-2 flex items-start gap-2 text-sm text-muted"><MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />{b.address}</p>
                      {b.phone && <p className="mt-1.5 flex items-center gap-2 text-sm text-muted"><Phone size={15} className="shrink-0" aria-hidden="true" />{b.phone}</p>}
                      <Button as={Link} to={`${ROUTES.VEHICLES}?pickup_branch=${b.id}`} variant="brandOutline" size="sm" className="mt-4 self-start">
                        {tx('Bu şubedeki araçlar')}
                      </Button>
                    </RevealItem>
                  ))}
                </RevealGroup>
              </section>
            ))}
          </div>
        )}
      </Container>
    </>
  )
}

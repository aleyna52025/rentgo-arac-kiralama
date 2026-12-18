import { useMemo, useState } from 'react'
import { SearchX, SlidersHorizontal } from 'lucide-react'
import BookingPanel from '../../components/booking/BookingPanel'
import { Badge, Button, Container, EmptyState, ErrorState, Modal, PageBanner, Pagination, Seo, VehicleCardSkeleton } from '../../components/ui'
import VehicleFilters from '../../components/vehicle/VehicleFilters'
import VehicleRow from '../../components/vehicle/VehicleRow'
import { useCategories, useVehicleList } from '../../hooks/queries'
import { firstErrorMessage } from '../../utils/errors'
import { useUrlFilters } from '../../hooks/useUrlFilters'
import { PAGE_SIZE, ROUTES } from '../../utils/constants'
import { formatDate } from '../../utils/format'
import { pageCountOf } from '../../utils/pagination'
import { activeFilterCount, hasTripDates, tripQuery } from '../../utils/vehicleFilters'
import { tx } from '../../i18n'

export default function Vehicles() {
  const { filters, setFilters, clearFilters } = useUrlFilters()
  const [drawer, setDrawer] = useState(false)
  const { data: categories = [] } = useCategories()

  const page = Number(filters.page) || 1
  const { data, isLoading, isError, error, refetch, isFetching, isPlaceholderData } = useVehicleList(filters, PAGE_SIZE)

  const { start, end, pickup_branch, return_branch, age } = filters
  const trip = useMemo(() => ({ start, end, pickup_branch, return_branch, age }), [start, end, pickup_branch, return_branch, age])
  const query = tripQuery(filters)
  const filterCount = activeFilterCount(filters)
  const dated = hasTripDates(filters)
  const driverAge = age ? Number(age) : undefined

  const clearTrip = () => setFilters({ start: '', end: '', pickup_branch: '', return_branch: '' })

  return (
    <>
      <Seo title={tx('Araçlarımız')} description={tx('Müsait araçları filtreleyin, fiyatları karşılaştırın ve hemen rezerve edin.')} />
      <PageBanner
        title={tx('Araçlarımız')}
        description={dated ? tx('{start} – {end} tarihleri için müsait araçlar', { start: formatDate(start), end: formatDate(end) }) : tx('Tarih seçerek yalnızca müsait araçları görebilirsiniz.')}
        breadcrumbs={[{ label: tx('Ana sayfa'), to: ROUTES.HOME }, { label: tx('Araçlarımız') }]}
      >
        <div className="mt-6">
          <BookingPanel compact initial={trip} onSubmit={setFilters} submitLabel={dated ? tx('Güncelle') : tx('Müsait Araçları Göster')} />
          {dated && (
            <button type="button" className="mt-3 text-sm font-semibold text-primary hover:underline" onClick={clearTrip}>
              {tx('Tarih seçimini kaldır')}
            </button>
          )}
        </div>
      </PageBanner>

      <Container className="py-10">
        <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
          <aside className="hidden lg:block" aria-label={tx('Filtreler')}>
            <div className="sticky top-24 rounded-md border border-border bg-white p-5 shadow-card">
              <VehicleFilters filters={filters} categories={categories} onChange={setFilters} onClear={clearFilters} />
            </div>
          </aside>

          <section aria-label={tx('Araç listesi')} aria-busy={isFetching}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted" aria-live="polite">
                {isLoading ? tx('Araçlar yükleniyor…') : <><strong className="text-text">{data?.count ?? 0}</strong> {tx('araç bulundu')}</>}
              </p>
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setDrawer(true)} leftIcon={<SlidersHorizontal size={16} />}>
                {tx('Filtrele')}{filterCount > 0 && <Badge tone="accent" className="ml-1">{filterCount}</Badge>}
              </Button>
            </div>

            {isError ? (
              <ErrorState onRetry={refetch} title={tx('Araçlar yüklenemedi')} message={firstErrorMessage(error)} />
            ) : isLoading ? (
              <div className="space-y-4">{Array.from({ length: 4 }, (_, i) => <VehicleCardSkeleton key={i} />)}</div>
            ) : data.results.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title={tx('Aramanıza uygun araç bulunamadı')}
                description={data.message ?? tx('Filtreleri değiştirip tekrar deneyebilirsiniz.')}
                action={
                  <div className="flex flex-wrap justify-center gap-3">
                    {filterCount > 0 && <Button onClick={clearFilters}>{tx('Filtreleri temizle')}</Button>}
                    {dated && <Button variant="outline" onClick={clearTrip}>{tx('Tarih seçimini kaldır')}</Button>}
                  </div>
                }
              />
            ) : (
              <>
                <div className={`space-y-4 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
                  {data.results.map((v) => <VehicleRow key={v.id} vehicle={v} query={query} driverAge={driverAge} />)}
                </div>
                <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={(p) => { setFilters({ page: p }, { keepPage: true }); window.scrollTo({ top: 0, behavior: 'smooth' }) }} className="mt-10" />
              </>
            )}
          </section>
        </div>

        <Modal open={drawer} onClose={() => setDrawer(false)} title={tx('Filtreler')} size="md"
          footer={<Button fullWidth onClick={() => setDrawer(false)}>{data ? tx('{count} aracı göster', { count: data.count }) : tx('Sonuçları göster')}</Button>}>
          <VehicleFilters filters={filters} categories={categories} onChange={setFilters} onClear={clearFilters} />
        </Modal>
      </Container>
    </>
  )
}

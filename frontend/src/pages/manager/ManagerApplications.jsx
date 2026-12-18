import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { approveVehicleApplication, listVehicleApplications, rejectVehicleApplication } from '../../api/manager'
import ApplicationCard from '../../components/owner/ApplicationCard'
import { SegmentTabs } from '../../components/panel/PanelParts'
import { Button, EmptyState, ErrorState, Modal, PageHeader, Pagination, Seo, Skeleton, Textarea } from '../../components/ui'
import { APPLICATION_STATUS as A } from '../../utils/constants'
import { firstErrorMessage } from '../../utils/errors'
import { formatPrice } from '../../utils/format'
import { pageCountOf } from '../../utils/pagination'
import { tx } from '../../i18n'

const PAGE_SIZE = 10
const TABS = [
  { key: A.PENDING, label: tx('İnceleme bekleyen') },
  { key: A.APPROVED, label: tx('Onaylanan') },
  { key: A.REJECTED, label: tx('Reddedilen') },
  { key: '', label: tx('Tümü') },
]

function DecisionModal({ decision, onClose, onSubmit, loading }) {
  const [text, setText] = useState('')
  const reject = decision?.type === 'reject'
  const app = decision?.app
  return (
    <Modal open={Boolean(decision)} onClose={onClose}
      title={reject ? tx('Başvuruyu reddet') : tx('Başvuruyu onayla')}
      description={app ? `${app.brand} ${app.model} · ${app.plate}` : ''}
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={loading}>{tx('Vazgeç')}</Button>
        <Button variant={reject ? 'danger' : 'primary'} loading={loading} disabled={reject && !text.trim()} onClick={() => onSubmit(text.trim())}>
          {reject ? tx('Reddet') : tx('Onayla ve filoya ekle')}
        </Button>
      </>}>
      {!reject && (
        <p className="mb-4 text-sm text-text">
          {tx('Onaylanınca araç')} <strong>{app?.branch.name}</strong> {tx('şubesinde, günlük')} <strong>{app && formatPrice(app.daily_price, { round: Number.isInteger(Number(app.daily_price)) })}</strong> {tx('bedelle filoya eklenir ve hemen kiralanabilir olur. Başvuru fotoğrafı ilan görseli olarak kullanılır.')}
        </p>
      )}
      <Textarea label={reject ? tx('Ret gerekçesi') : tx('Not')} required={reject} rows={3} value={text} onChange={(e) => setText(e.target.value)}
        placeholder={reject ? tx('Örn. Ekspertizde kaporta hasarı tespit edildi.') : tx('Örn. Ekspertiz temiz, anahtar teslim alındı.')}
        hint={reject ? tx('Gerekçe araç sahibine gösterilir') : tx('İsteğe bağlı; araç sahibine gösterilir')} />
    </Modal>
  )
}

export default function ManagerApplications() {
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((t) => t.key === (params.get('durum') ?? A.PENDING)) ?? TABS[0]
  const page = Number(params.get('sayfa')) || 1
  const [decision, setDecision] = useState(null)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['manager', 'vehicle-applications', { status: tab.key, page }],
    queryFn: () => listVehicleApplications({ status: tab.key, page, page_size: PAGE_SIZE, ordering: tab.key === A.PENDING ? 'created_at' : '-created_at' }),
    placeholderData: keepPreviousData,
  })

  const decide = useMutation({
    mutationFn: ({ type, app, text }) => (type === 'reject' ? rejectVehicleApplication(app.id, text) : approveVehicleApplication(app.id, text)),
    onSuccess: (updated, { type }) => {
      toast.success(type === 'reject' ? tx('#{id} başvurusu reddedildi.', { id: updated.id }) : tx('{brand} {model} filoya eklendi.', { brand: updated.brand, model: updated.model }))
      setDecision(null)
      queryClient.invalidateQueries({ queryKey: ['manager'] })
    },
    onError: (e) => toast.error(firstErrorMessage(e)),
  })

  return (
    <>
      <Seo title={tx('Araç Başvuruları')} noIndex />
      <PageHeader title={tx('Araç başvuruları')} description={tx('Aracını şubenize kiraya vermek isteyen araç sahiplerinin başvuruları. Aracı inceleyip onaylayın veya gerekçesiyle reddedin.')} />
      <div className="mb-4">
        <SegmentTabs label={tx('Başvuru durumu')} tabs={TABS} value={tab.key} onChange={(k) => setParams({ durum: k })} />
      </div>

      {isError ? <ErrorState error={error} onRetry={refetch} /> : isLoading ? <Skeleton className="h-56" /> : data.results.length ? (
        <div className="space-y-4">
          {data.results.map((app) => (
            <ApplicationCard key={app.id} app={app} showOwner
              actions={app.status === A.PENDING ? (
                <>
                  <Button size="sm" onClick={() => setDecision({ type: 'approve', app })}>{tx('Onayla')}</Button>
                  <Button size="sm" variant="outline" onClick={() => setDecision({ type: 'reject', app })}>{tx('Reddet')}</Button>
                </>
              ) : null} />
          ))}
        </div>
      ) : (
        <EmptyState title={tab.key === A.PENDING ? tx('İnceleme bekleyen başvuru yok') : tx('Bu durumda başvuru yok')}
          description={tx('Araç sahipleri şubenizi seçerek başvurduğunda burada listelenir.')} />
      )}
      {data && <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={(p) => setParams({ durum: tab.key, sayfa: String(p) })} className="mt-6" />}

      <DecisionModal key={`${decision?.type}-${decision?.app.id}`} decision={decision} loading={decide.isPending} onClose={() => setDecision(null)}
        onSubmit={(text) => decide.mutate({ ...decision, text })} />
    </>
  )
}

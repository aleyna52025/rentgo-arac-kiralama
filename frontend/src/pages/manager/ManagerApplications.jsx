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
import { pageCountOf } from '../../utils/pagination'

const PAGE_SIZE = 10
const TABS = [
  { key: A.PENDING, label: 'İnceleme bekleyen' },
  { key: A.APPROVED, label: 'Onaylanan' },
  { key: A.REJECTED, label: 'Reddedilen' },
  { key: '', label: 'Tümü' },
]

function DecisionModal({ decision, onClose, onSubmit, loading }) {
  const [text, setText] = useState('')
  const reject = decision?.type === 'reject'
  const app = decision?.app
  return (
    <Modal open={Boolean(decision)} onClose={onClose}
      title={reject ? 'Başvuruyu reddet' : 'Başvuruyu onayla'}
      description={app ? `${app.brand} ${app.model} · ${app.plate}` : ''}
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={loading}>Vazgeç</Button>
        <Button variant={reject ? 'danger' : 'primary'} loading={loading} disabled={reject && !text.trim()} onClick={() => onSubmit(text.trim())}>
          {reject ? 'Reddet' : 'Onayla ve filoya ekle'}
        </Button>
      </>}>
      {!reject && (
        <p className="mb-4 text-sm text-text">
          Onaylanınca araç <strong>{app?.branch.name}</strong> şubesinde, günlük <strong>{app && Number(app.daily_price).toLocaleString('tr-TR')} ₺</strong> bedelle
          filoya eklenir ve hemen kiralanabilir olur. Başvuru fotoğrafı ilan görseli olarak kullanılır.
        </p>
      )}
      <Textarea label={reject ? 'Ret gerekçesi' : 'Not'} required={reject} rows={3} value={text} onChange={(e) => setText(e.target.value)}
        placeholder={reject ? 'Örn. Ekspertizde kaporta hasarı tespit edildi.' : 'Örn. Ekspertiz temiz, anahtar teslim alındı.'}
        hint={reject ? 'Gerekçe araç sahibine gösterilir' : 'İsteğe bağlı; araç sahibine gösterilir'} />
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
      toast.success(type === 'reject' ? `#${updated.id} başvurusu reddedildi.` : `${updated.brand} ${updated.model} filoya eklendi.`)
      setDecision(null)
      queryClient.invalidateQueries({ queryKey: ['manager'] })
    },
    onError: (e) => toast.error(firstErrorMessage(e)),
  })

  return (
    <>
      <Seo title="Araç Başvuruları" noIndex />
      <PageHeader title="Araç başvuruları" description="Aracını şubenize kiraya vermek isteyen araç sahiplerinin başvuruları. Aracı inceleyip onaylayın veya gerekçesiyle reddedin." />
      <div className="mb-4">
        <SegmentTabs label="Başvuru durumu" tabs={TABS} value={tab.key} onChange={(k) => setParams({ durum: k })} />
      </div>

      {isError ? <ErrorState error={error} onRetry={refetch} /> : isLoading ? <Skeleton className="h-56" /> : data.results.length ? (
        <div className="space-y-4">
          {data.results.map((app) => (
            <ApplicationCard key={app.id} app={app} showOwner
              actions={app.status === A.PENDING ? (
                <>
                  <Button size="sm" onClick={() => setDecision({ type: 'approve', app })}>Onayla</Button>
                  <Button size="sm" variant="outline" onClick={() => setDecision({ type: 'reject', app })}>Reddet</Button>
                </>
              ) : null} />
          ))}
        </div>
      ) : (
        <EmptyState title={tab.key === A.PENDING ? 'İnceleme bekleyen başvuru yok' : 'Bu durumda başvuru yok'}
          description="Araç sahipleri şubenizi seçerek başvurduğunda burada listelenir." />
      )}
      {data && <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={(p) => setParams({ durum: tab.key, sayfa: String(p) })} className="mt-6" />}

      <DecisionModal key={`${decision?.type}-${decision?.app.id}`} decision={decision} loading={decide.isPending} onClose={() => setDecision(null)}
        onSubmit={(text) => decide.mutate({ ...decision, text })} />
    </>
  )
}

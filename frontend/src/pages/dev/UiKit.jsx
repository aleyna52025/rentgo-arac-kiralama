import { useState } from 'react'
import toast from 'react-hot-toast'
import { Search } from 'lucide-react'
import {
  Badge, Button, ConfirmDialog, Container, DataTable, DatePicker, EmptyState, ErrorState, Input, Modal,
  PageHeader, Pagination, ReservationStatusBadge, Select, Seo, Skeleton, Spinner, Textarea, VehicleCardSkeleton,
  VehicleImage, VehicleStatusBadge,
} from '../../components/ui'
import { RESERVATION_STATUS, TRANSMISSION_LABELS, toOptions } from '../../utils/constants'
import { formatPrice, today } from '../../utils/format'

const MIN_DATE = today()

const SAMPLE = [
  { id: 1, plate: '34 ABC 101', model: 'Fiat Egea', status: 'pending', price: '1100.00' },
  { id: 2, plate: '06 DEF 201', model: 'Hyundai i20', status: 'approved', price: '1050.00' },
  { id: 3, plate: '35 GHI 302', model: 'Nissan Qashqai', status: 'completed', price: '2000.00' },
]

const COLUMNS = [
  { key: 'plate', header: 'Plaka' },
  { key: 'model', header: 'Araç' },
  { key: 'status', header: 'Durum', render: (r) => <ReservationStatusBadge status={r.status} /> },
  { key: 'price', header: 'Günlük', align: 'right', render: (r) => formatPrice(r.price) },
]

function Section({ title, children }) {
  return (
    <section className="mb-12">
      <h2 className="mb-4 border-b border-border pb-2 text-lg font-bold text-text">{title}</h2>
      {children}
    </section>
  )
}

export default function UiKit() {
  const [date, setDate] = useState(null)
  const [modal, setModal] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [page, setPage] = useState(3)

  return (
    <Container className="py-10">
      <Seo title="Bileşen vitrini" noIndex />
      <PageHeader title="Tasarım sistemi" description="RentGo arayüzünde kullanılan ortak bileşenler (yalnızca geliştirme modunda görünür)." />

      <Section title="Renkler">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {[
            ['primary (CTA)', 'bg-primary text-white'], ['primary-hover', 'bg-primary-hover text-white'],
            ['primary-soft', 'bg-primary-soft text-primary'], ['text', 'bg-text text-white'],
            ['surface', 'bg-surface text-text'], ['surface-alt', 'bg-surface-alt text-text'],
            ['success', 'bg-success-soft text-success'], ['warning', 'bg-warning-soft text-warning'],
            ['danger', 'bg-danger-soft text-danger'], ['muted metin', 'bg-white text-muted border border-border'],
          ].map(([n, c]) => <div key={n} className={`rounded-sm p-4 text-xs font-semibold ${c}`}>{n}</div>)}
        </div>
      </Section>

      <Section title="Butonlar">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Rezerve Et</Button>
          <Button variant="secondary">İkincil</Button>
          <Button variant="outline">Çerçeveli</Button>
          <Button variant="ghost">Hayalet</Button>
          <Button variant="danger">Sil</Button>
          <Button leftIcon={<Search size={16} />}>İkonlu</Button>
          <Button loading>Yükleniyor</Button>
          <Button disabled>Pasif</Button>
          <Button size="sm">Küçük</Button>
          <Button size="lg">Büyük</Button>
        </div>
      </Section>

      <Section title="Form alanları">
        <div className="grid gap-5 md:grid-cols-2">
          <Input label="E-posta" type="email" placeholder="ornek@mail.com" icon={Search} required />
          <Input label="Parola" type="password" hint="En az 8 karakter" />
          <Input label="Hatalı alan" defaultValue="abc" error="Bu e-posta adresi zaten kayıtlı." />
          <Select label="Vites" placeholder="Seçiniz" options={toOptions(TRANSMISSION_LABELS)} />
          <DatePicker label="Başlangıç tarihi" value={date} onChange={setDate} minDate={MIN_DATE} required />
          <Textarea label="Mesaj" placeholder="Mesajınızı yazın…" />
        </div>
      </Section>

      <Section title="Rozetler">
        <div className="flex flex-wrap gap-2">
          {Object.values(RESERVATION_STATUS).map((s) => <ReservationStatusBadge key={s} status={s} />)}
          <VehicleStatusBadge status="available" />
          <VehicleStatusBadge status="rented" />
          <VehicleStatusBadge status="maintenance" />
          <Badge tone="neutral">Nötr</Badge>
        </div>
      </Section>

      <Section title="Tablo (mobilde kart olur) ve sayfalama">
        <div className="rounded-md border border-border bg-white shadow-card">
          <DataTable columns={COLUMNS} rows={SAMPLE} caption="Örnek rezervasyonlar" />
        </div>
        <Pagination page={page} pageCount={12} onChange={setPage} className="mt-5" />
      </Section>

      <Section title="Pencereler ve bildirimler">
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setModal(true)}>Modal aç</Button>
          <Button variant="outline" onClick={() => setConfirm(true)}>Onay penceresi</Button>
          <Button variant="outline" onClick={() => toast.success('İşlem başarılı')}>Başarı bildirimi</Button>
          <Button variant="outline" onClick={() => toast.error('Araç seçilen tarihlerde müsait değil.')}>Hata bildirimi</Button>
        </div>
        <Modal open={modal} onClose={() => setModal(false)} title="Örnek pencere" description="Esc ile kapanır, odak pencere içinde kalır."
          footer={<Button onClick={() => setModal(false)}>Tamam</Button>}>
          <Input label="Odaklanabilir alan" />
        </Modal>
        <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={() => { setConfirm(false); toast.success('Rezervasyon iptal edildi') }}
          title="Rezervasyonu iptal et" description="Bu işlem geri alınamaz." confirmLabel="Evet, iptal et" />
      </Section>

      <Section title="Yükleniyor, boş ve hata durumları">
        <div className="grid gap-6 md:grid-cols-3">
          <VehicleCardSkeleton />
          <div className="space-y-3"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /><Spinner size={28} className="text-primary" /></div>
          <VehicleImage alt="" className="rounded-md" />
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <EmptyState title="Sonuç bulunamadı" description="Filtreleri değiştirip tekrar deneyin." action={<Button variant="outline" size="sm">Filtreleri temizle</Button>} />
          <ErrorState message="Sunucuya ulaşılamıyor." onRetry={() => toast('Tekrar denendi')} />
        </div>
      </Section>
    </Container>
  )
}

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, CheckCircle2, Mail, MapPin, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { SegmentTabs } from './PanelParts'
import { Button, ConfirmDialog, EmptyState, ErrorState, PageHeader, Pagination, ReservationStatusBadge, Select, Seo, Skeleton, Textarea } from '../ui'
import { cn } from '../../utils/cn'
import { firstErrorMessage } from '../../utils/errors'
import { formatDate, formatDateTime } from '../../utils/format'
import { pageCountOf } from '../../utils/pagination'

const PAGE_SIZE = 10

const TABS = [
  { key: 'false', label: 'Yanıt bekleyen' },
  { key: 'true', label: 'Yanıtlanan' },
  { key: '', label: 'Tümü' },
]

function MessageCard({ m, queryKey, reply, onDelete, showBranch }) {
  const queryClient = useQueryClient()
  const [text, setText] = useState('')
  const mutation = useMutation({
    mutationFn: () => reply(m.id, text.trim()),
    onSuccess: () => {
      toast.success('Yanıtınız gönderildi.')
      setText('')
      queryClient.invalidateQueries({ queryKey })
    },
    onError: (e) => toast.error(firstErrorMessage(e)),
  })

  return (
    <article className="overflow-hidden rounded-md border border-border bg-white shadow-card">
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-semibold text-text">{m.subject}</h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted">
              <span className="font-medium text-text">{m.name}</span>
              <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1 hover:text-primary"><Mail size={13} aria-hidden="true" />{m.email}</a>
              {showBranch && <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden="true" />{m.branch ? m.branch.name : 'Genel (iletişim formu)'}</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <time className="shrink-0 text-xs text-muted" dateTime={m.created_at}>{formatDateTime(m.created_at)}</time>
            {onDelete && <Button size="sm" variant="ghost" className="text-danger" aria-label="Mesajı sil" onClick={() => onDelete(m)}><Trash2 size={15} /></Button>}
          </div>
        </div>
        {m.reservation && (
          <p className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-sm border border-border bg-surface px-3 py-1.5 text-xs text-text">
            <CalendarDays size={13} className="text-muted" aria-hidden="true" />
            <span className="font-semibold">Rezervasyon #{m.reservation.id}</span>
            <span>{m.reservation.vehicle} · {formatDate(m.reservation.start_date)} – {formatDate(m.reservation.end_date)}</span>
            <ReservationStatusBadge status={m.reservation.status} />
          </p>
        )}
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-text">{m.message}</p>
      </div>

      {m.is_answered ? (
        <div className="border-t border-border bg-surface p-5">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-success">
            <CheckCircle2 size={14} aria-hidden="true" /> Yanıtlandı · {m.replied_by_name ?? 'Şube'} · {formatDateTime(m.replied_at)}
          </p>
          <p className="whitespace-pre-line text-sm text-text">{m.reply}</p>
        </div>
      ) : (
        <form className="space-y-3 border-t border-border bg-surface p-5" onSubmit={(e) => { e.preventDefault(); if (text.trim().length >= 2) mutation.mutate() }}>
          <Textarea label="Yanıtınız" rows={3} value={text} onChange={(e) => setText(e.target.value)}
            hint={m.branch ? 'Müşteri yanıtı hesabındaki Rezervasyonlarım sayfasında görür.' : 'Genel mesaj: yanıtı ayrıca e-postayla iletin.'} />
          <Button type="submit" size="sm" loading={mutation.isPending} disabled={text.trim().length < 2}>Yanıtla</Button>
        </form>
      )}
    </article>
  )
}

export default function MessageInbox({ title, description, seoTitle, queryKey, fetchList, reply, remove, branches }) {
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const answered = TABS.some((t) => t.key === params.get('durum')) ? params.get('durum') : 'false'
  const branch = params.get('sube') ?? ''
  const page = Number(params.get('sayfa')) || 1
  const [deleting, setDeleting] = useState(null)

  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: [...queryKey, 'messages', { answered, page, branch }],
    queryFn: () => fetchList({ answered, page, page_size: PAGE_SIZE, branch }),
    placeholderData: keepPreviousData,
  })

  const del = useMutation({
    mutationFn: (m) => remove(m.id),
    onSuccess: () => { toast.success('Mesaj silindi.'); setDeleting(null); queryClient.invalidateQueries({ queryKey }) },
    onError: (e) => { toast.error(firstErrorMessage(e)); setDeleting(null) },
  })

  const go = (next) => setParams({ durum: answered, ...(branch && { sube: branch }), ...next })

  return (
    <>
      <Seo title={seoTitle ?? title} noIndex />
      <PageHeader title={title} description={description} />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <SegmentTabs label="Mesaj durumu" tabs={TABS} value={answered} onChange={(key) => go({ durum: key, sayfa: '1' })} />
        {branches && (
          <Select aria-label="Şube" className="max-w-64" value={branch} onChange={(e) => setParams({ durum: answered, ...(e.target.value && { sube: e.target.value }) })}
            options={[{ value: '', label: 'Tüm şubeler' }, ...branches.map((b) => ({ value: String(b.id), label: b.name }))]} />
        )}
      </div>
      {isError ? (
        <ErrorState error={error} onRetry={refetch} title="Mesajlar yüklenemedi" />
      ) : isLoading ? (
        <div className="space-y-4">{[0, 1].map((i) => <Skeleton key={i} className="h-48" />)}</div>
      ) : data.results.length === 0 ? (
        <EmptyState title={answered === 'false' ? 'Yanıt bekleyen mesaj yok' : 'Mesaj yok'} description={answered === 'false' ? 'Tüm mesajlar yanıtlandı.' : 'Gelen mesajlar burada listelenir.'} className="bg-white" />
      ) : (
        <>
          <div className={cn('space-y-4 transition-opacity', isPlaceholderData && 'opacity-60')}>
            {data.results.map((m) => <MessageCard key={m.id} m={m} queryKey={queryKey} reply={reply} onDelete={remove && setDeleting} showBranch={Boolean(branches)} />)}
          </div>
          <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={(p) => go({ sayfa: String(p) })} className="mt-6" />
        </>
      )}
      {remove && (
        <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting)} loading={del.isPending}
          title="Mesaj silinsin mi?" description={deleting ? `"${deleting.subject}" mesajı kalıcı olarak silinecek.` : ''} confirmLabel="Evet, sil" />
      )}
    </>
  )
}

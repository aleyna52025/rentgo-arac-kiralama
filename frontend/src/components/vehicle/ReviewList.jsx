import { useState } from 'react'
import { MessageSquareText } from 'lucide-react'
import { EmptyState, ErrorState, Pagination, Skeleton, StarRating } from '../ui'
import { useVehicleReviews } from '../../hooks/queries'
import { formatDate, initials } from '../../utils/format'
import { pageCountOf } from '../../utils/pagination'
import { tx } from '../../i18n'

const PAGE_SIZE = 5

export function ReviewItem({ review }) {
  const [first] = review.author.split(' ')
  return (
    <li className="flex gap-4 py-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-alt text-sm font-bold text-text" aria-hidden="true">
        {initials(first, review.author.split(' ')[1] ?? '')}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-semibold text-text">{review.author}</p>
          <StarRating value={review.rating} size={14} showValue={false} />
          <time dateTime={review.created_at} className="text-xs text-muted">{formatDate(review.created_at)}</time>
        </div>
        {review.comment && <p className="mt-1.5 break-words text-sm leading-relaxed text-muted">{review.comment}</p>}
      </div>
    </li>
  )
}

export default function ReviewList({ vehicleId }) {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, error, refetch } = useVehicleReviews(vehicleId, { page, page_size: PAGE_SIZE })

  if (isLoading) {
    return <div className="space-y-4" aria-label={tx('Yorumlar yükleniyor')}>{[0, 1].map((i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
  }
  if (isError) return <ErrorState error={error} onRetry={refetch} title={tx('Yorumlar yüklenemedi')} />
  if (!data.results.length) {
    return <EmptyState icon={MessageSquareText} title={tx('Henüz yorum yok')} description={tx('Bu aracı kiralayıp teslim eden müşteriler yorum yapabilir.')} />
  }
  return (
    <div>
      <ul className="divide-y divide-border">{data.results.map((r) => <ReviewItem key={r.id} review={r} />)}</ul>
      <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={setPage} className="mt-4" />
    </div>
  )
}

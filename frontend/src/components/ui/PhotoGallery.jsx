import { useState } from 'react'
import Modal from './Modal'
import { formatDateTime } from '../../utils/format'

const STAGES = [
  { key: 'delivery', title: 'Teslim anı' },
  { key: 'return', title: 'İade anı' },
]

export default function PhotoGallery({ photos = [], className }) {
  const [open, setOpen] = useState(null)
  if (!photos.length) return null
  return (
    <div className={className}>
      {STAGES.map(({ key, title }) => {
        const list = photos.filter((p) => p.stage === key)
        if (!list.length) return null
        return (
          <div key={key} className="mb-4 last:mb-0">
            <p className="mb-2 text-[13px] font-semibold text-text">{title} <span className="font-normal text-muted">· {formatDateTime(list[0].created_at)}</span></p>
            <ul className="flex flex-wrap gap-2">
              {list.map((p, i) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setOpen(p)} className="block h-20 w-28 overflow-hidden rounded-sm border border-border bg-surface focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label={`${title} fotoğrafı ${i + 1}, büyüt`}>
                    <img src={p.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} size="xl"
        title={open ? `${open.stage_display} fotoğrafı` : ''} description={open ? formatDateTime(open.created_at) : ''}>
        {open && <img src={open.image} alt={`${open.stage_display} anında araç`} className="max-h-[70vh] w-full rounded-sm object-contain" />}
      </Modal>
    </div>
  )
}

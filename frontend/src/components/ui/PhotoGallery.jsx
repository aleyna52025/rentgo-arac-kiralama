import { useState } from 'react'
import Modal from './Modal'
import { formatDateTime } from '../../utils/format'
import { tx } from '../../i18n'

const STAGES = [
  { key: 'delivery', title: tx('Teslim anı') },
  { key: 'return', title: tx('İade anı') },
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
                    aria-label={tx('{title} fotoğrafı {v2}, büyüt', { title, v2: i + 1 })}>
                    <img src={p.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} size="xl"
        title={open ? tx('{stage_display} fotoğrafı', { stage_display: tx(open.stage_display) }) : ''} description={open ? formatDateTime(open.created_at) : ''}>
        {open && <img src={open.image} alt={tx('{stage_display} anında araç', { stage_display: tx(open.stage_display) })} className="max-h-[70vh] w-full rounded-sm object-contain" />}
      </Modal>
    </div>
  )
}

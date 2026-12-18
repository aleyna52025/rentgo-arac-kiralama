import { AlertTriangle } from 'lucide-react'
import Button from './Button'
import Modal from './Modal'
import { tx } from '../../i18n'

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = tx('Emin misiniz?'),
  description,
  confirmLabel = tx('Evet, onayla'),
  cancelLabel = tx('Vazgeç'),
  tone = 'danger',
  loading = false,
  children,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      closeOnOverlay={!loading}
      size="sm"
      title={title}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>{cancelLabel}</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        {tone === 'danger' && <AlertTriangle className="mt-0.5 shrink-0 text-danger" size={22} aria-hidden="true" />}
        <div className="space-y-3 text-sm text-muted">
          {description && <p>{description}</p>}
          {children}
        </div>
      </div>
    </Modal>
  )
}

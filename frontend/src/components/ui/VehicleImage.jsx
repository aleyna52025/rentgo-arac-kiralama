import { useState } from 'react'
import { cn } from '../../utils/cn'
import { tx } from '../../i18n'

export function VehiclePlaceholder({ className }) {
  return (
    <div
      className={cn('flex h-full w-full items-center justify-center bg-surface', className)}
      role="img"
      aria-label={tx('Araç görseli yok')}
    >
      <svg viewBox="0 0 240 110" className="w-3/5 max-w-[260px] text-border" fill="currentColor" aria-hidden="true">
        <path d="M18 78 30 46c3-8 10-13 19-13h30c6 0 11-3 15-8l8-9c3-3 7-5 11-5h53c5 0 10 2 13 6l16 21c4 1 8 2 11 4 9 4 15 13 15 23v4c0 4-3 7-7 7h-9a24 24 0 0 1-47 0H97a24 24 0 0 1-47 0H25c-4 0-7-3-7-7zm116-47 14 22h32l-12-16c-2-3-5-6-9-6zm-18 0H98l-8 7c-4 4-9 6-14 6l-6 9h46zM73 96a14 14 0 1 0 0-28 14 14 0 0 0 0 28zm118 0a14 14 0 1 0 0-28 14 14 0 0 0 0 28z" />
      </svg>
    </div>
  )
}

export default function VehicleImage({ src, alt, className, ratio = 'aspect-[16/10]', eager = false }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={cn('relative overflow-hidden bg-surface-alt', ratio, className)}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <VehiclePlaceholder />
      )}
    </div>
  )
}

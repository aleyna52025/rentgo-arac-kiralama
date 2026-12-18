import { fold } from './text'

const KNOWN = new Set([
  'fiat-egea', 'renault-clio', 'hyundai-i20', 'toyota-corolla', 'volkswagen-passat', 'skoda-octavia',
  'dacia-duster', 'nissan-qashqai', 'peugeot-3008', 'bmw-320i', 'mercedes-c200', 'tesla-model-y',
])

export const vehicleSlug = (v) => fold(`${v.brand} ${v.model}`).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function vehiclePhoto(vehicle) {
  if (vehicle.image) return vehicle.image
  const key = vehicleSlug(vehicle)
  return KNOWN.has(key) ? `/images/vehicles/${key}.webp` : null
}

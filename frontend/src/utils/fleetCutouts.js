import { vehicleSlug } from './vehiclePhotos'

export const FLEET_ORDER = ['fiat-egea', 'skoda-octavia', 'dacia-duster', 'mercedes-c200', 'hyundai-i20', 'renault-clio']

export const fleetCutout = (vehicle) => {
  const slug = vehicleSlug(vehicle)
  return FLEET_ORDER.includes(slug) ? `/images/fleet/${slug}.webp` : null
}

export function fleetShowcaseItems(vehicles = []) {
  return FLEET_ORDER.map((slug) => vehicles.find((v) => vehicleSlug(v) === slug))
    .filter(Boolean)
    .map((vehicle) => ({ vehicle, src: fleetCutout(vehicle) }))
}

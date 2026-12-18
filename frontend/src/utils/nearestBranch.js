import { tx } from '../i18n'

export const BRANCH_COORDS = {
  'İstanbul Havalimanı': [41.2753, 28.7519],
  Kadıköy: [40.9862, 29.027],
  'Ankara Esenboğa': [40.1281, 32.9951],
  'İzmir Adnan Menderes': [38.2924, 27.157],
}

const rad = (d) => (d * Math.PI) / 180

export function distanceKm([lat1, lon1], [lat2, lon2]) {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}

export function nearestBranch(branches = [], position) {
  let best = null
  branches.forEach((b) => {
    const c = BRANCH_COORDS[b.name]
    if (!c) return
    const km = distanceKm(position, c)
    if (!best || km < best.km) best = { branch: b, km }
  })
  return best
}

export function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error(tx('Tarayıcınız konum özelliğini desteklemiyor.')))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve([p.coords.latitude, p.coords.longitude]),
      () => reject(new Error(tx('Konumunuza erişilemedi. Şubeyi listeden seçebilirsiniz.'))),
      { timeout: 10000, maximumAge: 600000 },
    )
  })
}

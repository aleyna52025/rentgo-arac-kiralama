import { ROUTES } from '../../utils/constants'
import { tx } from '../../i18n'

export const EXTRA_ROUTES = Object.freeze({
  CAMPAIGNS: '/kampanyalar',
  BRANCHES: '/subeler',
  CORPORATE: '/kurumsal',
})

export const MAIN_LINKS = [
  { to: ROUTES.HOME, label: tx('Araç Kiralama'), end: true },
  { to: ROUTES.VEHICLES, label: tx('Filomuz') },
  { to: EXTRA_ROUTES.CAMPAIGNS, label: tx('Kampanyalar') },
  { to: EXTRA_ROUTES.BRANCHES, label: tx('Şubeler') },
  { to: EXTRA_ROUTES.CORPORATE, label: tx('Kurumsal') },
  { to: ROUTES.OWNER_PROGRAM, label: tx('Aracını Kiraya Ver'), mobileOnly: true },
  { to: ROUTES.FAQ, label: tx('Yardım') },
]


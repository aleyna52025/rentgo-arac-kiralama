import { ROUTES } from '../../utils/constants'

export const EXTRA_ROUTES = Object.freeze({
  CAMPAIGNS: '/kampanyalar',
  BRANCHES: '/subeler',
  CORPORATE: '/kurumsal',
})

export const MAIN_LINKS = [
  { to: ROUTES.HOME, label: 'Araç Kiralama', end: true },
  { to: ROUTES.VEHICLES, label: 'Filomuz' },
  { to: EXTRA_ROUTES.CAMPAIGNS, label: 'Kampanyalar' },
  { to: EXTRA_ROUTES.BRANCHES, label: 'Şubeler' },
  { to: EXTRA_ROUTES.CORPORATE, label: 'Kurumsal' },
  { to: ROUTES.OWNER_PROGRAM, label: 'Aracını Kiraya Ver', mobileOnly: true },
  { to: ROUTES.FAQ, label: 'Yardım' },
]


import { tx } from '../i18n'

export const BRAND = Object.freeze({
  name: 'RentGo',
  legalName: tx('RentGo Araç Kiralama A.Ş.'),
  tagline: tx('Araç Kiralama'),
  phone: '0850 000 00 00',
  phoneHref: 'tel:08500000000',
  email: 'destek@rentgo.example',
  address: tx('İstanbul, Türkiye'),
  supportHours: tx('7/24 destek hattı'),
  year: new Date().getFullYear(),
})

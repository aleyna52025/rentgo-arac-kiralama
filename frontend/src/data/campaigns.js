import { tx } from '../i18n'

export const CAMPAIGNS = [
  {
    id: 'hosgeldin',
    tag: tx('Yeni üyelere'),
    title: tx('İlk kiralamada %10 indirim'),
    text: tx('Rezervasyon sırasında kupon alanına kodu girin; indirim toplam tutardan düşülür.'),
    code: 'HOSGELDIN10',
    image: '/images/campaigns/hosgeldin.webp',
  },
  {
    id: 'kis',
    tag: tx('Kış kampanyası'),
    title: tx('Kış yolculuklarında %15 indirim'),
    text: tx('Şubat sonuna kadar yapılan tüm rezervasyonlarda geçerli. Kodu rezervasyon sırasında kupon alanına girin.'),
    code: 'KIS15',
    image: '/images/campaigns/kis.webp',
  },
  {
    id: 'yolculuk',
    tag: tx('Kupon'),
    title: tx('Yol arkadaşlarına 500 TL indirim'),
    text: tx('Hafta sonu kaçamağı ya da uzun bir tatil: kodu girin, 500 TL rezervasyon toplamından düşülsün.'),
    code: 'YOLA500',
    image: '/images/campaigns/yolculuk.webp',
  },
  {
    id: 'kurumsal',
    tag: tx('Kurumsal'),
    title: tx('Şirketlere %20 indirim'),
    text: tx('Çalışanlarınızın iş seyahatlerinde kurumsal kodla tüm araç sınıflarında %20 indirim.'),
    code: 'KURUMSAL20',
    image: '/images/campaigns/kurumsal.webp',
  },
  {
    id: 'paketler',
    tag: tx('Fiyatlandırma'),
    title: tx('Uzun kiralamada en ucuz paket'),
    text: tx('Süreniz günlük, haftalık ve aylık paketlerin en uygun kombinasyonuyla hesaplanır. Örneğin 9 gün, 1 hafta + 2 gün olarak fiyatlanır.'),
    image: '/images/campaigns/uzun-kiralama.webp',
  },
  {
    id: 'kasko',
    tag: tx('Güvence'),
    title: tx('Tam kasko ile rahat yolculuk'),
    text: tx('Ek hizmet olarak tam kasko ekleyin; toplam tutarı ödemeden önce görürsünüz, gizli ücret yoktur.'),
    image: '/images/campaigns/kasko.webp',
  },
]

import { branchesApi, categoriesApi, couponsApi, deleteVehicle, extraServicesApi, saveVehicle } from '../../api/admin'
import { listVehicles } from '../../api/vehicles'
import CrudPage from '../../components/panel/CrudPage'
import { Badge, VehicleImage, VehicleStatusBadge } from '../../components/ui'
import { useBranches, useCategories } from '../../hooks/queries'
import {
  BODY_TYPE_LABELS, DISCOUNT_TYPE_LABELS, FUEL_LABELS, TRANSMISSION_LABELS, VEHICLE_STATUS_LABELS, toOptions,
} from '../../utils/constants'
import { formatDate, formatKm, formatPercent, formatPrice, fromApiDate, toApiDate } from '../../utils/format'
import { vehiclePhoto } from '../../utils/vehiclePhotos'
import { tx } from '../../i18n'

const CURRENT_YEAR = new Date().getFullYear()
const num = (v) => (v === '' || v == null ? null : Number(v))

export function Categories() {
  return (
    <CrudPage
      title={tx('Kategoriler')} singular={tx('Kategori')} description={tx('Araç sınıfları ve her sınıfın sürücü şartları.')}
      queryKey={['categories']} list={categoriesApi.list} create={categoriesApi.create} update={categoriesApi.update} remove={categoriesApi.remove}
      emptyValues={{ name: '', description: '', min_age: 18, min_license_years: 0 }}
      toPayload={(v) => ({ ...v, min_age: num(v.min_age), min_license_years: num(v.min_license_years) })}
      columns={[
        { key: 'name', header: tx('Ad'), render: (r) => <span className="font-medium text-text">{r.name}</span> },
        { key: 'description', header: tx('Açıklama'), hideOnMobile: true },
        { key: 'rules', header: tx('Sürücü şartı'), render: (r) => tx('{min_age}+ yaş · {v2}', { min_age: r.min_age, v2: r.min_license_years > 0 ? tx('{v2}+ yıl ehliyet', { v2: r.min_license_years }) : tx('ehliyet şartı yok') }) },
      ]}
      fields={[
        { name: 'name', label: tx('Ad'), required: true },
        { name: 'description', label: tx('Açıklama') },
        { name: 'min_age', label: tx('Asgari sürücü yaşı'), type: 'number', min: 18, required: true },
        { name: 'min_license_years', label: tx('Asgari ehliyet yılı'), type: 'number', min: 0, required: true },
      ]}
    />
  )
}

export function Branches() {
  return (
    <CrudPage
      title={tx('Şubeler')} singular={tx('Şube')} description={tx('Teslim alma ve iade noktaları.')}
      queryKey={['branches']} list={branchesApi.list} create={branchesApi.create} update={branchesApi.update} remove={branchesApi.remove}
      emptyValues={{ name: '', city: '', address: '', phone: '' }}
      columns={[
        { key: 'name', header: tx('Şube'), render: (r) => <span className="font-medium text-text">{r.name}</span> },
        { key: 'city', header: tx('Şehir') },
        { key: 'address', header: tx('Adres'), hideOnMobile: true },
        { key: 'phone', header: tx('Telefon'), hideOnMobile: true },
      ]}
      fields={[
        { name: 'name', label: tx('Şube adı'), required: true },
        { name: 'city', label: tx('Şehir'), required: true },
        { name: 'address', label: tx('Adres'), required: true, wide: true },
        { name: 'phone', label: tx('Telefon') },
      ]}
    />
  )
}

export function Extras() {
  return (
    <CrudPage
      title={tx('Ek Hizmetler')} singular={tx('Ek hizmet')} description={tx('Rezervasyona günlük ücretle eklenen hizmetler. Pasif hizmet müşteriye gösterilmez.')}
      queryKey={['extras']} list={extraServicesApi.list} create={extraServicesApi.create} update={extraServicesApi.update} remove={extraServicesApi.remove}
      emptyValues={{ name: '', description: '', price_per_day: '', is_active: true }}
      columns={[
        { key: 'name', header: tx('Hizmet'), render: (r) => <span className="font-medium text-text">{r.name}</span> },
        { key: 'description', header: tx('Açıklama'), hideOnMobile: true },
        { key: 'price', header: tx('Günlük'), align: 'right', render: (r) => formatPrice(r.price_per_day) },
        { key: 'active', header: tx('Durum'), render: (r) => <Badge tone={r.is_active ? 'success' : 'neutral'}>{r.is_active ? tx('Aktif') : tx('Pasif')}</Badge> },
      ]}
      fields={[
        { name: 'name', label: tx('Ad'), required: true },
        { name: 'price_per_day', label: tx('Günlük ücret (TL)'), type: 'number', step: '0.01', min: 0, required: true },
        { name: 'description', label: tx('Açıklama'), wide: true },
        { name: 'is_active', label: tx('Aktif'), type: 'checkbox' },
      ]}
    />
  )
}

export function Coupons() {
  return (
    <CrudPage
      title={tx('Kampanyalar (Kuponlar)')} singular={tx('Kupon')} description={tx('Rezervasyonda kullanılan indirim kodları. Kullanılmış kupon silinemez; pasife alın.')}
      queryKey={['coupons']} list={couponsApi.list} paginated create={couponsApi.create} update={couponsApi.update} remove={couponsApi.remove}
      deleteLabel={(r) => r.code}
      emptyValues={{ code: '', discount_type: 'percent', value: '', valid_from: null, valid_to: null, usage_limit: '', is_active: true }}
      toForm={(r) => ({ ...r, valid_from: fromApiDate(r.valid_from), valid_to: fromApiDate(r.valid_to), usage_limit: r.usage_limit ?? '' })}
      toPayload={(v) => ({
        code: v.code, discount_type: v.discount_type, value: v.value, is_active: v.is_active,
        valid_from: v.valid_from ? toApiDate(v.valid_from) : null, valid_to: v.valid_to ? toApiDate(v.valid_to) : null,
        usage_limit: num(v.usage_limit),
      })}
      columns={[
        { key: 'code', header: tx('Kod'), render: (r) => <span className="font-mono font-semibold text-text">{r.code}</span> },
        { key: 'value', header: tx('İndirim'), render: (r) => (r.discount_type === 'percent' ? formatPercent(r.value) : formatPrice(r.value)) },
        { key: 'dates', header: tx('Geçerlilik'), render: (r) => `${formatDate(r.valid_from)} – ${formatDate(r.valid_to)}` },
        { key: 'usage', header: tx('Kullanım'), render: (r) => `${r.used_count}${r.usage_limit ? ` / ${r.usage_limit}` : ''}` },
        { key: 'active', header: tx('Durum'), render: (r) => <Badge tone={r.is_active ? 'success' : 'neutral'}>{r.is_active ? tx('Aktif') : tx('Pasif')}</Badge> },
      ]}
      fields={[
        { name: 'code', label: tx('Kod'), required: true, hint: tx('Büyük harfe çevrilir') },
        { name: 'discount_type', label: tx('İndirim türü'), type: 'select', options: toOptions(DISCOUNT_TYPE_LABELS), required: true },
        { name: 'value', label: tx('Değer'), type: 'number', step: '0.01', min: 0, required: true, hint: tx('Yüzde için en fazla 100') },
        { name: 'usage_limit', label: tx('Kullanım limiti'), type: 'number', min: 1, hint: tx('Boş: sınırsız') },
        { name: 'valid_from', label: tx('Başlangıç'), type: 'date', required: true },
        { name: 'valid_to', label: tx('Bitiş'), type: 'date', required: true },
        { name: 'is_active', label: tx('Aktif'), type: 'checkbox' },
      ]}
    />
  )
}

export function Vehicles() {
  const { data: categories = [] } = useCategories()
  const { data: branches = [] } = useBranches()
  return (
    <CrudPage
      title={tx('Araçlar')} singular={tx('Araç')} description={tx('Filodaki araçlar. Rezervasyonu olan aracı silmek yerine bakıma alın.')} modalSize="lg"
      queryKey={['vehicles']} list={(p) => listVehicles({ ...p, ordering: 'brand' })} paginated searchable
      create={(payload) => saveVehicle(null, payload)} update={(id, payload) => saveVehicle(id, payload)} remove={deleteVehicle}
      deleteLabel={(r) => `${r.brand} ${r.model} (${r.plate})`}
      emptyValues={{ brand: '', model: '', year: CURRENT_YEAR, plate: '', transmission: 'manual', fuel: 'petrol', seats: 5, body_type: 'sedan', mileage: 0, daily_price: '', weekly_price: '', monthly_price: '', category_id: '', branch_id: '', status: 'available' }}
      toForm={(r) => ({ ...r, category_id: String(r.category.id), branch_id: String(r.branch.id), image: undefined })}
      toPayload={(v) => {
        const keys = ['brand', 'model', 'year', 'plate', 'transmission', 'fuel', 'seats', 'body_type', 'mileage', 'daily_price', 'weekly_price', 'monthly_price', 'category_id', 'branch_id', 'status', 'image']
        return Object.fromEntries(keys.map((k) => [k, v[k]]))
      }}
      columns={[
        { key: 'photo', header: '', hideOnMobile: true, render: (r) => <div className="w-20 overflow-hidden rounded-sm border border-border"><VehicleImage src={vehiclePhoto(r)} alt="" ratio="aspect-[4/3]" /></div> },
        { key: 'name', header: tx('Araç'), render: (r) => <div><p className="font-medium text-text">{r.brand} {r.model} <span className="text-muted">{r.year}</span></p><p className="text-xs text-muted">{r.plate} · {tx(r.category.name)}</p></div> },
        { key: 'branch', header: tx('Şube'), hideOnMobile: true, render: (r) => r.branch.name },
        { key: 'km', header: tx('Kilometre'), render: (r) => formatKm(r.mileage) },
        { key: 'price', header: tx('Günlük'), align: 'right', render: (r) => formatPrice(r.daily_price, { round: true }) },
        { key: 'status', header: tx('Durum'), render: (r) => <VehicleStatusBadge status={r.status} /> },
      ]}
      fields={[
        { name: 'brand', label: tx('Marka'), required: true },
        { name: 'model', label: 'Model', required: true },
        { name: 'year', label: tx('Model yılı'), type: 'number', required: true },
        { name: 'plate', label: tx('Plaka'), required: true, hint: tx('Örn. 34 ABC 123') },
        { name: 'category_id', label: tx('Kategori'), type: 'select', required: true, options: categories.map((c) => ({ value: String(c.id), label: tx(c.name) })) },
        { name: 'branch_id', label: tx('Bulunduğu şube'), type: 'select', required: true, options: branches.map((b) => ({ value: String(b.id), label: b.name })) },
        { name: 'transmission', label: tx('Vites'), type: 'select', options: toOptions(TRANSMISSION_LABELS) },
        { name: 'fuel', label: tx('Yakıt'), type: 'select', options: toOptions(FUEL_LABELS) },
        { name: 'body_type', label: tx('Gövde tipi'), type: 'select', options: toOptions(BODY_TYPE_LABELS) },
        { name: 'seats', label: tx('Koltuk'), type: 'number', min: 1 },
        { name: 'mileage', label: tx('Kilometre'), type: 'number', min: 0 },
        { name: 'status', label: tx('Durum'), type: 'select', options: toOptions(VEHICLE_STATUS_LABELS) },
        { name: 'daily_price', label: tx('Günlük fiyat (TL)'), type: 'number', step: '0.01', required: true },
        { name: 'weekly_price', label: tx('Haftalık fiyat (TL)'), type: 'number', step: '0.01', required: true },
        { name: 'monthly_price', label: tx('Aylık fiyat (TL)'), type: 'number', step: '0.01', required: true },
        { name: 'image', label: tx('Görsel'), type: 'file', hint: tx('JPG, PNG veya WEBP, en fazla 5 MB. Boş bırakılırsa mevcut görsel kalır.') },
      ]}
    />
  )
}

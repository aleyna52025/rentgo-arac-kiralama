import { branchesApi, categoriesApi, couponsApi, deleteVehicle, extraServicesApi, saveVehicle } from '../../api/admin'
import { listVehicles } from '../../api/vehicles'
import CrudPage from '../../components/panel/CrudPage'
import { Badge, VehicleImage, VehicleStatusBadge } from '../../components/ui'
import { useBranches, useCategories } from '../../hooks/queries'
import {
  BODY_TYPE_LABELS, DISCOUNT_TYPE_LABELS, FUEL_LABELS, TRANSMISSION_LABELS, VEHICLE_STATUS_LABELS, toOptions,
} from '../../utils/constants'
import { formatDate, formatKm, formatPrice, fromApiDate, toApiDate } from '../../utils/format'
import { vehiclePhoto } from '../../utils/vehiclePhotos'

const CURRENT_YEAR = new Date().getFullYear()
const num = (v) => (v === '' || v == null ? null : Number(v))

export function Categories() {
  return (
    <CrudPage
      title="Kategoriler" singular="Kategori" description="Araç sınıfları ve her sınıfın sürücü şartları."
      queryKey={['categories']} list={categoriesApi.list} create={categoriesApi.create} update={categoriesApi.update} remove={categoriesApi.remove}
      emptyValues={{ name: '', description: '', min_age: 18, min_license_years: 0 }}
      toPayload={(v) => ({ ...v, min_age: num(v.min_age), min_license_years: num(v.min_license_years) })}
      columns={[
        { key: 'name', header: 'Ad', render: (r) => <span className="font-medium text-text">{r.name}</span> },
        { key: 'description', header: 'Açıklama', hideOnMobile: true },
        { key: 'rules', header: 'Sürücü şartı', render: (r) => `${r.min_age}+ yaş · ${r.min_license_years > 0 ? `${r.min_license_years}+ yıl ehliyet` : 'ehliyet şartı yok'}` },
      ]}
      fields={[
        { name: 'name', label: 'Ad', required: true },
        { name: 'description', label: 'Açıklama' },
        { name: 'min_age', label: 'Asgari sürücü yaşı', type: 'number', min: 18, required: true },
        { name: 'min_license_years', label: 'Asgari ehliyet yılı', type: 'number', min: 0, required: true },
      ]}
    />
  )
}

export function Branches() {
  return (
    <CrudPage
      title="Şubeler" singular="Şube" description="Teslim alma ve iade noktaları."
      queryKey={['branches']} list={branchesApi.list} create={branchesApi.create} update={branchesApi.update} remove={branchesApi.remove}
      emptyValues={{ name: '', city: '', address: '', phone: '' }}
      columns={[
        { key: 'name', header: 'Şube', render: (r) => <span className="font-medium text-text">{r.name}</span> },
        { key: 'city', header: 'Şehir' },
        { key: 'address', header: 'Adres', hideOnMobile: true },
        { key: 'phone', header: 'Telefon', hideOnMobile: true },
      ]}
      fields={[
        { name: 'name', label: 'Şube adı', required: true },
        { name: 'city', label: 'Şehir', required: true },
        { name: 'address', label: 'Adres', required: true, wide: true },
        { name: 'phone', label: 'Telefon' },
      ]}
    />
  )
}

export function Extras() {
  return (
    <CrudPage
      title="Ek Hizmetler" singular="Ek hizmet" description="Rezervasyona günlük ücretle eklenen hizmetler. Pasif hizmet müşteriye gösterilmez."
      queryKey={['extras']} list={extraServicesApi.list} create={extraServicesApi.create} update={extraServicesApi.update} remove={extraServicesApi.remove}
      emptyValues={{ name: '', description: '', price_per_day: '', is_active: true }}
      columns={[
        { key: 'name', header: 'Hizmet', render: (r) => <span className="font-medium text-text">{r.name}</span> },
        { key: 'description', header: 'Açıklama', hideOnMobile: true },
        { key: 'price', header: 'Günlük', align: 'right', render: (r) => formatPrice(r.price_per_day) },
        { key: 'active', header: 'Durum', render: (r) => <Badge tone={r.is_active ? 'success' : 'neutral'}>{r.is_active ? 'Aktif' : 'Pasif'}</Badge> },
      ]}
      fields={[
        { name: 'name', label: 'Ad', required: true },
        { name: 'price_per_day', label: 'Günlük ücret (TL)', type: 'number', step: '0.01', min: 0, required: true },
        { name: 'description', label: 'Açıklama', wide: true },
        { name: 'is_active', label: 'Aktif', type: 'checkbox' },
      ]}
    />
  )
}

export function Coupons() {
  return (
    <CrudPage
      title="Kampanyalar (Kuponlar)" singular="Kupon" description="Rezervasyonda kullanılan indirim kodları. Kullanılmış kupon silinemez; pasife alın."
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
        { key: 'code', header: 'Kod', render: (r) => <span className="font-mono font-semibold text-text">{r.code}</span> },
        { key: 'value', header: 'İndirim', render: (r) => (r.discount_type === 'percent' ? `%${Number(r.value)}` : formatPrice(r.value)) },
        { key: 'dates', header: 'Geçerlilik', render: (r) => `${formatDate(r.valid_from)} – ${formatDate(r.valid_to)}` },
        { key: 'usage', header: 'Kullanım', render: (r) => `${r.used_count}${r.usage_limit ? ` / ${r.usage_limit}` : ''}` },
        { key: 'active', header: 'Durum', render: (r) => <Badge tone={r.is_active ? 'success' : 'neutral'}>{r.is_active ? 'Aktif' : 'Pasif'}</Badge> },
      ]}
      fields={[
        { name: 'code', label: 'Kod', required: true, hint: 'Büyük harfe çevrilir' },
        { name: 'discount_type', label: 'İndirim türü', type: 'select', options: toOptions(DISCOUNT_TYPE_LABELS), required: true },
        { name: 'value', label: 'Değer', type: 'number', step: '0.01', min: 0, required: true, hint: 'Yüzde için en fazla 100' },
        { name: 'usage_limit', label: 'Kullanım limiti', type: 'number', min: 1, hint: 'Boş: sınırsız' },
        { name: 'valid_from', label: 'Başlangıç', type: 'date', required: true },
        { name: 'valid_to', label: 'Bitiş', type: 'date', required: true },
        { name: 'is_active', label: 'Aktif', type: 'checkbox' },
      ]}
    />
  )
}

export function Vehicles() {
  const { data: categories = [] } = useCategories()
  const { data: branches = [] } = useBranches()
  return (
    <CrudPage
      title="Araçlar" singular="Araç" description="Filodaki araçlar. Rezervasyonu olan aracı silmek yerine bakıma alın." modalSize="lg"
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
        { key: 'name', header: 'Araç', render: (r) => <div><p className="font-medium text-text">{r.brand} {r.model} <span className="text-muted">{r.year}</span></p><p className="text-xs text-muted">{r.plate} · {r.category.name}</p></div> },
        { key: 'branch', header: 'Şube', hideOnMobile: true, render: (r) => r.branch.name },
        { key: 'km', header: 'Kilometre', render: (r) => formatKm(r.mileage) },
        { key: 'price', header: 'Günlük', align: 'right', render: (r) => formatPrice(r.daily_price, { round: true }) },
        { key: 'status', header: 'Durum', render: (r) => <VehicleStatusBadge status={r.status} /> },
      ]}
      fields={[
        { name: 'brand', label: 'Marka', required: true },
        { name: 'model', label: 'Model', required: true },
        { name: 'year', label: 'Model yılı', type: 'number', required: true },
        { name: 'plate', label: 'Plaka', required: true, hint: 'Örn. 34 ABC 123' },
        { name: 'category_id', label: 'Kategori', type: 'select', required: true, options: categories.map((c) => ({ value: String(c.id), label: c.name })) },
        { name: 'branch_id', label: 'Bulunduğu şube', type: 'select', required: true, options: branches.map((b) => ({ value: String(b.id), label: b.name })) },
        { name: 'transmission', label: 'Vites', type: 'select', options: toOptions(TRANSMISSION_LABELS) },
        { name: 'fuel', label: 'Yakıt', type: 'select', options: toOptions(FUEL_LABELS) },
        { name: 'body_type', label: 'Gövde tipi', type: 'select', options: toOptions(BODY_TYPE_LABELS) },
        { name: 'seats', label: 'Koltuk', type: 'number', min: 1 },
        { name: 'mileage', label: 'Kilometre', type: 'number', min: 0 },
        { name: 'status', label: 'Durum', type: 'select', options: toOptions(VEHICLE_STATUS_LABELS) },
        { name: 'daily_price', label: 'Günlük fiyat (TL)', type: 'number', step: '0.01', required: true },
        { name: 'weekly_price', label: 'Haftalık fiyat (TL)', type: 'number', step: '0.01', required: true },
        { name: 'monthly_price', label: 'Aylık fiyat (TL)', type: 'number', step: '0.01', required: true },
        { name: 'image', label: 'Görsel', type: 'file', hint: 'JPG, PNG veya WEBP, en fazla 5 MB. Boş bırakılırsa mevcut görsel kalır.' },
      ]}
    />
  )
}

import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../context/authContext'
import GuestRoute from './GuestRoute'
import PrivateRoute from './PrivateRoute'
import RoleRoute from './RoleRoute'

const authValue = (overrides = {}) => ({
  user: null,
  role: null,
  isAuthenticated: false,
  isLoading: false,
  logout: vi.fn(),
  ...overrides,
})

const customer = authValue({ isAuthenticated: true, role: 'customer', user: { first_name: 'Cem', last_name: 'M', email: 'c@x.com' } })
const manager = authValue({ isAuthenticated: true, role: 'manager', user: { first_name: 'Su', last_name: 'B', email: 'm@x.com' } })
const admin = authValue({ isAuthenticated: true, role: 'admin', user: { first_name: 'Ada', last_name: 'Y', email: 'a@x.com' } })

function renderAt(entry, auth) {
  return render(
    <HelmetProvider>
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[entry]}>
          <Routes>
            <Route path="/" element={<p>ANASAYFA</p>} />
            <Route path="/sube" element={<p>SUBE</p>} />
            <Route element={<GuestRoute />}>
              <Route path="/giris" element={<p>GIRIS SAYFASI</p>} />
            </Route>
            <Route element={<PrivateRoute />}>
              <Route path="/profil" element={<p>PROFIL</p>} />
              <Route element={<RoleRoute roles={['customer']} />}>
                <Route path="/hesabim/rezervasyonlarim" element={<p>REZERVASYONLARIM</p>} />
              </Route>
              <Route element={<RoleRoute roles={['admin']} />}>
                <Route path="/yonetim" element={<p>YONETIM</p>} />
              </Route>
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </HelmetProvider>,
  )
}

describe('PrivateRoute', () => {
  it('misafiri giriş sayfasına yönlendirir', () => {
    renderAt('/profil', authValue())
    expect(screen.getByText('GIRIS SAYFASI')).toBeInTheDocument()
    expect(screen.queryByText('PROFIL')).not.toBeInTheDocument()
  })

  it('oturum geri yüklenirken içeriği göstermez, yükleniyor gösterir', () => {
    renderAt('/profil', authValue({ isLoading: true }))
    expect(screen.getByText(/Oturum kontrol ediliyor/)).toBeInTheDocument()
    expect(screen.queryByText('GIRIS SAYFASI')).not.toBeInTheDocument()
  })

  it('giriş yapmış kullanıcıyı içeri alır', () => {
    renderAt('/profil', customer)
    expect(screen.getByText('PROFIL')).toBeInTheDocument()
  })
})

describe('RoleRoute', () => {
  it('yetkisiz rol hata sayfası görmez, kendi ana sayfasına yönlendirilir', () => {
    renderAt('/yonetim', customer)
    expect(screen.getByText('ANASAYFA')).toBeInTheDocument()
    expect(screen.queryByText('YONETIM')).not.toBeInTheDocument()
  })

  it('admin müşteri sayfasına girerse yönetim paneline gider', () => {
    renderAt('/hesabim/rezervasyonlarim', admin)
    expect(screen.getByText('YONETIM')).toBeInTheDocument()
  })

  it('yetkili rolü içeri alır', () => {
    renderAt('/yonetim', admin)
    expect(screen.getByText('YONETIM')).toBeInTheDocument()
  })

  it('misafir önce girişe yönlendirilir', () => {
    renderAt('/yonetim', authValue())
    expect(screen.getByText('GIRIS SAYFASI')).toBeInTheDocument()
  })
})

describe('GuestRoute', () => {
  it('giriş yapmış müşteriyi giriş sayfasından ana sayfaya gönderir', () => {
    renderAt('/giris', customer)
    expect(screen.getByText('ANASAYFA')).toBeInTheDocument()
  })

  it('giriş yapmış yöneticiyi yönetim paneline gönderir', () => {
    renderAt('/giris', admin)
    expect(screen.getByText('YONETIM')).toBeInTheDocument()
  })

  it('şube yöneticisi girişten sonra müşteri sayfasına değil kendi paneline gider', () => {
    renderAt({ pathname: '/giris', state: { from: { pathname: '/hesabim/rezervasyonlarim', search: '' } } }, manager)
    expect(screen.getByText('SUBE')).toBeInTheDocument()
  })

  it('girişten sonra, önce gitmek istenen sayfaya geri döner', () => {
    renderAt({ pathname: '/giris', state: { from: { pathname: '/profil', search: '' } } }, customer)
    expect(screen.getByText('PROFIL')).toBeInTheDocument()
  })
})

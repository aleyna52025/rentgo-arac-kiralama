import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HelmetProvider } from 'react-helmet-async'
import { MemoryRouter } from 'react-router-dom'
import { AuthContext } from '../context/authContext'

export const guestAuth = {
  user: null, role: null, status: 'guest', isLoading: false, isAuthenticated: false,
  login: async () => {}, register: async () => {}, verifyEmail: async () => {}, verifyLogin: async () => {}, logout: async () => {}, reloadUser: async () => {}, setUser: () => {},
}

export const customerAuth = {
  ...guestAuth,
  status: 'authenticated',
  isAuthenticated: true,
  role: 'customer',
  user: { id: 3, email: 'cem@x.com', first_name: 'Cem', last_name: 'Müşteri', role: 'customer' },
}

export function renderWithProviders(ui, { route = '/', auth = guestAuth } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={auth}>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    </HelmetProvider>,
  )
}

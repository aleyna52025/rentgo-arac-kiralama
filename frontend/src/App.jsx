import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { HelmetProvider } from 'react-helmet-async'
import { Toaster } from 'react-hot-toast'
import AuthProvider from './context/AuthProvider'
import { createRouter } from './routes'

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          const status = error?.response?.status
          return (!status || status >= 500) && failureCount < 2
        },
      },
    },
  })
}

export default function App() {
  const [queryClient] = useState(makeQueryClient)
  const [router] = useState(createRouter)

  return (
    <HelmetProvider>
      <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 4500,
              style: { borderRadius: '4px', background: '#fff', color: 'var(--c-fg)', border: '1px solid var(--c-line)', fontSize: '14px', fontWeight: 500, boxShadow: 'var(--shadow-pop)' },
            }}
          />
        </AuthProvider>
      </QueryClientProvider>
      </MotionConfig>
    </HelmetProvider>
  )
}

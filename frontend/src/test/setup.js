import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

if (typeof window !== 'undefined') window.scrollTo = vi.fn()

if (typeof window !== 'undefined' && !window.IntersectionObserver) {
  window.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  }
}

if (typeof URL !== 'undefined' && !URL.createObjectURL) {
  let n = 0
  URL.createObjectURL = () => `blob:test/${(n += 1)}`
  URL.revokeObjectURL = () => {}
}

afterEach(() => {
  cleanup()
  try {
    localStorage.clear()
  } catch {
  }
})

import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { parseFilters, toSearchParams } from '../utils/vehicleFilters'

export function useUrlFilters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])

  const setFilters = useCallback(
    (patch, { keepPage = false } = {}) => {
      const next = { ...parseFilters(searchParams), ...patch }
      if (!keepPage && !('page' in patch)) delete next.page
      setSearchParams(toSearchParams(next))
    },
    [searchParams, setSearchParams],
  )

  const clearFilters = useCallback(() => {
    const { start, end, pickup_branch, return_branch } = parseFilters(searchParams)
    setSearchParams(toSearchParams({ start, end, pickup_branch, return_branch }))
  }, [searchParams, setSearchParams])

  return { filters, setFilters, clearFilters }
}

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  getVehicle, listAvailableVehicles, listBranches, listCategories, listExtraServices, listVehicleReviews, listVehicles,
} from '../api/vehicles'
import { quote } from '../api/reservations'
import { hasTripDates, toApiParams } from '../utils/vehicleFilters'

export const qk = {
  vehicles: (params) => ['vehicles', params],
  vehicle: (id) => ['vehicle', String(id)],
  reviews: (id, params) => ['reviews', String(id), params],
  categories: ['categories'],
  branches: ['branches'],
  extras: ['extras'],
  quote: (payload) => ['quote', payload],
  availability: (params) => ['availability', params],
}

const STATIC_STALE = 10 * 60_000

export const useCategories = () => useQuery({ queryKey: qk.categories, queryFn: listCategories, staleTime: STATIC_STALE })
export const useBranches = () => useQuery({ queryKey: qk.branches, queryFn: () => listBranches(), staleTime: STATIC_STALE })
export const useExtraServices = () => useQuery({ queryKey: qk.extras, queryFn: listExtraServices, staleTime: STATIC_STALE })

export function useVehicleList(filters, pageSize) {
  const params = toApiParams(filters, pageSize)
  const fetcher = hasTripDates(filters) ? listAvailableVehicles : listVehicles
  return useQuery({
    queryKey: qk.vehicles({ ...params, mode: hasTripDates(filters) ? 'available' : 'all' }),
    queryFn: () => fetcher(params),
    placeholderData: keepPreviousData,
  })
}

export const useVehicle = (id) =>
  useQuery({ queryKey: qk.vehicle(id), queryFn: () => getVehicle(id), enabled: Boolean(id), retry: false })

export const useVehicleReviews = (id, params = {}) =>
  useQuery({ queryKey: qk.reviews(id, params), queryFn: () => listVehicleReviews(id, params), enabled: Boolean(id), placeholderData: keepPreviousData })

export function useVehicleAvailability(vehicle, start, end) {
  const params = vehicle && start && end
    ? { start, end, pickup_branch: vehicle.branch.id, search: vehicle.plate, page_size: 5 }
    : null
  return useQuery({
    queryKey: qk.availability({ id: vehicle?.id, start, end }),
    queryFn: async () => {
      const res = await listAvailableVehicles(params)
      return res.results.some((v) => v.id === vehicle.id)
    },
    enabled: Boolean(params),
    staleTime: 30_000,
  })
}

export function useQuote(payload, enabled) {
  return useQuery({
    queryKey: qk.quote(payload),
    queryFn: () => quote(payload),
    enabled: Boolean(enabled && payload),
    retry: false,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}

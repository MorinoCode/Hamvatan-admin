import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchPlacementCapacity,
  fetchPlacements,
  updatePlacement,
  type PlacementPatch,
} from '@/services/adminService'

export interface CapacityParams {
  from?: string
  to?: string
}

export const placementKeys = {
  list: ['admin', 'placements'] as const,
  capacity: (params: CapacityParams = {}) => ['admin', 'placements', 'capacity', params] as const,
}

export function usePlacements() {
  return useQuery({
    queryKey: placementKeys.list,
    queryFn: fetchPlacements,
    staleTime: 30 * 1000,
  })
}

export function usePlacementCapacity(params: CapacityParams = {}) {
  return useQuery({
    queryKey: placementKeys.capacity(params),
    queryFn: () => fetchPlacementCapacity(params),
    staleTime: 60 * 1000,
  })
}

export function useUpdatePlacement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ code, patch }: { code: string; patch: PlacementPatch }) => updatePlacement(code, patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  })
}

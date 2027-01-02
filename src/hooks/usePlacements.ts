import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchPlacements, updatePlacement, type PlacementPatch } from '@/services/adminService'

export const placementKeys = {
  list: ['admin', 'placements'] as const,
}

export function usePlacements() {
  return useQuery({
    queryKey: placementKeys.list,
    queryFn: fetchPlacements,
    staleTime: 30 * 1000,
  })
}

export function useUpdatePlacement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ code, patch }: { code: string; patch: PlacementPatch }) => updatePlacement(code, patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  })
}

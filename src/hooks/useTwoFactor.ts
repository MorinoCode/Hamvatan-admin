import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  disableTwoFactor,
  enableTwoFactor,
  fetchTwoFactorStatus,
  setupTwoFactor,
  stepUp,
} from '@/services/authService'

export function useTwoFactorStatus() {
  return useQuery({ queryKey: ['auth', '2fa'], queryFn: fetchTwoFactorStatus })
}

export function useSetupTwoFactor() {
  return useMutation({ mutationFn: setupTwoFactor })
}

export function useEnableTwoFactor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (code: string) => enableTwoFactor(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', '2fa'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'team'] })
    },
  })
}

export function useStepUp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: { password: string; code: string }) => stepUp(payload),
    onSuccess: () => {
      // پنجره‌ی تأیید روی نشست تغییر کرد؛ /auth/me دوباره خوانده می‌شود.
      queryClient.invalidateQueries({ queryKey: ['auth'] })
    },
  })
}

export function useDisableTwoFactor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: { password: string; code: string }) => disableTwoFactor(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', '2fa'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'team'] })
    },
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/services/apiClient'
import { fetchCurrentUser, login, logout, verifyTwoFactor } from '@/services/authService'
import { isStaffRole } from '@/config/access'
import type { AuthResponse, LoginPayload, LoginResponse, MeResponse } from '@/types'

export const authKeys = {
  me: ['auth', 'me'] as const,
}

export function useCurrentUser() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchCurrentUser,
    staleTime: 60 * 1000,
    select: (data) => data.user,
  })
}

/**
 * آیا سرور واقعاً 2FA را برای نقش‌های مدیریتی اجباری می‌کند؟ این مقدار از همان
 * تنظیم authGuard می‌آید؛ بنر هشدار تیم فقط وقتی نمایش داده می‌شود که اجباری باشد.
 * تا وقتی /auth/me نیامده `undefined` است تا بنر بین دو حالت نلرزد.
 */
export function useTwoFactorRequired(): boolean | undefined {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchCurrentUser,
    staleTime: 60 * 1000,
    select: (data: MeResponse) => data.security?.twoFactorRequiredForStaff,
  }).data
}

export function useAuth() {
  const query = useCurrentUser()
  return {
    user: query.data ?? null,
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  }
}

function clearNonAuthQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'auth' })
}

/**
 * ورود پنل، ورود سایت نیست: حساب باید نقش admin یا moderator داشته باشد.
 * اگر کاربر عادی وارد شود، نشست همان لحظه باطل می‌شود تا نیمه‌لاگین نماند.
 */
export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: LoginPayload): Promise<LoginResponse> => {
      const data = await login(payload)
      if ('requires2fa' in data) return data
      if (!isStaffRole(data.user.role)) {
        await logout().catch(() => null)
        throw new ApiError('این حساب دسترسی مدیریت ندارد', { status: 403, code: 'forbidden' })
      }
      return data
    },
    onSuccess: (data) => {
      if ('requires2fa' in data) return
      // کش داده‌های قبلی پاک می‌شود تا نشست تازه با داده کاربر قبلی مخلوط نشود.
      clearNonAuthQueries(queryClient)
      // کاربر همان لحظه نوشته می‌شود تا ریدایرکت کند نباشد؛ سپس /auth/me تازه
      // می‌شود تا `security` (سیاست واقعی 2FA) هم بیاید.
      queryClient.setQueryData(authKeys.me, { user: data.user })
      queryClient.invalidateQueries({ queryKey: authKeys.me })
    },
  })
}

export function useVerifyTwoFactor() {
  const queryClient = useQueryClient()
  return useMutation({
    // همان گارد useLogin: کاربر عادی با 2FA هم نباید نیمه‌لاگین در پنل بماند.
    mutationFn: async (payload: { challengeToken: string; code: string }): Promise<AuthResponse> => {
      const data = await verifyTwoFactor(payload)
      if (!isStaffRole(data.user.role)) {
        await logout().catch(() => null)
        throw new ApiError('این حساب دسترسی مدیریت ندارد', { status: 403, code: 'forbidden' })
      }
      return data
    },
    onSuccess: (data) => {
      clearNonAuthQueries(queryClient)
      queryClient.setQueryData(authKeys.me, { user: data.user })
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      // اول وضعیت مهمان نوشته می‌شود تا observerهای فعال (RequireAdmin) همان لحظه
      // دوباره رندر شوند؛ بعد کش داده‌های مدیریتی پاک می‌شود. حتی با خطای شبکه هم
      // کش محلی نباید باقی بماند.
      queryClient.setQueryData(authKeys.me, { user: null })
      clearNonAuthQueries(queryClient)
    },
  })
}

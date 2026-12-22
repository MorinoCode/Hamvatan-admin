import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'

const auth = vi.hoisted(() => ({
  fetchCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  verifyTwoFactor: vi.fn(),
  fetchTwoFactorStatus: vi.fn(),
  setupTwoFactor: vi.fn(),
  enableTwoFactor: vi.fn(),
  disableTwoFactor: vi.fn(),
  stepUp: vi.fn(),
}))

vi.mock('@/services/authService', () => auth)

import {
  authKeys,
  useAuth,
  useCurrentUser,
  useLogin,
  useLogout,
  useTwoFactorRequired,
  useVerifyTwoFactor,
} from '@/hooks/useAuth'
import {
  useDisableTwoFactor,
  useEnableTwoFactor,
  useSetupTwoFactor,
  useStepUp,
  useTwoFactorStatus,
} from '@/hooks/useTwoFactor'

const staff = {
  id: 'u1',
  email: 'a@b.se',
  displayName: 'ادمین',
  role: 'admin' as const,
  emailVerified: true,
  createdAt: '2026-01-01',
}

let queryClient: QueryClient
const invalidateSpy = vi.fn()

beforeEach(() => {
  for (const fn of Object.values(auth)) fn.mockReset()
  invalidateSpy.mockReset().mockResolvedValue(undefined)
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.invalidateQueries = invalidateSpy as never
})

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

describe('useCurrentUser / useAuth', () => {
  it('کاربر و سیاست 2FA را انتخاب می‌کند', async () => {
    auth.fetchCurrentUser.mockResolvedValue({
      user: staff,
      security: { twoFactorRequiredForStaff: true },
    })
    const user = renderHook(() => useCurrentUser(), { wrapper })
    const required = renderHook(() => useTwoFactorRequired(), { wrapper })
    const authState = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(user.result.current.data).toEqual(staff))
    await waitFor(() => expect(required.result.current).toBe(true))
    await waitFor(() => expect(authState.result.current.user).toEqual(staff))
    expect(authState.result.current.isLoading).toBe(false)
    expect(authState.result.current.isError).toBe(false)
  })

  it('کاربر مهمان و نبود سیاست را پوشش می‌دهد', async () => {
    auth.fetchCurrentUser.mockResolvedValue({ user: null })
    const required = renderHook(() => useTwoFactorRequired(), { wrapper })
    const authState = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(authState.result.current.user).toBeNull())
    expect(required.result.current).toBeUndefined()
    expect(authState.result.current.user).toBeNull()
  })

  it('در حال بارگذاری و خطا را گزارش می‌کند', async () => {
    auth.fetchCurrentUser.mockRejectedValue(new Error('x'))
    const loading = renderHook(() => useAuth(), { wrapper })
    expect(loading.result.current.isLoading).toBe(true)
    await waitFor(() => expect(loading.result.current.isError).toBe(true))
    expect(loading.result.current.user).toBeNull()
  })
})

describe('useLogin', () => {
  it('ورود کارمند را ذخیره و کش نشست را تازه می‌کند', async () => {
    auth.login.mockResolvedValue({ user: staff })
    const { result } = renderHook(() => useLogin(), { wrapper })
    await act(async () => {
      await result.current.mutateAsync({ email: 'a@b.se', password: 'x' })
    })
    expect(queryClient.getQueryData(authKeys.me)).toEqual({ user: staff })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: authKeys.me })
  })

  it('چالش 2FA را بدون نوشتن نشست برمی‌گرداند', async () => {
    auth.login.mockResolvedValue({ requires2fa: true, challengeToken: 't', expiresIn: 60 })
    const { result } = renderHook(() => useLogin(), { wrapper })
    await act(async () => {
      await expect(result.current.mutateAsync({ email: 'a@b.se', password: 'x' })).resolves.toEqual({
        requires2fa: true,
        challengeToken: 't',
        expiresIn: 60,
      })
    })
    expect(queryClient.getQueryData(authKeys.me)).toBeUndefined()
    expect(invalidateSpy).not.toHaveBeenCalled()
  })

  it('حساب غیرکارمند را با 403 رد و نشست را باطل می‌کند', async () => {
    auth.login.mockResolvedValue({ user: { ...staff, role: 'member' } })
    auth.logout.mockResolvedValue({ ok: true })
    const { result } = renderHook(() => useLogin(), { wrapper })
    await act(async () => {
      await expect(result.current.mutateAsync({ email: 'a@b.se', password: 'x' })).rejects.toMatchObject({
        status: 403,
        code: 'forbidden',
      })
    })
    expect(auth.logout).toHaveBeenCalled()
  })

  it('خطای خروج را نادیده می‌گیرد', async () => {
    auth.login.mockResolvedValue({ user: { ...staff, role: 'member' } })
    auth.logout.mockRejectedValue(new Error('net'))
    const { result } = renderHook(() => useLogin(), { wrapper })
    await act(async () => {
      await expect(result.current.mutateAsync({ email: 'a@b.se', password: 'x' })).rejects.toMatchObject({
        status: 403,
      })
    })
  })
})

describe('other auth mutations', () => {
  it('تأیید 2FA نشست را می‌نویسد', async () => {
    auth.verifyTwoFactor.mockResolvedValue({ user: staff })
    const { result } = renderHook(() => useVerifyTwoFactor(), { wrapper })
    await act(async () => {
      await result.current.mutateAsync({ challengeToken: 't', code: '1' })
    })
    expect(queryClient.getQueryData(authKeys.me)).toEqual({ user: staff })
  })

  it('تأیید 2FA حساب غیرکارمند را با 403 رد و نشست را باطل می‌کند', async () => {
    auth.verifyTwoFactor.mockResolvedValue({ user: { ...staff, role: 'member' } })
    auth.logout.mockResolvedValue({ ok: true })
    const { result } = renderHook(() => useVerifyTwoFactor(), { wrapper })
    await act(async () => {
      await expect(result.current.mutateAsync({ challengeToken: 't', code: '1' })).rejects.toMatchObject({
        status: 403,
        code: 'forbidden',
      })
    })
    expect(auth.logout).toHaveBeenCalled()
    expect(queryClient.getQueryData(authKeys.me)).toBeUndefined()
  })

  it('اگر خروج حساب غیرکارمند هم شکست بخورد، همچنان با 403 رد می‌شود', async () => {
    auth.verifyTwoFactor.mockResolvedValue({ user: { ...staff, role: 'member' } })
    auth.logout.mockRejectedValue(new Error('network'))
    const { result } = renderHook(() => useVerifyTwoFactor(), { wrapper })
    await act(async () => {
      await expect(result.current.mutateAsync({ challengeToken: 't', code: '1' })).rejects.toMatchObject({
        status: 403,
        code: 'forbidden',
      })
    })
    expect(auth.logout).toHaveBeenCalled()
  })

  it('خروج کاربر null را می‌نویسد و کش غیرنشست را پاک می‌کند', async () => {
    auth.logout.mockResolvedValue({ ok: true })
    queryClient.setQueryData(['admin', 'stats'], { a: 1 })
    queryClient.setQueryData(authKeys.me, { user: staff })
    const { result } = renderHook(() => useLogout(), { wrapper })
    await act(async () => {
      await result.current.mutateAsync()
    })
    expect(queryClient.getQueryData(authKeys.me)).toEqual({ user: null })
    expect(queryClient.getQueryData(['admin', 'stats'])).toBeUndefined()
  })

  it('وضعیت 2FA و راه‌اندازی', async () => {
    auth.fetchTwoFactorStatus.mockResolvedValue({ enabled: false })
    auth.setupTwoFactor.mockResolvedValue({ secret: 's', recoveryCodes: [] })
    const status = renderHook(() => useTwoFactorStatus(), { wrapper })
    await waitFor(() => expect(status.result.current.isSuccess).toBe(true))
    const setup = renderHook(() => useSetupTwoFactor(), { wrapper })
    await act(async () => {
      await setup.result.current.mutateAsync()
    })
    expect(auth.setupTwoFactor).toHaveBeenCalled()
  })

  it('فعال‌سازی و غیرفعال‌سازی کش 2FA و تیم را تازه می‌کنند', async () => {
    auth.enableTwoFactor.mockResolvedValue({ ok: true })
    auth.disableTwoFactor.mockResolvedValue({ ok: true })
    const enable = renderHook(() => useEnableTwoFactor(), { wrapper })
    await act(async () => {
      await enable.result.current.mutateAsync('123456')
    })
    expect(auth.enableTwoFactor).toHaveBeenCalledWith('123456')
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['auth', '2fa'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['admin', 'team'] })

    const disable = renderHook(() => useDisableTwoFactor(), { wrapper })
    await act(async () => {
      await disable.result.current.mutateAsync({ password: 'p', code: 'c' })
    })
    expect(auth.disableTwoFactor).toHaveBeenCalledWith({ password: 'p', code: 'c' })
  })

  it('step-up کش auth را تازه می‌کند', async () => {
    auth.stepUp.mockResolvedValue({ ok: true, stepUpMinutes: 5 })
    const { result } = renderHook(() => useStepUp(), { wrapper })
    await act(async () => {
      await result.current.mutateAsync({ password: 'p', code: 'c' })
    })
    expect(auth.stepUp).toHaveBeenCalledWith({ password: 'p', code: 'c' })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['auth'] })
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))

vi.mock('@/services/apiClient', () => ({
  ApiError: class ApiError extends Error {},
  apiClient: { get, post },
}))

import * as auth from '@/services/authService'

describe('authService', () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue({})
    post.mockReset().mockResolvedValue({})
  })

  it('همهٔ درخواست‌های احراز هویت به مسیر درست می‌روند', async () => {
    await auth.fetchCurrentUser()
    expect(get).toHaveBeenCalledWith('/auth/me')

    await auth.login({ email: 'a@b.se', password: 'x' })
    expect(post).toHaveBeenCalledWith('/auth/login', { email: 'a@b.se', password: 'x' })

    await auth.verifyTwoFactor({ challengeToken: 't', code: '123456' })
    expect(post).toHaveBeenCalledWith('/auth/2fa/verify', { challengeToken: 't', code: '123456' })

    await auth.fetchTwoFactorStatus()
    expect(get).toHaveBeenCalledWith('/auth/2fa/status')

    await auth.setupTwoFactor()
    expect(post).toHaveBeenCalledWith('/auth/2fa/setup')

    await auth.enableTwoFactor('123456')
    expect(post).toHaveBeenCalledWith('/auth/2fa/enable', { code: '123456' })

    await auth.disableTwoFactor({ password: 'p', code: 'c' })
    expect(post).toHaveBeenCalledWith('/auth/2fa/disable', { password: 'p', code: 'c' })

    await auth.stepUp({ password: 'p', code: 'c' })
    expect(post).toHaveBeenCalledWith('/auth/step-up', { password: 'p', code: 'c' })

    await auth.logout()
    expect(post).toHaveBeenCalledWith('/auth/logout')
  })
})

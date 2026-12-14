import { apiClient } from '@/services/apiClient'
import type { AuthResponse, LoginPayload, LoginResponse, MeResponse } from '@/types'

// همان نشست سایت: POST /auth/login کوکی HttpOnly می‌گذارد و /auth/me نقش را برمی‌گرداند.
export function fetchCurrentUser(): Promise<MeResponse> {
  return apiClient.get<MeResponse>('/auth/me')
}

export function login(payload: LoginPayload): Promise<LoginResponse> {
  return apiClient.post<LoginResponse>('/auth/login', payload)
}

export function verifyTwoFactor(payload: {
  challengeToken: string
  code: string
}): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>('/auth/2fa/verify', payload)
}

export interface TwoFactorSetup {
  secret: string
  otpauthUrl: string
  qrDataUrl: string
  recoveryCodes: string[]
}

export function fetchTwoFactorStatus(): Promise<{ enabled: boolean }> {
  return apiClient.get('/auth/2fa/status')
}

export function setupTwoFactor(): Promise<TwoFactorSetup> {
  return apiClient.post('/auth/2fa/setup')
}

export function enableTwoFactor(code: string): Promise<{ ok: boolean }> {
  return apiClient.post('/auth/2fa/enable', { code })
}

export function disableTwoFactor(payload: { password: string; code: string }): Promise<{ ok: boolean }> {
  return apiClient.post('/auth/2fa/disable', payload)
}

export function stepUp(payload: { password: string; code: string }): Promise<{ ok: boolean; stepUpMinutes: number }> {
  return apiClient.post('/auth/step-up', payload)
}

export function logout(): Promise<{ ok: boolean }> {
  return apiClient.post<{ ok: boolean }>('/auth/logout')
}

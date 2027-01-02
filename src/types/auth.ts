export interface AdminUser {
  id: string
  email: string
  displayName: string
  role: 'member' | 'moderator' | 'finance' | 'admin'
  emailVerified: boolean
  createdAt: string
  // فقط از /auth/me برمی‌گردند؛ برای «۲FA اجباری» و «تأیید مجدد» لازم‌اند.
  twoFactorEnabled?: boolean
  stepUpUntil?: string | null
}

export interface MeResponse {
  user: AdminUser | null
  /** سیاست واقعی سرور؛ همان مقداری که authGuard اعمال می‌کند. */
  security?: TwoFactorPolicy
}

export interface TwoFactorPolicy {
  twoFactorRequiredForStaff: boolean
}

export interface AuthResponse {
  user: AdminUser
}

export interface TwoFactorChallenge {
  requires2fa: true
  challengeToken: string
  expiresIn: number
}

export type LoginResponse = AuthResponse | TwoFactorChallenge

export interface LoginPayload {
  email: string
  password: string
}

export type FieldErrors = Record<string, string>

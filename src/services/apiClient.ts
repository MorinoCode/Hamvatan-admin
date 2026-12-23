import axios, { type AxiosRequestConfig } from 'axios'
import { env } from '@/config/env'
import type { FieldErrors } from '@/types'

/** خطای یکسان درخواست‌های پنل: پیام فارسی + کد و خطای فیلدهای سرور. */
export class ApiError extends Error {
  status?: number
  code?: string
  fields?: FieldErrors

  constructor(message: string, options: { status?: number; code?: string; fields?: FieldErrors } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code
    this.fields = options.fields
  }
}

interface ErrorResponseBody {
  message?: string
  code?: string
  fields?: FieldErrors
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  const response = (error as { response?: { status?: number; data?: ErrorResponseBody } })?.response
  const status = response?.status
  const data = response?.data
  const message = data?.message ?? (status ? `خطای سرور (${status})` : 'ارتباط با سرور برقرار نشد')

  return new ApiError(message, { status, code: data?.code, fields: data?.fields })
}

let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

const AUTH_STATUS_EXEMPT_URLS = ['/auth/login', '/auth/2fa/verify', '/auth/me']

function isAuthFlowUrl(url: string | undefined): boolean {
  if (!url) return false
  return AUTH_STATUS_EXEMPT_URLS.some((prefix) => url.includes(prefix))
}

const client = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15000,
  // نشست در کوکی HttpOnly است (همان نشست سایت)؛ توکنی در جاوااسکریپت نیست.
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

function readCookie(name: string): string {
  for (const part of document.cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return ''
}

// double-submit CSRF: همان مقدار کوکی خواندنی در هدر تکرار می‌شود تا سرور
// درخواست مرورگری بدون توکن (یا با توکن سایت دیگر) را رد کند.
client.interceptors.request.use((config) => {
  const token = readCookie('tillsamans_csrf')
  if (token) config.headers.set('X-CSRF-Token', token)
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error)
    const requestUrl = (error as { config?: { url?: string } })?.config?.url
    if (apiError.status === 401 && !isAuthFlowUrl(requestUrl)) {
      unauthorizedHandler?.()
    }
    return Promise.reject(apiError)
  },
)

export const apiClient = {
  get: async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    const response = await client.get<T>(url, config)
    return response.data
  },
  post: async <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> => {
    // هدر پیش‌فرض JSON است؛ Fastify بدنه خالی با این هدر را ۴۰۰ می‌داند. درخواست‌هایی
    // مثل خروج و شروع 2FA بدنه ندارند، پس بدنه JSON خالی می‌فرستیم تا ۴۰۰ نگیرند.
    const response = await client.post<T>(url, data ?? {}, config)
    return response.data
  },
  patch: async <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> => {
    const response = await client.patch<T>(url, data, config)
    return response.data
  },
  delete: async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
    const response = await client.delete<T>(url, config)
    return response.data
  },
}

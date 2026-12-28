import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
}))

vi.mock('@/services/apiClient', () => ({
  apiClient: { get: api.get, post: vi.fn(), patch: api.patch, delete: vi.fn() },
}))

import AppConfigPage from '@/pages/AppConfigPage/AppConfigPage'
import { fetchAdminAppConfigs, updateAdminAppConfig, type AppConfigRecord } from '@/services/appConfigService'

const sampleItems: AppConfigRecord[] = [
  {
    platform: 'ios',
    minSupportedVersion: '1.0.0',
    latestVersion: '1.2.0',
    storeUrl: 'https://apps.apple.com/app/hamvatan',
    updateMessage: 'نسخه جدید iOS',
    maintenance: false,
    maintenanceMessage: null,
    updatedAt: '2026-12-25T10:00:00Z',
  },
  {
    platform: 'android',
    minSupportedVersion: '1.0.0',
    latestVersion: '1.1.0',
    storeUrl: null,
    updateMessage: null,
    maintenance: true,
    maintenanceMessage: 'در حال ارتقا',
    updatedAt: null,
  },
]

function makeWrapper(out?: { qc?: QueryClient }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  if (out) out.qc = qc
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  api.get.mockResolvedValue({ items: sampleItems })
  api.patch.mockImplementation((url: string, patch: Record<string, unknown>) =>
    Promise.resolve({
      platform: url.endsWith('/ios') ? 'ios' : 'android',
      ...patch,
      updatedAt: '2026-12-25T12:00:00Z',
    }),
  )
})

describe('appConfigService', () => {
  it('fetches and patches app configs via /admin/app-config', async () => {
    await expect(fetchAdminAppConfigs()).resolves.toEqual(sampleItems)
    expect(api.get).toHaveBeenCalledWith('/admin/app-config')

    await updateAdminAppConfig('ios', {
      minSupportedVersion: '1.1.0',
      latestVersion: '1.3.0',
      storeUrl: null,
      updateMessage: null,
      maintenance: false,
      maintenanceMessage: null,
    })
    expect(api.patch).toHaveBeenCalledWith('/admin/app-config/ios', {
      minSupportedVersion: '1.1.0',
      latestVersion: '1.3.0',
      storeUrl: null,
      updateMessage: null,
      maintenance: false,
      maintenanceMessage: null,
    })
  })
})

describe('AppConfigPage', () => {
  it('renders loading, error, and platform cards cleanly', async () => {
    api.get.mockRejectedValueOnce(new Error('fail'))
    const { unmount } = render(<AppConfigPage />, { wrapper: makeWrapper() })
    expect(screen.getByText('در حال دریافت تنظیمات نسخه‌ها…')).toBeInTheDocument()
    expect(await screen.findByText('دریافت تنظیمات اپلیکیشن ممکن نشد.')).toBeInTheDocument()
    unmount()

    render(<AppConfigPage />, { wrapper: makeWrapper() })
    expect(await screen.findByText('اپلیکیشن iOS (App Store)')).toBeInTheDocument()
    expect(screen.getByText('اپلیکیشن Android (Google Play)')).toBeInTheDocument()
    expect(screen.getByText('در حال سرویس')).toBeInTheDocument()
    expect(screen.getByText('حالت نگهداری فعال')).toBeInTheDocument()
  })

  it('edits all fields, toggles maintenance, and saves updates', async () => {
    const holder: { qc?: QueryClient } = {}
    render(<AppConfigPage />, { wrapper: makeWrapper(holder) })
    await screen.findByText('اپلیکیشن iOS (App Store)')

    fireEvent.change(document.querySelector('#ios-min')!, { target: { value: ' 1.1.0 ' } })
    fireEvent.change(document.querySelector('#ios-latest')!, { target: { value: ' 1.3.0 ' } })
    fireEvent.change(document.querySelector('#ios-store')!, { target: { value: '   ' } })
    fireEvent.change(document.querySelector('#ios-update-msg')!, { target: { value: '   ' } })
    fireEvent.click(document.querySelector('#ios-min')!.closest('form')!.querySelector('input[type="checkbox"]')!)
    fireEvent.change(document.querySelector('#ios-maint-msg')!, { target: { value: ' تعمیرات ' } })

    fireEvent.click(screen.getByRole('button', { name: 'ذخیرهٔ تنظیمات IOS' }))
    expect(await screen.findByText('تنظیمات IOS ذخیره و فوراً اعمال شد.')).toBeInTheDocument()
    expect(api.patch).toHaveBeenCalledWith('/admin/app-config/ios', {
      minSupportedVersion: '1.1.0',
      latestVersion: '1.3.0',
      storeUrl: null,
      updateMessage: null,
      maintenance: true,
      maintenanceMessage: 'تعمیرات',
    })

    // Save Android with empty maintenance message -> null fallback and cache update with updatedAt null fallback
    api.patch.mockImplementationOnce(async () => {
      holder.qc?.removeQueries({ queryKey: ['admin', 'app-config'] })
      return {
        platform: 'android',
        minSupportedVersion: '1.0.0',
        latestVersion: '1.1.0',
        storeUrl: 'https://play.google.com/store/apps/details?id=se.hamvatan.app',
        updateMessage: 'آپدیت',
        maintenance: false,
        maintenanceMessage: null,
        updatedAt: null,
      }
    })
    fireEvent.change(document.querySelector('#android-store')!, {
      target: { value: 'https://play.google.com/store/apps/details?id=se.hamvatan.app' },
    })
    fireEvent.change(document.querySelector('#android-update-msg')!, { target: { value: 'آپدیت' } })
    fireEvent.change(document.querySelector('#android-maint-msg')!, { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیرهٔ تنظیمات ANDROID' }))
    expect(await screen.findByText('تنظیمات ANDROID ذخیره و فوراً اعمال شد.')).toBeInTheDocument()
  })

  it('shows server error message, fallback error message, and field errors', async () => {
    const holder: { qc?: QueryClient } = {}
    render(<AppConfigPage />, { wrapper: makeWrapper(holder) })
    await screen.findByText('اپلیکیشن iOS (App Store)')

    api.patch.mockRejectedValueOnce({
      message: 'نشانی نامعتبر',
      fields: { storeUrl: 'باید HTTPS باشد' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیرهٔ تنظیمات IOS' }))
    expect(await screen.findByText('نشانی نامعتبر')).toBeInTheDocument()
    expect(screen.getByText('باید HTTPS باشد')).toBeInTheDocument()

    api.patch.mockRejectedValueOnce({ message: '' })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیرهٔ تنظیمات IOS' }))
    await waitFor(() => expect(screen.getByText('ذخیرهٔ تنظیمات ناموفق بود')).toBeInTheDocument())

    api.patch.mockRejectedValueOnce({
      code: 'step_up_required',
      message: 'تأیید مجدد لازم است',
    })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیرهٔ تنظیمات IOS' }))
    expect(
      await screen.findByText(/تغییر تنظیمات Force Update یا حالت نگهداری اپلیکیشن/),
    ).toBeInTheDocument()
  })
})

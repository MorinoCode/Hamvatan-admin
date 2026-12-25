import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}))

vi.mock('@/services/apiClient', () => ({
  ApiError: class extends Error {
    code?: string
    fields?: Record<string, string>
  },
  apiClient: { get: api.get, post: api.post, patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/components/StepUpPrompt/StepUpPrompt', () => ({
  default: ({ onVerified }: { onVerified: () => void }) => (
    <button type="button" onClick={onVerified}>
      تأیید هویت مجدد
    </button>
  ),
}))

import { approveNews, createNews } from '@/services/adminService'
import { fetchPushEvents, fetchPushOverview, sendPushBroadcast } from '@/services/pushService'
import { useApproveNews, useCreateNews, useUpdateNews } from '@/hooks/useAdminNews'
import { usePushEvents, usePushOverview, useSendPushBroadcast } from '@/hooks/useAdminPush'
import PushPage from '@/pages/PushPage/PushPage'
import NewsFormModal from '@/components/NewsFormModal/NewsFormModal'
import { ROUTES } from '@/config/routes'
import { canOpenRoute } from '@/config/access'

let queryClient: QueryClient

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

const sampleOverview = {
  config: { enabled: true, webEnabled: true, mobileEnabled: false },
  subscribers: {
    totalActive: 12,
    inactiveTotal: 2,
    byPlatform: { web: 7, android: 3, ios: 2 },
    byChannel: { news: 9, job: 4, classified: 3 },
  },
}

const sampleEvents = {
  items: [
    {
      id: '101',
      entityType: 'news' as const,
      entityId: '55',
      triggerKind: 'publish' as const,
      channel: 'news' as const,
      categorySlug: 'sweden',
      citySlug: null,
      pushScope: 'urgent' as const,
      title: 'خبر آزمایشی فوری',
      body: 'متن کوتاه خبر',
      targetUrl: '/news/test-news',
      status: 'completed' as const,
      targetCount: 5,
      sentCount: 5,
      failedCount: 0,
      lastError: null,
      completedAt: '2026-12-22T10:00:00Z',
      createdAt: '2026-12-22T10:00:00Z',
    },
  ],
  total: 1,
  limit: 20,
  offset: 0,
}

beforeEach(() => {
  vi.clearAllMocks()
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  api.get.mockImplementation((url: string) => {
    if (url === '/admin/push/overview') return Promise.resolve(sampleOverview)
    return Promise.resolve(sampleEvents)
  })
  api.post.mockResolvedValue({
    event: { id: '201', status: 'completed' },
    dispatch: { eventsProcessed: 1, totalSent: 5, totalFailed: 0, totalDeactivated: 0 },
  })
})

describe('پوش نوتیفیکیشن پنل مدیریت', () => {
  it('دسترسی فقط برای مدیر است و سرویس‌ها مسیر و بدنهٔ درست می‌فرستند', async () => {
    expect(canOpenRoute('admin', ROUTES.push)).toBe(true)
    expect(canOpenRoute('moderator', ROUTES.push)).toBe(false)
    expect(canOpenRoute('finance', ROUTES.push)).toBe(false)

    await fetchPushOverview()
    expect(api.get).toHaveBeenCalledWith('/admin/push/overview')

    await fetchPushEvents({ channel: 'news', limit: 20, offset: 0 })
    expect(api.get).toHaveBeenCalledWith('/admin/push/events', {
      params: { channel: 'news', limit: 20, offset: 0 },
    })

    await sendPushBroadcast({ title: 'تیتر', body: 'متن', channel: 'all', targetUrl: '/news' })
    expect(api.post).toHaveBeenCalledWith('/admin/push/broadcast', {
      title: 'تیتر',
      body: 'متن',
      channel: 'all',
      targetUrl: '/news',
    })

    await approveNews('12', { sendPush: true, pushScope: 'urgent' })
    expect(api.post).toHaveBeenCalledWith('/admin/news/12/approve', {
      sendPush: true,
      pushScope: 'urgent',
    })

    const hookApprove = renderHook(() => useApproveNews(), { wrapper })
    await act(() => hookApprove.result.current.mutateAsync({ id: '14', sendPush: true, pushScope: 'category' }))
    expect(api.post).toHaveBeenCalledWith('/admin/news/14/approve', {
      sendPush: true,
      pushScope: 'category',
    })
  })

  it('صفحهٔ PushPage آمار، رویدادها، خطاها، فیلتر و ارسال دستی را مدیریت می‌کند', async () => {
    render(<PushPage />, { wrapper })

    expect(await screen.findByText('خبر آزمایشی فوری')).toBeInTheDocument()
    expect(screen.getByText('Web Push فعال')).toBeInTheDocument()
    expect(screen.getByText('FCM موبایل (حالت آزمایشی)')).toBeInTheDocument()

    // فیلتر بخش
    fireEvent.change(screen.getByLabelText('بخش'), { target: { value: 'job' } })
    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith('/admin/push/events', {
        params: { channel: 'job', limit: 20, offset: 0 },
      }),
    )

    // باز کردن مودال ارسال دستی و بررسی اعتبارسنجی‌ها
    fireEvent.click(screen.getByRole('button', { name: 'ارسال اعلان دستی' }))
    fireEvent.change(screen.getByLabelText('مخاطبان هدف'), { target: { value: 'classified' } })

    const submitBtn = screen.getByRole('button', { name: 'ارسال اعلان' })
    fireEvent.click(submitBtn)
    expect(await screen.findByText('عنوان اعلان را وارد کنید (حداقل ۲ نویسه).')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/عنوان اعلان/), { target: { value: 'اطلاعیه مهم' } })
    fireEvent.click(submitBtn)
    expect(await screen.findByText('متن اعلان را وارد کنید.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/متن کوتاه اعلان/), { target: { value: 'توضیح کامل اطلاعیه' } })
    fireEvent.change(screen.getByLabelText(/نشانی مقصد در سایت\/اپ/), { target: { value: 'https://bad.test' } })
    fireEvent.click(submitBtn)
    expect(await screen.findByText('نشانی مقصد باید مسیر داخلی سایت باشد و با / شروع شود.')).toBeInTheDocument()

    // ارسال ناموفق از سرور (با پیام و بدون پیام)
    api.post.mockRejectedValueOnce(new Error(''))
    fireEvent.change(screen.getByLabelText(/نشانی مقصد در سایت\/اپ/), { target: { value: '/news' } })
    fireEvent.click(submitBtn)
    expect(await screen.findByText('ارسال اعلان انجام نشد.')).toBeInTheDocument()

    api.post.mockRejectedValueOnce(new Error('خطای سرور'))
    fireEvent.click(submitBtn)
    expect(await screen.findByText('خطای سرور')).toBeInTheDocument()

    // خطای step_up_required فرم تأیید را باز می‌کند و پس از تأیید دوباره می‌فرستد
    api.post.mockRejectedValueOnce(Object.assign(new Error('step'), { code: 'step_up_required' }))
    fireEvent.click(submitBtn)
    fireEvent.click(await screen.findByRole('button', { name: 'تأیید هویت مجدد' }))
    expect(await screen.findByText(/ارسال موفق در این لحظه:/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'بستن' }))

    // ارسال موفق
    fireEvent.click(screen.getByRole('button', { name: 'ارسال اعلان دستی' }))
    fireEvent.change(screen.getByLabelText(/عنوان اعلان/), { target: { value: 'اطلاعیه مهم' } })
    fireEvent.change(screen.getByLabelText(/متن کوتاه اعلان/), { target: { value: 'توضیح کامل اطلاعیه' } })
    api.post.mockResolvedValueOnce({
      event: { id: '202', status: 'completed' },
      dispatch: { eventsProcessed: 1, totalSent: 7, totalFailed: 0, totalDeactivated: 0 },
    })
    fireEvent.click(screen.getByRole('button', { name: 'ارسال اعلان' }))
    expect(await screen.findByText(/ارسال موفق در این لحظه:/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'بستن' }))
    expect(screen.queryByText(/ارسال موفق در این لحظه:/)).not.toBeInTheDocument()

    // بستن مودال با دکمه انصراف و دکمه بستن (×)
    fireEvent.click(screen.getByRole('button', { name: 'ارسال اعلان دستی' }))
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    fireEvent.click(screen.getByRole('button', { name: 'ارسال اعلان دستی' }))
    fireEvent.click(screen.getByRole('button', { name: 'بستن' }))
  })

  it('حالت خالی، خطا و وضعیت لودینگ PushPage را درست نشان می‌دهد', async () => {
    api.get.mockImplementation((url: string) => {
      if (url === '/admin/push/overview') {
        return Promise.resolve({
          config: { enabled: true, webEnabled: false, mobileEnabled: true },
          subscribers: { totalActive: 0, inactiveTotal: 0, byPlatform: { web: 0, android: 0, ios: 0 }, byChannel: { news: 0, job: 0, classified: 0 } },
        })
      }
      return Promise.resolve({ items: [], total: 0, limit: 20, offset: 0 })
    })
    render(<PushPage />, { wrapper })
    expect(await screen.findByText('اعلانی ثبت نشده است')).toBeInTheDocument()
    expect(screen.getByText('FCM موبایل فعال')).toBeInTheDocument()

    api.get.mockImplementation((url: string) => {
      if (url === '/admin/push/overview') {
        return Promise.resolve({
          config: { enabled: true, webEnabled: false, mobileEnabled: true },
          subscribers: { totalActive: 0, inactiveTotal: 0, byPlatform: { web: 0, android: 0, ios: 0 }, byChannel: { news: 0, job: 0, classified: 0 } },
        })
      }
      return Promise.reject(new Error('network_fail'))
    })
    const qc2 = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc2}>
        <MemoryRouter>
          <PushPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(await screen.findByText(/دریافت تاریخچهٔ پوش ممکن نشد/)).toBeInTheDocument()
  })

  it('فرم خبر هنگام وضعیت «منتشرشده» تیک پوش و گستره ارسال را همراه بدنه می‌فرستد', async () => {
    const onClose = vi.fn()
    render(
      <NewsFormModal
        open
        item={null}
        options={{
          categories: [{ slug: 'sweden', label: 'سوئد' }],
          sources: [],
        }}
        onClose={onClose}
      />,
      { wrapper },
    )

    fireEvent.change(document.querySelector('#news-title')!, { target: { value: 'عنوان خبر آزمایشی کامل' } })
    fireEvent.change(document.querySelector('#news-summary')!, { target: { value: 'خلاصه کامل خبر آزمایشی' } })
    fireEvent.change(document.querySelector('#news-body')!, { target: { value: 'متن کامل خبر برای انتشار' } })
    fireEvent.change(document.querySelector('#news-status')!, { target: { value: 'published' } })

    const checkbox = screen.getByLabelText('ارسال پوش نوتیفیکیشن هنگام انتشار خبر به موبایل و مرورگر')
    fireEvent.click(checkbox)
    fireEvent.change(screen.getByLabelText('گسترهٔ ارسال پوش'), { target: { value: 'urgent' } })

    fireEvent.click(screen.getByRole('button', { name: 'ذخیره خبر' }))
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        '/admin/news',
        expect.objectContaining({
          status: 'published',
          sendPush: true,
          pushScope: 'urgent',
        }),
      ),
    )
  })
})

void usePushOverview
void usePushEvents
void useSendPushBroadcast
void useCreateNews
void useUpdateNews
void createNews

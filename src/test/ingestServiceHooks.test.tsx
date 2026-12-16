import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// سرویس و hookهای صف بازبینی خبر خودکار و کلید ابزارها: نشانی‌ها و بدنهٔ
// درخواست درست ساخته شوند و بعد از هر تغییر، دادهٔ پنل تازه شود.

const api = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  del: vi.fn(),
}))

vi.mock('@/services/apiClient', () => ({
  ApiError: class extends Error {},
  apiClient: { get: api.get, post: api.post, patch: api.patch, delete: api.del },
}))

import * as service from '@/services/adminService'
import { useApproveNews, useRejectNews } from '@/hooks/useAdminNews'
import { useCreateIngestClient, useIngestClients, useUpdateIngestClient } from '@/hooks/useIngestClients'

let queryClient: QueryClient

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

beforeEach(() => {
  vi.clearAllMocks()
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  api.get.mockResolvedValue({ items: [] })
  api.post.mockResolvedValue({ id: '1' })
  api.patch.mockResolvedValue({ id: '1' })
})

describe('سرویس خبر خودکار و کلید ابزار', () => {
  it('نشانی و بدنهٔ درست می‌فرستد', async () => {
    await service.approveNews('n/1')
    expect(api.post).toHaveBeenCalledWith('/admin/news/n%2F1/approve')
    await service.rejectNews('7', 'تکراری')
    expect(api.post).toHaveBeenCalledWith('/admin/news/7/reject', { reason: 'تکراری' })
    await service.fetchIngestClients()
    expect(api.get).toHaveBeenCalledWith('/admin/ingest-clients')
    await service.createIngestClient({ name: 'ربات', autoPublish: true })
    expect(api.post).toHaveBeenCalledWith('/admin/ingest-clients', { name: 'ربات', autoPublish: true })
    await service.updateIngestClient('3', { isActive: false })
    expect(api.patch).toHaveBeenCalledWith('/admin/ingest-clients/3', { isActive: false })
  })
})

describe('hookهای صف بازبینی', () => {
  it('تأیید و رد، همهٔ دادهٔ پنل را تازه می‌کنند', async () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const approve = renderHook(() => useApproveNews(), { wrapper })
    await act(() => approve.result.current.mutateAsync('5'))
    expect(api.post).toHaveBeenCalledWith('/admin/news/5/approve')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['admin'] })

    const reject = renderHook(() => useRejectNews(), { wrapper })
    await act(() => reject.result.current.mutateAsync({ id: '6', reason: 'ناقص' }))
    expect(api.post).toHaveBeenCalledWith('/admin/news/6/reject', { reason: 'ناقص' })
  })

  it('کلیدها را می‌خواند، می‌سازد و تغییر می‌دهد', async () => {
    const list = renderHook(() => useIngestClients(), { wrapper })
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true))
    expect(list.result.current.data).toEqual({ items: [] })

    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const create = renderHook(() => useCreateIngestClient(), { wrapper })
    await act(() => create.result.current.mutateAsync({ name: 'ربات', autoPublish: false }))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['admin', 'ingest-clients'] })

    const update = renderHook(() => useUpdateIngestClient(), { wrapper })
    await act(() => update.result.current.mutateAsync({ id: '2', patch: { autoPublish: true } }))
    expect(api.patch).toHaveBeenCalledWith('/admin/ingest-clients/2', { autoPublish: true })
  })
})

import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'

const s = vi.hoisted(() => {
  const names = [
    'fetchAds',
    'createAd',
    'updateAd',
    'deleteAd',
    'restoreAd',
    'uploadAdImage',
    'fetchAdRequests',
    'fetchAdRequestsCursor',
    'approveAdRequest',
    'rejectAdRequest',
    'needsInfoAdRequest',
    'updateAdRequestContent',
    'updateAdRequestMeta',
    'fetchAdRequestAssignees',
    'fetchAdRequestCapacity',
    'assignAdRequestFairly',
    'bulkAdRequests',
    'fetchPlacements',
    'fetchPlacementCapacity',
    'updatePlacement',
    'createCampaignReportLink',
    'fetchExpiringCampaigns',
    'fetchAdRequestConflicts',
    'fetchAdAvailability',
    'fetchPlacementCalendar',
    'searchAdmin',
    'fetchBusinesses',
    'fetchBusinessOptions',
    'createBusiness',
    'updateBusiness',
    'setBusinessPublished',
    'deleteBusiness',
    'uploadBusinessLogo',
    'fetchListings',
    'fetchListingsCursor',
    'approveListing',
    'rejectListing',
    'fetchAdminNews',
    'fetchNewsOptions',
    'createNews',
    'updateNews',
    'deleteNews',
    'fetchAdminJobs',
    'fetchJobOptions',
    'createJob',
    'updateJob',
    'deleteJob',
    'fetchAdminClassifieds',
    'fetchClassifiedOptions',
    'createClassified',
    'updateClassified',
    'deleteClassified',
    'fetchContentReports',
    'resolveContentReport',
    'fetchDashboard',
    'fetchTeam',
    'updateTeamMember',
    'fetchAuditCursor',
    'fetchAdReport',
    'fetchOutbox',
    'retryOutboxNotification',
    'fetchSearchGaps',
    'fetchAdvertisers',
    'createAdvertiser',
    'updateAdvertiser',
    'fetchCampaigns',
    'createCampaign',
    'updateCampaign',
    'duplicateCampaign',
    'extendCampaign',
  ] as const
  const mock: Record<string, ReturnType<typeof vi.fn>> = {}
  for (const name of names) mock[name] = vi.fn()
  return mock
})

vi.mock('@/services/adminService', () => s)

import { useAdminAds, useCreateAd, useDeleteAd, useRestoreAd, useUpdateAd, useUploadAdImage } from '@/hooks/useAdminAds'
import {
  useAdminAdRequests,
  useAdminAdRequestsCursor,
  useAdRequestAssignees,
  useAdRequestCapacity,
  useApproveAdRequest,
  useAssignAdRequestFairly,
  useBulkAdRequests,
  useNeedsInfoAdRequest,
  useRejectAdRequest,
  useUpdateAdRequestContent,
  useUpdateAdRequestMeta,
} from '@/hooks/useAdminAdRequests'
import {
  useAdAvailability,
  useAdRequestConflicts,
  useAdminSearch,
  useCampaignReportLink,
  useExpiringCampaigns,
  usePlacementCalendar,
} from '@/hooks/useAdOps'
import { useAdminBusinesses, useBusinessOptions, useCreateBusiness, useDeleteBusiness, useSetBusinessPublished, useUpdateBusiness, useUploadBusinessLogo } from '@/hooks/useAdminBusinesses'
import { useAdminClassifieds, useClassifiedOptions, useCreateClassified, useDeleteClassified, useUpdateClassified } from '@/hooks/useAdminClassifieds'
import { useAdminJobs, useCreateJob, useDeleteJob, useJobOptions, useUpdateJob } from '@/hooks/useAdminJobs'
import { useAdminListings, useAdminListingsCursor, useApproveListing, useRejectListing } from '@/hooks/useAdminListings'
import { useAdminNews, useCreateNews, useDeleteNews, useNewsOptions, useUpdateNews } from '@/hooks/useAdminNews'
import { useAdReport, useAuditPage, useTeam, useUpdateTeamMember } from '@/hooks/useAdminOps'
import { useAdvertisers, useCreateAdvertiser, useUpdateAdvertiser } from '@/hooks/useAdvertisers'
import { useCampaigns, useCreateCampaign, useDuplicateCampaign, useExtendCampaign, useUpdateCampaign } from '@/hooks/useCampaigns'
import { useContentReports, useResolveContentReport } from '@/hooks/useContentReports'
import { usePlacementCapacity, usePlacements, useUpdatePlacement } from '@/hooks/usePlacements'
import { useOutbox, useRetryOutboxNotification } from '@/hooks/useOutbox'
import { useSearchGaps } from '@/hooks/useSearchGaps'
import { useDashboard } from '@/hooks/useDashboard'

let queryClient: QueryClient
const invalidateSpy = vi.fn()

beforeEach(() => {
  for (const fn of Object.values(s)) fn.mockReset().mockResolvedValue({})
  invalidateSpy.mockReset().mockResolvedValue(undefined)
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.invalidateQueries = invalidateSpy as never
})

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

const filters = { limit: 20 }

describe('query hooks call the service and expose data', () => {
  it('آگهی‌ها', async () => {
    s.fetchAds.mockResolvedValue({ items: [{ id: 'a' }], total: 1 })
    const { result } = renderHook(() => useAdminAds(filters), { wrapper })
    await waitFor(() => expect(result.current.data).toEqual({ items: [{ id: 'a' }], total: 1 }))
    expect(s.fetchAds).toHaveBeenCalledWith(filters)
  })

  it('درخواست‌های تبلیغات و cursor', async () => {
    s.fetchAdRequests.mockResolvedValue({ items: [] })
    s.fetchAdRequestsCursor.mockResolvedValue({ items: [], nextCursor: null })
    const offset = renderHook(() => useAdminAdRequests({ status: 'pending' }), { wrapper })
    await waitFor(() => expect(offset.result.current.isSuccess).toBe(true))
    expect(s.fetchAdRequests).toHaveBeenCalledWith({ status: 'pending' })

    const cursor = renderHook(() => useAdminAdRequestsCursor({ cursor: 'c' }), { wrapper })
    await waitFor(() => expect(cursor.result.current.isSuccess).toBe(true))
    expect(s.fetchAdRequestsCursor).toHaveBeenCalledWith({ cursor: 'c' })
  })

  it('ظرفیت جایگاه‌های درخواست تبلیغات', async () => {
    s.fetchAdRequestCapacity.mockResolvedValue({ placements: [] })
    const { result } = renderHook(() => useAdRequestCapacity(), { wrapper })
    await waitFor(() => expect(result.current.data).toEqual({ placements: [] }))
    expect(s.fetchAdRequestCapacity).toHaveBeenCalledTimes(1)
  })

  it('واگذارده‌شدگان', async () => {
    s.fetchAdRequestAssignees.mockResolvedValue({ capacity: 5, items: [] })
    const { result } = renderHook(() => useAdRequestAssignees(), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(s.fetchAdRequestAssignees).toHaveBeenCalled()
  })

  it('کسب‌وکارها و گزینه‌ها', async () => {
    s.fetchBusinesses.mockResolvedValue({ items: [] })
    s.fetchBusinessOptions.mockResolvedValue({ categories: [], cities: [] })
    const list = renderHook(() => useAdminBusinesses({}), { wrapper })
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true))
    const options = renderHook(() => useBusinessOptions(), { wrapper })
    await waitFor(() => expect(options.result.current.isSuccess).toBe(true))
    expect(s.fetchBusinesses).toHaveBeenCalledWith({})
    expect(s.fetchBusinessOptions).toHaveBeenCalled()
  })

  it('آگهی‌های کاری و متفرقه و گزینه‌ها', async () => {
    s.fetchAdminJobs.mockResolvedValue({ items: [] })
    s.fetchJobOptions.mockResolvedValue({ categories: [], cities: [] })
    s.fetchAdminClassifieds.mockResolvedValue({ items: [] })
    s.fetchClassifiedOptions.mockResolvedValue({ categories: [], cities: [] })
    const jobs = renderHook(() => useAdminJobs({}), { wrapper })
    await waitFor(() => expect(jobs.result.current.isSuccess).toBe(true))
    const jobOptions = renderHook(() => useJobOptions(), { wrapper })
    await waitFor(() => expect(jobOptions.result.current.isSuccess).toBe(true))
    const classifieds = renderHook(() => useAdminClassifieds({}), { wrapper })
    await waitFor(() => expect(classifieds.result.current.isSuccess).toBe(true))
    const classifiedOptions = renderHook(() => useClassifiedOptions(), { wrapper })
    await waitFor(() => expect(classifiedOptions.result.current.isSuccess).toBe(true))
  })

  it('اخبار و گزینه‌ها', async () => {
    s.fetchAdminNews.mockResolvedValue({ items: [] })
    s.fetchNewsOptions.mockResolvedValue({ categories: [], sources: [] })
    const news = renderHook(() => useAdminNews({ status: 'draft' }), { wrapper })
    await waitFor(() => expect(news.result.current.isSuccess).toBe(true))
    const options = renderHook(() => useNewsOptions(), { wrapper })
    await waitFor(() => expect(options.result.current.isSuccess).toBe(true))
    expect(s.fetchAdminNews).toHaveBeenCalledWith({ status: 'draft' })
  })

  it('صف آگهی‌های کاربر (offset و cursor)', async () => {
    s.fetchListings.mockResolvedValue({ items: [] })
    s.fetchListingsCursor.mockResolvedValue({ items: [] })
    const list = renderHook(() => useAdminListings({ kind: 'job' }), { wrapper })
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true))
    const cursor = renderHook(() => useAdminListingsCursor({ status: 'pending_review' }), { wrapper })
    await waitFor(() => expect(cursor.result.current.isSuccess).toBe(true))
    expect(s.fetchListings).toHaveBeenCalledWith({ kind: 'job' })
    expect(s.fetchListingsCursor).toHaveBeenCalledWith({ status: 'pending_review' })
  })

  it('گزارش تخلف', async () => {
    s.fetchContentReports.mockResolvedValue({ items: [] })
    const { result } = renderHook(() => useContentReports({ status: 'open' }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(s.fetchContentReports).toHaveBeenCalledWith({ status: 'open' })
  })

  it('جایگاه‌ها و ظرفیت', async () => {
    s.fetchPlacements.mockResolvedValue([{ code: 'news-top' }])
    s.fetchPlacementCapacity.mockResolvedValue({ placements: [] })
    const list = renderHook(() => usePlacements(), { wrapper })
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true))
    const capacity = renderHook(() => usePlacementCapacity({ from: 'a' }), { wrapper })
    await waitFor(() => expect(capacity.result.current.isSuccess).toBe(true))
    expect(s.fetchPlacementCapacity).toHaveBeenCalledWith({ from: 'a' })
  })

  it('تقویم جایگاه، کمپین‌های رو به پایان', async () => {
    s.fetchPlacementCalendar.mockResolvedValue({ placements: [] })
    s.fetchExpiringCampaigns.mockResolvedValue({ days: 7, items: [] })
    const calendar = renderHook(() => usePlacementCalendar({ from: 'a' }), { wrapper })
    await waitFor(() => expect(calendar.result.current.isSuccess).toBe(true))
    const expiring = renderHook(() => useExpiringCampaigns(3), { wrapper })
    await waitFor(() => expect(expiring.result.current.isSuccess).toBe(true))
    expect(s.fetchExpiringCampaigns).toHaveBeenCalledWith(3)
  })

  it('ظرفیت آگهی فقط با کمپین فعال می‌شود', async () => {
    s.fetchAdAvailability.mockResolvedValue({ placements: [] })
    const none = renderHook(() => useAdAvailability(null), { wrapper })
    expect(none.result.current.fetchStatus).toBe('idle')
    expect(s.fetchAdAvailability).not.toHaveBeenCalled()
    const active = renderHook(() => useAdAvailability('c1'), { wrapper })
    await waitFor(() => expect(active.result.current.isSuccess).toBe(true))
    expect(s.fetchAdAvailability).toHaveBeenCalledWith('c1')
  })

  it('تعارض درخواست فقط با جایگاه و شناسه فعال می‌شود', async () => {
    s.fetchAdRequestConflicts.mockResolvedValue({ conflicts: [] })
    const base = { id: 'r1', placement: null } as never
    const nullReq = renderHook(() => useAdRequestConflicts(null, { days: 7, startsAt: '' }), { wrapper })
    expect(nullReq.result.current.fetchStatus).toBe('idle')
    const off = renderHook(() => useAdRequestConflicts(base, { days: 7, startsAt: '' }), { wrapper })
    expect(off.result.current.fetchStatus).toBe('idle')
    const on = renderHook(
      () => useAdRequestConflicts({ ...(base as object), placement: 'news-top' } as never, { days: 7, startsAt: 'x' }),
      { wrapper },
    )
    await waitFor(() => expect(on.result.current.isSuccess).toBe(true))
    expect(s.fetchAdRequestConflicts).toHaveBeenCalledWith('r1', { days: 7, startsAt: 'x' })
  })

  it('جست‌وجو زیر دو نویسه اجرا نمی‌شود', async () => {
    s.searchAdmin.mockResolvedValue({ results: [] })
    const short = renderHook(() => useAdminSearch('  a  '), { wrapper })
    expect(short.result.current.fetchStatus).toBe('idle')
    const long = renderHook(() => useAdminSearch(' test '), { wrapper })
    await waitFor(() => expect(long.result.current.isSuccess).toBe(true))
    expect(s.searchAdmin).toHaveBeenCalledWith('test')
  })

  it('داشبورد، تیم، تاریخچه و گزارش', async () => {
    s.fetchDashboard.mockResolvedValue({ counts: {} })
    s.fetchTeam.mockResolvedValue({ items: [] })
    s.fetchAuditCursor.mockResolvedValue({ items: [] })
    s.fetchAdReport.mockResolvedValue({ totals: {} })
    const dashboard = renderHook(() => useDashboard(), { wrapper })
    await waitFor(() => expect(dashboard.result.current.isSuccess).toBe(true))
    const team = renderHook(() => useTeam({ limit: 10 }), { wrapper })
    await waitFor(() => expect(team.result.current.isSuccess).toBe(true))
    const audit = renderHook(() => useAuditPage({ cursor: 'c' }), { wrapper })
    await waitFor(() => expect(audit.result.current.isSuccess).toBe(true))
    const report = renderHook(() => useAdReport({ from: 'a' }), { wrapper })
    await waitFor(() => expect(report.result.current.isSuccess).toBe(true))
    expect(s.fetchTeam).toHaveBeenCalledWith({ limit: 10 })
    expect(s.fetchAuditCursor).toHaveBeenCalledWith({ cursor: 'c' })
    expect(s.fetchAdReport).toHaveBeenCalledWith({ from: 'a' })
  })

  it('آگهی‌دهندگان و کمپین‌ها', async () => {
    s.fetchAdvertisers.mockResolvedValue({ items: [] })
    s.fetchCampaigns.mockResolvedValue({ items: [] })
    const advertisers = renderHook(() => useAdvertisers({ limit: 5 }), { wrapper })
    await waitFor(() => expect(advertisers.result.current.isSuccess).toBe(true))
    const campaigns = renderHook(() => useCampaigns({ status: 'active' }), { wrapper })
    await waitFor(() => expect(campaigns.result.current.isSuccess).toBe(true))
    expect(s.fetchAdvertisers).toHaveBeenCalledWith({ limit: 5 })
    expect(s.fetchCampaigns).toHaveBeenCalledWith({ status: 'active' })
  })

  it('شکاف جست‌وجو', async () => {
    s.fetchSearchGaps.mockResolvedValue({ items: [] })
    const { result } = renderHook(() => useSearchGaps({ days: 7, scope: 'news' }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(s.fetchSearchGaps).toHaveBeenCalledWith({ days: 7, scope: 'news' })
  })

  it('صندوق اعلان و polling فقط با صف غیرخالی', async () => {
    s.fetchOutbox.mockResolvedValue({
      items: [],
      summary: { counts: { queued: 1, sent: 0, skipped: 0, failed: 0 } },
    })
    const { result } = renderHook(() => useOutbox({ status: 'queued' }), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(s.fetchOutbox).toHaveBeenCalledWith({ status: 'queued' })
    const query = queryClient.getQueryCache().getAll()[0]
    const interval = (query.options as { refetchInterval?: unknown }).refetchInterval as (q: never) => number | false
    expect(interval({ state: { data: { summary: { counts: { queued: 2 } } } } } as never)).toBe(15_000)
    expect(interval({ state: { data: { summary: { counts: { queued: 0 } } } } } as never)).toBe(false)
    expect(interval({ state: { data: undefined } } as never)).toBe(false)
  })
})

describe('mutation hooks call services and invalidate', () => {
  const expectInvalidated = async () => {
    await waitFor(() => expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['admin'] }))
  }

  it('آگهی‌ها', async () => {
    const create = renderHook(() => useCreateAd(), { wrapper })
    await act(async () => {
      await create.result.current.mutateAsync({ title: 'a' } as never)
    })
    expect(s.createAd).toHaveBeenCalledWith({ title: 'a' })
    await expectInvalidated()

    const update = renderHook(() => useUpdateAd(), { wrapper })
    await act(async () => {
      await update.result.current.mutateAsync({ id: 'a1', payload: { version: 2 } })
    })
    expect(s.updateAd).toHaveBeenCalledWith('a1', { version: 2 })

    const remove = renderHook(() => useDeleteAd(), { wrapper })
    await act(async () => {
      await remove.result.current.mutateAsync('a1')
    })
    expect(s.deleteAd).toHaveBeenCalledWith('a1')

    const restore = renderHook(() => useRestoreAd(), { wrapper })
    await act(async () => {
      await restore.result.current.mutateAsync('a1')
    })
    expect(s.restoreAd).toHaveBeenCalledWith('a1')

    const upload = renderHook(() => useUploadAdImage(), { wrapper })
    await act(async () => {
      await upload.result.current.mutateAsync(new File(['x'], 'x.png'))
    })
    expect(s.uploadAdImage).toHaveBeenCalled()
  })

  it('درخواست‌های تبلیغات', async () => {
    const approve = renderHook(() => useApproveAdRequest(), { wrapper })
    await act(async () => {
      await approve.result.current.mutateAsync({ id: 'r1', payload: { durationDays: 3 } })
    })
    expect(s.approveAdRequest).toHaveBeenCalledWith('r1', { durationDays: 3 })
    // تأیید آگهی/کمپین/ظرفیت می‌سازد؛ فقط همین کلیدها تازه می‌شوند، نه کل ['admin'].
    for (const queryKey of [
      ['admin', 'ad-requests'],
      ['admin', 'ads'],
      ['admin', 'campaigns'],
      ['admin', 'placements'],
      ['admin', 'stats'],
    ]) {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey })
    }

    invalidateSpy.mockClear()
    const reject = renderHook(() => useRejectAdRequest(), { wrapper })
    await act(async () => {
      await reject.result.current.mutateAsync({ id: 'r1', note: 'n', reason: 'spam' })
    })
    expect(s.rejectAdRequest).toHaveBeenCalledWith('r1', 'n', 'spam')
    // رد فقط صف را عوض می‌کند؛ داشبورد/آگهی‌ها نباید دوباره گرفته شوند.
    expect(invalidateSpy).toHaveBeenCalledTimes(1)
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['admin', 'ad-requests'] })

    const info = renderHook(() => useNeedsInfoAdRequest(), { wrapper })
    await act(async () => {
      await info.result.current.mutateAsync({ id: 'r1', note: 'n' })
    })
    expect(s.needsInfoAdRequest).toHaveBeenCalledWith('r1', 'n')

    const content = renderHook(() => useUpdateAdRequestContent(), { wrapper })
    await act(async () => {
      await content.result.current.mutateAsync({ id: 'r1', payload: { title: 'x' } as never })
    })
    expect(s.updateAdRequestContent).toHaveBeenCalledWith('r1', { title: 'x' })

    const fair = renderHook(() => useAssignAdRequestFairly(), { wrapper })
    await act(async () => {
      await fair.result.current.mutateAsync({ id: 'r1', payload: { version: 1 } })
    })
    expect(s.assignAdRequestFairly).toHaveBeenCalledWith('r1', { version: 1 })

    const meta = renderHook(() => useUpdateAdRequestMeta(), { wrapper })
    await act(async () => {
      await meta.result.current.mutateAsync({
        id: 'r1',
        payload: { assignedTo: null, internalNote: '', version: 1 },
      })
    })
    expect(s.updateAdRequestMeta).toHaveBeenCalledWith('r1', {
      assignedTo: null,
      internalNote: '',
      version: 1,
    })

    const bulk = renderHook(() => useBulkAdRequests(), { wrapper })
    await act(async () => {
      await bulk.result.current.mutateAsync({ ids: ['r1'], action: 'approve' })
    })
    expect(s.bulkAdRequests.mock.calls[0][0]).toEqual({ ids: ['r1'], action: 'approve' })
  })

  it('کسب‌وکارها', async () => {
    const create = renderHook(() => useCreateBusiness(), { wrapper })
    await act(async () => {
      await create.result.current.mutateAsync({ name: 'b' } as never)
    })
    expect(s.createBusiness).toHaveBeenCalledWith({ name: 'b' })
    await expectInvalidated()

    const update = renderHook(() => useUpdateBusiness(), { wrapper })
    await act(async () => {
      await update.result.current.mutateAsync({ id: 'b1', payload: { name: 'x' } })
    })
    expect(s.updateBusiness).toHaveBeenCalledWith('b1', { name: 'x' })

    const publish = renderHook(() => useSetBusinessPublished(), { wrapper })
    await act(async () => {
      await publish.result.current.mutateAsync({ id: 'b1', isPublished: true })
    })
    expect(s.setBusinessPublished).toHaveBeenCalledWith('b1', true)

    const remove = renderHook(() => useDeleteBusiness(), { wrapper })
    await act(async () => {
      await remove.result.current.mutateAsync('b1')
    })
    expect(s.deleteBusiness).toHaveBeenCalledWith('b1')

    const logo = renderHook(() => useUploadBusinessLogo(), { wrapper })
    await act(async () => {
      await logo.result.current.mutateAsync(new File(['x'], 'x.png'))
    })
    expect(s.uploadBusinessLogo).toHaveBeenCalled()
  })

  it('آگهی‌های کاری و متفرقه و اخبار', async () => {
    const createJob = renderHook(() => useCreateJob(), { wrapper })
    await act(async () => {
      await createJob.result.current.mutateAsync({ title: 'j' } as never)
    })
    expect(s.createJob).toHaveBeenCalledWith({ title: 'j' })
    const updateJob = renderHook(() => useUpdateJob(), { wrapper })
    await act(async () => {
      await updateJob.result.current.mutateAsync({ id: 'j1', payload: { title: 'x' } })
    })
    expect(s.updateJob).toHaveBeenCalledWith('j1', { title: 'x' })
    const deleteJob = renderHook(() => useDeleteJob(), { wrapper })
    await act(async () => {
      await deleteJob.result.current.mutateAsync('j1')
    })
    expect(s.deleteJob).toHaveBeenCalledWith('j1')

    const createClassified = renderHook(() => useCreateClassified(), { wrapper })
    await act(async () => {
      await createClassified.result.current.mutateAsync({ title: 'c' } as never)
    })
    expect(s.createClassified).toHaveBeenCalledWith({ title: 'c' })
    const updateClassified = renderHook(() => useUpdateClassified(), { wrapper })
    await act(async () => {
      await updateClassified.result.current.mutateAsync({ id: 'c1', payload: { title: 'x' } })
    })
    expect(s.updateClassified).toHaveBeenCalledWith('c1', { title: 'x' })
    const deleteClassified = renderHook(() => useDeleteClassified(), { wrapper })
    await act(async () => {
      await deleteClassified.result.current.mutateAsync('c1')
    })
    expect(s.deleteClassified).toHaveBeenCalledWith('c1')

    const createNews = renderHook(() => useCreateNews(), { wrapper })
    await act(async () => {
      await createNews.result.current.mutateAsync({ title: 'n' } as never)
    })
    expect(s.createNews).toHaveBeenCalledWith({ title: 'n' })
    const updateNews = renderHook(() => useUpdateNews(), { wrapper })
    await act(async () => {
      await updateNews.result.current.mutateAsync({ id: 'n1', payload: { title: 'x' } })
    })
    expect(s.updateNews).toHaveBeenCalledWith('n1', { title: 'x' })
    const deleteNews = renderHook(() => useDeleteNews(), { wrapper })
    await act(async () => {
      await deleteNews.result.current.mutateAsync('n1')
    })
    expect(s.deleteNews).toHaveBeenCalledWith('n1')
    await expectInvalidated()
  })

  it('صف آگهی‌های کاربر', async () => {
    const approve = renderHook(() => useApproveListing(), { wrapper })
    await act(async () => {
      await approve.result.current.mutateAsync({
        kind: 'job',
        id: 'l1',
        payload: { durationDays: 10 },
      })
    })
    expect(s.approveListing).toHaveBeenCalledWith('job', 'l1', { durationDays: 10 })
    await expectInvalidated()

    const reject = renderHook(() => useRejectListing(), { wrapper })
    await act(async () => {
      await reject.result.current.mutateAsync({ kind: 'classified', id: 'l1', payload: { note: 'n' } })
    })
    expect(s.rejectListing).toHaveBeenCalledWith('classified', 'l1', { note: 'n' })
  })

  it('گزارش تخلف، جایگاه، تیم، آگهی‌دهنده، کمپین', async () => {
    const resolve = renderHook(() => useResolveContentReport(), { wrapper })
    await act(async () => {
      await resolve.result.current.mutateAsync({ id: 'r1', payload: { action: 'dismiss' } })
    })
    expect(s.resolveContentReport).toHaveBeenCalledWith('r1', { action: 'dismiss' })

    const placement = renderHook(() => useUpdatePlacement(), { wrapper })
    await act(async () => {
      await placement.result.current.mutateAsync({ code: 'news-top', patch: { isActive: false } })
    })
    expect(s.updatePlacement).toHaveBeenCalledWith('news-top', { isActive: false })

    const member = renderHook(() => useUpdateTeamMember(), { wrapper })
    await act(async () => {
      await member.result.current.mutateAsync({ id: 't1', payload: { role: 'admin', version: 1 } })
    })
    expect(s.updateTeamMember).toHaveBeenCalledWith('t1', { role: 'admin', version: 1 })

    const advertiser = renderHook(() => useCreateAdvertiser(), { wrapper })
    await act(async () => {
      await advertiser.result.current.mutateAsync({ name: 'a' } as never)
    })
    expect(s.createAdvertiser).toHaveBeenCalledWith({ name: 'a' })
    const updateAdvertiser = renderHook(() => useUpdateAdvertiser(), { wrapper })
    await act(async () => {
      await updateAdvertiser.result.current.mutateAsync({ id: 'a1', payload: { name: 'x' } })
    })
    expect(s.updateAdvertiser).toHaveBeenCalledWith('a1', { name: 'x' })

    const campaign = renderHook(() => useCreateCampaign(), { wrapper })
    await act(async () => {
      await campaign.result.current.mutateAsync({ name: 'c' } as never)
    })
    expect(s.createCampaign).toHaveBeenCalledWith({ name: 'c' })
    const updateCampaign = renderHook(() => useUpdateCampaign(), { wrapper })
    await act(async () => {
      await updateCampaign.result.current.mutateAsync({ id: 'c1', payload: { name: 'x', version: 1 } })
    })
    expect(s.updateCampaign).toHaveBeenCalledWith('c1', { name: 'x', version: 1 })
    const duplicate = renderHook(() => useDuplicateCampaign(), { wrapper })
    await act(async () => {
      await duplicate.result.current.mutateAsync('c1')
    })
    expect(s.duplicateCampaign).toHaveBeenCalledWith('c1')
    const extend = renderHook(() => useExtendCampaign(), { wrapper })
    await act(async () => {
      await extend.result.current.mutateAsync({ id: 'c1', days: 5, version: 1 })
    })
    expect(s.extendCampaign).toHaveBeenCalledWith('c1', 5, 1)

    const link = renderHook(() => useCampaignReportLink(), { wrapper })
    await act(async () => {
      await link.result.current.mutateAsync({ id: 'c1', days: 7 })
    })
    expect(s.createCampaignReportLink).toHaveBeenCalledWith('c1', 7)

    const retry = renderHook(() => useRetryOutboxNotification(), { wrapper })
    await act(async () => {
      await retry.result.current.mutateAsync('o1')
    })
    expect(s.retryOutboxNotification).toHaveBeenCalledWith('o1')
  })
})

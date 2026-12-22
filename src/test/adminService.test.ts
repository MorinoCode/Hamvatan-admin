import { beforeEach, describe, expect, it, vi } from 'vitest'

const { get, post, patch, del } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  del: vi.fn(),
}))

vi.mock('@/services/apiClient', () => {
  class ApiError extends Error {
    status?: number
    code?: string
    fields?: Record<string, string>
    constructor(
      message: string,
      options: { status?: number; code?: string; fields?: Record<string, string> } = {},
    ) {
      super(message)
      this.name = 'ApiError'
      this.status = options.status
      this.code = options.code
      this.fields = options.fields
    }
  }
  return { ApiError, apiClient: { get, post, patch, delete: del } }
})

import * as service from '@/services/adminService'

describe('adminService endpoints', () => {
  beforeEach(() => {
    for (const fn of [get, post, patch, del]) {
      fn.mockReset()
      fn.mockResolvedValue({ ok: true })
    }
  })

  it('آگهی‌ها', async () => {
    await service.fetchAds({ q: 'x', state: 'live' })
    expect(get).toHaveBeenCalledWith('/admin/ads', { params: { q: 'x', state: 'live' } })

    await service.createAd({ title: 't' } as never)
    expect(post).toHaveBeenCalledWith('/admin/ads', { title: 't' })

    await service.updateAd('a/1', { title: 't', version: 2 })
    expect(patch).toHaveBeenCalledWith('/admin/ads/a%2F1', { title: 't', version: 2 })

    await service.deleteAd('a1')
    expect(del).toHaveBeenCalledWith('/admin/ads/a1')

    await service.restoreAd('a1')
    expect(post).toHaveBeenCalledWith('/admin/ads/a1/restore')

    const file = new File(['x'], 'x.png', { type: 'image/png' })
    await service.uploadAdImage(file)
    expect(post).toHaveBeenCalledWith('/admin/ad-images', expect.any(FormData), {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    })
  })

  it('ظرفیت جایگاه‌های درخواست تبلیغات', async () => {
    await service.fetchAdRequestCapacity()
    expect(get).toHaveBeenCalledWith('/admin/ad-requests/capacity')
  })

  it('درخواست‌های تبلیغات', async () => {
    await service.fetchAdRequests({ status: 'pending' })
    expect(get).toHaveBeenCalledWith('/admin/ad-requests', { params: { status: 'pending' } })
    await service.fetchAdRequestsCursor({ status: 'pending' })
    expect(get).toHaveBeenCalledWith('/admin/ad-requests', {
      params: { status: 'pending', mode: 'cursor' },
    })
  })

  it('عملیات درخواست‌ها', async () => {
    await service.approveAdRequest('r1')
    expect(post).toHaveBeenCalledWith('/admin/ad-requests/r1/approve', {})
    await service.approveAdRequest('r1', { durationDays: 3 })
    expect(post).toHaveBeenCalledWith('/admin/ad-requests/r1/approve', { durationDays: 3 })

    await service.rejectAdRequest('r1', null, 'spam')
    expect(post).toHaveBeenCalledWith('/admin/ad-requests/r1/reject', { note: null, reason: 'spam' })

    await service.needsInfoAdRequest('r1', 'note')
    expect(post).toHaveBeenCalledWith('/admin/ad-requests/r1/needs-info', { note: 'note' })

    await service.updateAdRequestContent('r1', { title: 'x' } as never)
    expect(patch).toHaveBeenCalledWith('/admin/ad-requests/r1/content', { title: 'x' })

    await service.updateAdRequestMeta('r1', { assignedTo: null, internalNote: '', version: 1 })
    expect(patch).toHaveBeenCalledWith('/admin/ad-requests/r1/meta', {
      assignedTo: null,
      internalNote: '',
      version: 1,
    })

    await service.fetchAdRequestAssignees()
    expect(get).toHaveBeenCalledWith('/admin/ad-requests/assignees')

    await service.assignAdRequestFairly('r1', { version: 1 })
    expect(post).toHaveBeenCalledWith('/admin/ad-requests/r1/assign-fair', { version: 1 })

    await service.bulkAdRequests({ ids: ['r1'], action: 'approve' })
    expect(post).toHaveBeenCalledWith('/admin/ad-requests/bulk', { ids: ['r1'], action: 'approve' })
  })

  it('جایگاه‌ها و تقویم', async () => {
    await service.fetchPlacements()
    expect(get).toHaveBeenCalledWith('/admin/placements')

    await service.fetchPlacementCapacity()
    expect(get).toHaveBeenCalledWith('/admin/placements/capacity', { params: {} })
    await service.fetchPlacementCapacity({ from: 'a', to: 'b' })
    expect(get).toHaveBeenCalledWith('/admin/placements/capacity', { params: { from: 'a', to: 'b' } })

    await service.updatePlacement('news-top', { isActive: false })
    expect(patch).toHaveBeenCalledWith('/admin/placements/news-top', { isActive: false })

    await service.fetchAdAvailability('c1')
    expect(get).toHaveBeenCalledWith('/admin/ads/availability', { params: { campaignId: 'c1' } })

    await service.fetchPlacementCalendar()
    expect(get).toHaveBeenCalledWith('/admin/placements/calendar', { params: {} })

    await service.fetchExpiringCampaigns()
    expect(get).toHaveBeenCalledWith('/admin/campaigns/expiring', { params: { days: 7 } })
    await service.fetchExpiringCampaigns(3)
    expect(get).toHaveBeenCalledWith('/admin/campaigns/expiring', { params: { days: 3 } })

    await service.createCampaignReportLink('c1')
    expect(post).toHaveBeenCalledWith('/admin/campaigns/c1/report-link', { days: 30 })

    await service.fetchAdRequestConflicts('r1')
    expect(get).toHaveBeenCalledWith('/admin/ad-requests/r1/conflicts', { params: {} })
  })

  it('جست‌وجو و آگهی‌دهندگان', async () => {
    await service.searchAdmin('q')
    expect(get).toHaveBeenCalledWith('/admin/search', { params: { q: 'q' } })

    await service.fetchAdvertisers()
    expect(get).toHaveBeenCalledWith('/admin/advertisers', { params: {} })

    await service.createAdvertiser({ name: 'n' } as never)
    expect(post).toHaveBeenCalledWith('/admin/advertisers', { name: 'n' })

    await service.updateAdvertiser('d1', { name: 'n' })
    expect(patch).toHaveBeenCalledWith('/admin/advertisers/d1', { name: 'n' })
  })

  it('کمپین‌ها', async () => {
    await service.fetchCampaigns()
    expect(get).toHaveBeenCalledWith('/admin/campaigns', { params: {} })

    await service.createCampaign({ name: 'c' } as never)
    expect(post).toHaveBeenCalledWith('/admin/campaigns', { name: 'c' })

    await service.updateCampaign('c1', { name: 'c', version: 2 })
    expect(patch).toHaveBeenCalledWith('/admin/campaigns/c1', { name: 'c', version: 2 })

    await service.duplicateCampaign('c1')
    expect(post).toHaveBeenCalledWith('/admin/campaigns/c1/duplicate', {})
    await service.duplicateCampaign('c1', { name: 'n' })
    expect(post).toHaveBeenCalledWith('/admin/campaigns/c1/duplicate', { name: 'n' })

    await service.extendCampaign('c1', 3, 2)
    expect(post).toHaveBeenCalledWith('/admin/campaigns/c1/extend', { days: 3, version: 2 })
  })

  it('تیم و تاریخچه', async () => {
    await service.fetchTeam()
    expect(get).toHaveBeenCalledWith('/admin/team', { params: {} })
    await service.updateTeamMember('t1', { role: 'admin', version: 1 })
    expect(patch).toHaveBeenCalledWith('/admin/team/t1', { role: 'admin', version: 1 })

    await service.fetchAuditCursor()
    expect(get).toHaveBeenCalledWith('/admin/audit', { params: { mode: 'cursor' } })
    await service.fetchAuditCursor({ entityType: 'ad', cursor: 'c' })
    expect(get).toHaveBeenCalledWith('/admin/audit', {
      params: { entityType: 'ad', cursor: 'c', mode: 'cursor' },
    })
  })

  it('گزارش و صندوق اعلان', async () => {
    await service.fetchAdReport()
    expect(get).toHaveBeenCalledWith('/admin/reports/ads', { params: {} })

    await service.fetchOutbox()
    expect(get).toHaveBeenCalledWith('/admin/notifications', { params: {} })

    await service.retryOutboxNotification('o/1')
    expect(post).toHaveBeenCalledWith('/admin/notifications/o%2F1/retry')

    await service.fetchDashboard()
    expect(get).toHaveBeenCalledWith('/admin/stats')
  })

  it('مسیر CSV و ساخت URL مطلق', () => {
    expect(service.adReportCsvPath()).toBe('/admin/reports/ads/export.csv?')
    expect(service.adReportCsvPath({ from: 'a', to: 'b', campaignId: 'c' })).toBe(
      '/admin/reports/ads/export.csv?from=a&to=b&campaignId=c',
    )
    expect(service.adReportCsvPath({ from: '', campaignId: undefined })).toBe(
      '/admin/reports/ads/export.csv?',
    )
    expect(service.absoluteApiUrl('/x')).toBe('http://localhost:3000/x')
  })

  it('دانلود CSV مسیر موفق و خطای غیر Blob را پوشش می‌دهد', async () => {
    const blob = new Blob(['a'])
    get.mockResolvedValueOnce(blob)
    await expect(service.downloadAdReportCsv()).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/admin/reports/ads/export.csv?', { responseType: 'blob' })

    const error = Object.assign(new Error('net'), { response: { status: 500, data: 'text' } })
    get.mockRejectedValueOnce(error)
    await expect(service.downloadAdReportCsv()).rejects.toBe(error)
  })

  it('خطای Blob با پیام سرور را به ApiError تبدیل می‌کند', async () => {
    const error = {
      response: {
        status: 403,
        data: new Blob([JSON.stringify({ message: 'نیاز به تأیید', code: 'step_up_required' })]),
      },
    }
    get.mockRejectedValueOnce(error)
    await expect(service.downloadAdReportCsv()).rejects.toMatchObject({
      message: 'نیاز به تأیید',
      status: 403,
      code: 'step_up_required',
    })
  })

  it('خطای Blob بدون پیام، متن پیش‌فرض می‌گیرد', async () => {
    get.mockRejectedValueOnce({ response: { status: 500, data: new Blob(['{}']) } })
    await expect(service.downloadAdReportCsv()).rejects.toMatchObject({
      message: 'دریافت CSV ممکن نشد',
      status: 500,
    })
  })

  it('خطای Blob غیر JSON را دوباره پرتاب می‌کند', async () => {
    const original = { response: { status: 500, data: new Blob(['not json']) } }
    get.mockRejectedValueOnce(original)
    await expect(service.downloadAdReportCsv()).rejects.toBe(original)
  })

  it('کسب‌وکارها', async () => {
    await service.fetchBusinesses()
    expect(get).toHaveBeenCalledWith('/admin/businesses', { params: {} })
    await service.fetchBusinessOptions()
    expect(get).toHaveBeenCalledWith('/admin/business-options')
    await service.createBusiness({ name: 'b' } as never)
    expect(post).toHaveBeenCalledWith('/admin/businesses', { name: 'b' })
    await service.updateBusiness('b/1', { name: 'b' })
    expect(patch).toHaveBeenCalledWith('/admin/businesses/b%2F1', { name: 'b' })
    await service.setBusinessPublished('b1', true)
    expect(patch).toHaveBeenCalledWith('/admin/businesses/b1/publish', { isPublished: true })
    await service.deleteBusiness('b1')
    expect(del).toHaveBeenCalledWith('/admin/businesses/b1')
    await service.uploadBusinessLogo(new File(['x'], 'x.png'))
    expect(post).toHaveBeenCalledWith('/admin/business-images', expect.any(FormData), {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    })
  })

  it('آگهی‌های کاربر', async () => {
    await service.fetchListings()
    expect(get).toHaveBeenCalledWith('/admin/listings', { params: {} })
    await service.fetchListingsCursor({ kind: 'job' })
    expect(get).toHaveBeenCalledWith('/admin/listings', {
      params: { kind: 'job', mode: 'cursor' },
    })
    await service.approveListing('job', 'l1')
    expect(post).toHaveBeenCalledWith('/admin/listings/job/l1/approve', {})
    await service.rejectListing('classified', 'l1', { note: 'n' })
    expect(post).toHaveBeenCalledWith('/admin/listings/classified/l1/reject', { note: 'n' })
  })

  it('اخبار', async () => {
    await service.fetchAdminNews()
    expect(get).toHaveBeenCalledWith('/admin/news', { params: {} })
    await service.fetchNewsOptions()
    expect(get).toHaveBeenCalledWith('/admin/news-options')
    await service.uploadNewsImage(new File(['x'], 'x.png'))
    expect(post).toHaveBeenCalledWith('/admin/news-images', expect.any(FormData), {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 30000,
    })
    await service.createNews({ title: 'n' } as never)
    expect(post).toHaveBeenCalledWith('/admin/news', { title: 'n' })
    await service.updateNews('n/1', { title: 'n' })
    expect(patch).toHaveBeenCalledWith('/admin/news/n%2F1', { title: 'n' })
    await service.deleteNews('n1')
    expect(del).toHaveBeenCalledWith('/admin/news/n1')
  })

  it('آگهی‌های کاری و متفرقه', async () => {
    await service.fetchAdminJobs()
    expect(get).toHaveBeenCalledWith('/admin/jobs', { params: {} })
    await service.fetchJobOptions()
    expect(get).toHaveBeenCalledWith('/admin/jobs-options')
    await service.createJob({ title: 'j' } as never)
    expect(post).toHaveBeenCalledWith('/admin/jobs', { title: 'j' })
    await service.updateJob('j1', { title: 'j' })
    expect(patch).toHaveBeenCalledWith('/admin/jobs/j1', { title: 'j' })
    await service.deleteJob('j1')
    expect(del).toHaveBeenCalledWith('/admin/jobs/j1')

    await service.fetchAdminClassifieds()
    expect(get).toHaveBeenCalledWith('/admin/classifieds', { params: {} })
    await service.fetchClassifiedOptions()
    expect(get).toHaveBeenCalledWith('/admin/classifieds-options')
    await service.createClassified({ title: 'c' } as never)
    expect(post).toHaveBeenCalledWith('/admin/classifieds', { title: 'c' })
    await service.updateClassified('c1', { title: 'c' })
    expect(patch).toHaveBeenCalledWith('/admin/classifieds/c1', { title: 'c' })
    await service.deleteClassified('c1')
    expect(del).toHaveBeenCalledWith('/admin/classifieds/c1')
  })

  it('گزارش تخلف و کیفیت جست‌وجو', async () => {
    await service.fetchContentReports()
    expect(get).toHaveBeenCalledWith('/admin/content-reports', { params: {} })
    await service.resolveContentReport('r1', { action: 'dismiss' })
    expect(post).toHaveBeenCalledWith('/admin/content-reports/r1/resolve', { action: 'dismiss' })

    await service.fetchSearchGaps({ days: 7 })
    expect(get).toHaveBeenCalledWith('/admin/search-gaps', {
      params: { days: 7, limit: undefined, scope: undefined },
    })
    await service.fetchSearchGaps({ days: 30, scope: 'news', limit: 5 })
    expect(get).toHaveBeenCalledWith('/admin/search-gaps', {
      params: { days: 30, limit: 5, scope: 'news' },
    })
  })

  it('fieldErrorsFrom خطای فیلد را برمی‌گرداند', () => {
    expect(service.fieldErrorsFrom({ fields: { title: 'لازم است' } })).toEqual({ title: 'لازم است' })
    expect(service.fieldErrorsFrom(new Error('x'))).toEqual({})
    expect(service.fieldErrorsFrom(null)).toEqual({})
  })
})

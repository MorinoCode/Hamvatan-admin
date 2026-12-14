import { beforeEach, describe, expect, it, vi } from 'vitest'

const { post, patch } = vi.hoisted(() => ({ post: vi.fn(), patch: vi.fn() }))

vi.mock('@/services/apiClient', () => {
  class ApiError extends Error {}
  return { ApiError, apiClient: { get: vi.fn(), post, patch, delete: vi.fn() } }
})

import * as service from '@/services/adminService'
import {
  ADVERTISER_FIELD_LABELS,
  AD_FIELD_LABELS,
  BUSINESS_FIELD_LABELS,
  CAMPAIGN_FIELD_LABELS,
  CLASSIFIED_FIELD_LABELS,
  JOB_FIELD_LABELS,
  NEWS_FIELD_LABELS,
} from '@/lib/fieldLabels'
import {
  buildBusinessPayload,
  buildClassifiedPayload,
  buildJobPayload,
  buildNewsPayload,
} from '@/lib/domainPayloads'
import { payloadDomains } from './fixtures/domainPayloads.mjs'
import type { DomainPayloadCase, QueuePayloadCase } from './fixtures/domainPayloads.mjs'

// قرارداد payload و برچسب فیلدها برای هر پنج دامنه.
//
// منبع مشترک: shared/domainPayloads.mjs — همان بدنه‌ای که این تست از سرویس‌ها و
// build*Payload انتظار دارد، در backend/test/domainPayloadContract.test.mjs روی
// سرور اجرا می‌شود. اگر فرمی رشتهٔ خالی به جای null بفرستد یا دامنه‌ای از fixture
// جا بیفتد، این تست می‌شکند.
//
// undefined در بدنهٔ axios به JSON تبدیل نمی‌شود؛ مقایسه هم بعد از همان تبدیل است.
const jsonBody = (value: unknown) => JSON.parse(JSON.stringify(value))

const builders: Record<string, (values: never) => unknown> = {
  buildNewsPayload,
  buildJobPayload,
  buildBusinessPayload,
  buildClassifiedPayload,
}

const panelLabels: Record<string, Record<string, string>> = {
  news: NEWS_FIELD_LABELS,
  jobs: JOB_FIELD_LABELS,
  businesses: BUSINESS_FIELD_LABELS,
  classifieds: CLASSIFIED_FIELD_LABELS,
  ads: AD_FIELD_LABELS,
  campaigns: CAMPAIGN_FIELD_LABELS,
  advertisers: ADVERTISER_FIELD_LABELS,
}

const domainsByKey = Object.fromEntries(payloadDomains.map((domain) => [domain.key, domain]))

describe('قرارداد مشترک دامنه‌ها', () => {
  beforeEach(() => {
    post.mockReset().mockResolvedValue({})
    patch.mockReset().mockResolvedValue({})
  })

  it('هر پنج دامنه در fixture حاضرند و هیچ دامنه‌ای جا نیفتاده است', () => {
    expect(payloadDomains.map((domain) => domain.key).sort()).toEqual(
      ['adRequests', 'businesses', 'classifieds', 'jobs', 'news'].sort(),
    )
    for (const domain of payloadDomains) {
      expect(domain.cases.length, `${domain.key}: موردی ندارد`).toBeGreaterThan(0)
      if (domain.builder) {
        expect(typeof builders[domain.builder], `${domain.key}: سازندهٔ بدنه ثبت نشده`).toBe(
          'function',
        )
        // هر دامنهٔ محتوایی باید هم مسیر ایجاد و هم مسیر ویرایش را پوشش دهد؛
        // وگرنه یک نیمهٔ قرارداد بی‌صدا جا می‌افتد.
        const methods = domain.cases.map((entry) => entry.method)
        expect(methods, `${domain.key}: مسیر ایجاد/ویرایش کامل نیست`).toEqual(
          expect.arrayContaining(['POST', 'PATCH']),
        )
      }
    }
  })

  // ── صف درخواست‌های آگهی: سرویس‌ها ────────────────────────────────────────────
  const queueCases = domainsByKey.adRequests.cases as QueuePayloadCase[]

  for (const entry of queueCases) {
    it(`صف: ${entry.name}`, async () => {
      const id = 'r1'
      const { service: fn, args } = entry.panel

      if (fn === 'rejectAdRequest') {
        const [note, reason] = args as [string | null, string?]
        await service.rejectAdRequest(id, note, reason)
        expect(post).toHaveBeenCalledWith('/admin/ad-requests/r1/reject', jsonBody(entry.body))
      } else if (fn === 'needsInfoAdRequest') {
        await service.needsInfoAdRequest(id, String(args[0]))
        expect(post).toHaveBeenCalledWith('/admin/ad-requests/r1/needs-info', jsonBody(entry.body))
      } else if (fn === 'updateAdRequestContent') {
        await service.updateAdRequestContent(id, entry.body as never)
        expect(patch).toHaveBeenCalledWith('/admin/ad-requests/r1/content', jsonBody(entry.body))
      } else if (fn === 'updateAdRequestMeta') {
        await service.updateAdRequestMeta(id, entry.body as never)
        expect(patch).toHaveBeenCalledWith('/admin/ad-requests/r1/meta', jsonBody(entry.body))
      } else if (fn === 'approveAdRequest') {
        await service.approveAdRequest(id, entry.body as never)
        expect(post).toHaveBeenCalledWith('/admin/ad-requests/r1/approve', jsonBody(entry.body))
      } else {
        throw new Error(`سرویس ناشناخته در fixture: ${fn}`)
      }
    })
  }

  // ── چهار دامنهٔ محتوایی: build*Payload ──────────────────────────────────────
  for (const domain of payloadDomains.filter((item) => item.builder)) {
    const builder = builders[domain.builder as string]
    for (const entry of domain.cases as DomainPayloadCase[]) {
      it(`${domain.label}: ${entry.name}`, () => {
        const built = builder(entry.form as never)
        // مقایسهٔ بدنه، از جمله تفاوت رشتهٔ خالی و null.
        expect(jsonBody(built)).toEqual(jsonBody(entry.body))
      })
    }

    it(`${domain.label}: نگاشت برچسب فیلد با fixture یکی است`, () => {
      expect(panelLabels[domain.key]).toEqual(domain.labels)
      // کلید مشترک (status/version) در همهٔ دامنه‌ها هست، نه کپی جدا.
      expect(panelLabels[domain.key]).toMatchObject({ status: 'وضعیت', version: 'نسخه' })
    })
  }
})

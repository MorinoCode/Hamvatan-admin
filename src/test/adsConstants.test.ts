import { describe, expect, it } from 'vitest'
import {
  AD_PLACEMENT_FORMATS,
  AD_PLACEMENT_PAGES,
  AD_REQUEST_STATUS_LABELS,
  AD_REQUEST_STATUS_OPTIONS,
  AD_REQUEST_STATUS_TONE,
  AD_STATE_LABELS,
  AD_STATE_OPTIONS,
  AD_STATE_TONE,
  AD_TYPE,
  AD_TYPE_LABELS,
  AD_TYPES,
  CAMPAIGN_STATUS_LABELS,
  CAMPAIGN_STATUS_OPTIONS,
  CAMPAIGN_STATUS_TONE,
  groupPlacementsByPage,
  placementAccepts,
  placementFormatsLabel,
  placementPagesLabel,
  sortPlacementsByPage,
} from '@/constants/ads'

describe('constants/ads', () => {
  it('همه قالب‌ها برچسب و فهرست دارند', () => {
    expect(AD_TYPES).toEqual([AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK])
    for (const type of AD_TYPES) expect(AD_TYPE_LABELS[type]).toBeTruthy()
  })

  it('برای هر وضعیت آگهی برچسب، رنگ و گزینه هست', () => {
    const states = Object.keys(AD_STATE_LABELS)
    expect(states).toHaveLength(8)
    expect(AD_STATE_OPTIONS).toHaveLength(states.length)
    for (const state of states) {
      expect(AD_STATE_TONE[state as keyof typeof AD_STATE_TONE]).toBeTruthy()
    }
    expect(new Set(AD_STATE_OPTIONS.map((option) => option.value)).size).toBe(states.length)
  })

  it('وضعیت‌های صف بازبینی کامل‌اند', () => {
    expect(AD_REQUEST_STATUS_OPTIONS.map((option) => option.value)).toEqual([
      'pending',
      'needs_info',
      'approved',
      'rejected',
    ])
    for (const option of AD_REQUEST_STATUS_OPTIONS) {
      expect(option.label).toBe(AD_REQUEST_STATUS_LABELS[option.value])
      expect(AD_REQUEST_STATUS_TONE[option.value]).toBeTruthy()
    }
  })

  it('وضعیت‌های کمپین از روی برچسب‌ها ساخته می‌شوند', () => {
    expect(CAMPAIGN_STATUS_OPTIONS.map((option) => option.value)).toEqual(
      Object.keys(CAMPAIGN_STATUS_LABELS),
    )
    for (const option of CAMPAIGN_STATUS_OPTIONS) {
      expect(option.label).toBe(CAMPAIGN_STATUS_LABELS[option.value])
      expect(CAMPAIGN_STATUS_TONE[option.value]).toBeTruthy()
    }
  })

  it('placementAccepts برای جایگاه ناشناخته محدودیت ندارد', () => {
    expect(placementAccepts('unknown-placement', AD_TYPE.BANNER)).toBeNull()
    expect(placementFormatsLabel('unknown-placement')).toBe('بدون محدودیت قالب')
    expect(placementPagesLabel('unknown-placement')).toBe('نامشخص (جایگاه تازه)')
  })

  it('همه جایگاه‌ها هر سه قالب تبلیغ را می‌پذیرند', () => {
    for (const code of Object.keys(AD_PLACEMENT_FORMATS)) {
      expect(placementAccepts(code, AD_TYPE.BANNER)).toBe(true)
      expect(placementAccepts(code, AD_TYPE.SPONSORED_CARD)).toBe(true)
      expect(placementAccepts(code, AD_TYPE.TEXT_LINK)).toBe(true)
    }
  })

  it('برچسب قالب‌ها و صفحهٔ هر جایگاه شناخته‌شده را می‌دهد', () => {
    expect(placementFormatsLabel('article-bottom')).toBe('بنر تصویری، کارت تبلیغاتی، لینک متنی')
    expect(placementPagesLabel('news-top')).toBe('بالای صفحهٔ اخبار')
  })

  it('جایگاه‌ها را بر اساس صفحه مرتب و دسته‌بندی می‌کند', () => {
    const raw = [
      { code: 'jobs-bottom' },
      { code: 'news-bottom' },
      { code: 'home-hero' },
      { code: 'jobs-top' },
      { code: 'news-top' },
      { code: 'custom-slot' },
    ]
    expect(sortPlacementsByPage(raw).map((item) => item.code)).toEqual([
      'home-hero',
      'news-top',
      'news-bottom',
      'jobs-top',
      'jobs-bottom',
      'custom-slot',
    ])
    const grouped = groupPlacementsByPage(raw)
    expect(grouped.map((g) => ({ label: g.label, codes: g.items.map((i) => i.code) }))).toEqual([
      { label: 'صفحهٔ اصلی', codes: ['home-hero'] },
      { label: 'صفحهٔ اخبار', codes: ['news-top', 'news-bottom'] },
      { label: 'صفحهٔ کاریابی', codes: ['jobs-top', 'jobs-bottom'] },
      { label: 'سایر صفحات', codes: ['custom-slot'] },
    ])
  })

  it('هر جایگاه شناخته‌شده هم فرمت دارد و هم صفحه', () => {
    expect(Object.keys(AD_PLACEMENT_FORMATS).sort()).toEqual(
      Object.keys(AD_PLACEMENT_PAGES).sort(),
    )
  })
})

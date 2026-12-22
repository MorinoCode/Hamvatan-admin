import { describe, expect, it } from 'vitest'
import { visiblePlacementCapacity } from '@/lib/placementCapacity'
import type { AdRequestPlacementCapacity } from '@/types'

const row = (
  code: string,
  overrides: Partial<AdRequestPlacementCapacity> = {},
): AdRequestPlacementCapacity => ({
  code,
  label: code,
  maxItems: 1,
  pending: 0,
  live: 0,
  full: false,
  ...overrides,
})

describe('visiblePlacementCapacity', () => {
  it('جایگاه‌های بی‌کار را حذف می‌کند', () => {
    const result = visiblePlacementCapacity([
      row('empty-slot'),
      row('has-pending', { pending: 2 }),
      row('has-live', { live: 1, full: true }),
    ])
    expect(result.map((item) => item.code)).toEqual(['has-live', 'has-pending'])
  })

  it('پرها را اول و بعد بیشترین ردیف در انتظار را می‌آورد', () => {
    const result = visiblePlacementCapacity([
      row('a-pending-1', { pending: 1 }),
      row('b-full', { live: 1, full: true, pending: 0 }),
      row('c-pending-5', { pending: 5 }),
      row('d-full-pending', { live: 1, full: true, pending: 3 }),
    ])
    expect(result.map((item) => item.code)).toEqual([
      'd-full-pending',
      'b-full',
      'c-pending-5',
      'a-pending-1',
    ])
  })

  it('ورودی را تغییر نمی‌دهد', () => {
    const input = [row('x', { pending: 1 }), row('y', { live: 1, full: true })]
    visiblePlacementCapacity(input)
    expect(input.map((item) => item.code)).toEqual(['x', 'y'])
  })
})

describe('visiblePlacementCapacity tie-breaks', () => {
  it('با full و pending برابر، بر اساس کد مرتب می‌کند', () => {
    const result = visiblePlacementCapacity([
      row('b-slot', { pending: 2 }),
      row('a-slot', { pending: 2 }),
    ])
    expect(result.map((item) => item.code)).toEqual(['a-slot', 'b-slot'])
  })
})

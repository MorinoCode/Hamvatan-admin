import { describe, expect, it } from 'vitest'
import {
  clampPage,
  pageCount,
  popListCursor,
  pushListCursor,
  readListUrlState,
  resetListPaging,
  writeListLimit,
  writeListPage,
} from '@/lib/listUrlState'


describe('pageCount', () => {
  it('کل را بر limit تقسیم و رو به بالا گرد می‌کند', () => {
    expect(pageCount(45, 20)).toBe(3)
  })

  it('برای کل صفر، منفی یا نامحدود حداقل ۱ برمی‌گرداند', () => {
    expect(pageCount(0, 20)).toBe(1)
    expect(pageCount(-5, 20)).toBe(1)
    expect(pageCount(Infinity, 20)).toBe(1)
  })

  it('limit نامعتبر را ۱ فرض می‌کند', () => {
    expect(pageCount(5, 0)).toBe(5)
    expect(pageCount(5, NaN)).toBe(5)
  })
})

describe('clampPage', () => {
  it('صفحهٔ داخل بازه را بدون تغییر نگه می‌دارد', () => {
    expect(clampPage(2, 45, 20)).toBe(2)
  })

  it('صفحهٔ بیش از آخر را به آخرین صفحه و کمتر از ۱ را به ۱ برمی‌گرداند', () => {
    expect(clampPage(99, 45, 20)).toBe(3)
    expect(clampPage(0, 45, 20)).toBe(1)
  })

  it('صفحهٔ غیرعددی را ۱ می‌کند و اعشار را کف می‌گیرد', () => {
    expect(clampPage(NaN, 45, 20)).toBe(1)
    expect(clampPage(2.9, 45, 20)).toBe(2)
  })
})

describe('readListUrlState mode offset', () => {
  it('پیش‌فرض‌ها را برای URL خالی می‌دهد', () => {
    expect(readListUrlState('')).toMatchObject({ page: 1, limit: 20, offset: 0, hasPrevious: false })
  })
})

describe('readListUrlState', () => {
  it('limit مجاز را می‌پذیرد و limit خارج از فهرست را به پیش‌فرض برمی‌گرداند', () => {
    expect(readListUrlState('limit=50').limit).toBe(50)
    expect(readListUrlState('limit=7').limit).toBe(20)
    expect(readListUrlState('limit=50', { sizes: [20] }).limit).toBe(20)
  })

  it('صفحه را از URL می‌خواند و offset را حساب می‌کند', () => {
    expect(readListUrlState('page=3&limit=50')).toMatchObject({ page: 3, offset: 100, hasPrevious: true })
  })

  it('صفحهٔ اعشاری، منفی، خیلی بزرگ و غیرعددی را به ۱ برمی‌گرداند', () => {
    for (const q of ['page=2.5', 'page=-1', 'page=abc', 'page=0', 'page=999999']) {
      expect(readListUrlState(q).page).toBe(1)
    }
  })

  it('prefix را روی کلیدها اعمال می‌کند', () => {
    expect(readListUrlState('aPage=2&aLimit=50&page=9', { prefix: 'a' })).toMatchObject({ page: 2, limit: 50 })
  })

  it('حالت cursor: بدون cursor صفحهٔ ۱ است', () => {
    expect(readListUrlState('', { mode: 'cursor' })).toMatchObject({
      page: 1, cursor: null, trail: [], hasPrevious: false, offset: 0,
    })
  })

  it('حالت cursor: cursor و مسیر صفحه را تعیین می‌کنند و نامعتبرها حذف می‌شوند', () => {
    const state = readListUrlState('cursor=c3&trail=c1~bad!~c2', { mode: 'cursor' })
    expect(state).toMatchObject({ cursor: 'c3', trail: ['c1', 'c2'], page: 4, hasPrevious: true })
    expect(readListUrlState('cursor=bad!', { mode: 'cursor' }).cursor).toBeNull()
    expect(readListUrlState('cursor=c1', { mode: 'cursor' })).toMatchObject({ page: 2, hasPrevious: true })
  })
})

describe('write helpers', () => {
  it('writeListLimit به صفحهٔ اول برمی‌گردد و limit پیش‌فرض را حذف می‌کند', () => {
    const p = writeListLimit('page=3&cursor=a&trail=b&limit=50', 100)
    expect(p.toString()).toBe('limit=100')
    expect(writeListLimit('limit=50', 20).has('limit')).toBe(false)
    expect(writeListLimit('xLimit=50&xPage=2', 20, { prefix: 'x' }).toString()).toBe('')
  })

  it('writeListPage صفحه را می‌نویسد و صفحهٔ ۱ را حذف می‌کند', () => {
    expect(writeListPage('q=a', 3).toString()).toBe('q=a&page=3')
    expect(writeListPage('page=3', 1).has('page')).toBe(false)
    expect(writeListPage('', 2.9).get('page')).toBe('2')
    expect(writeListPage('page=3', NaN).has('page')).toBe(false)
    expect(writeListPage('', 0).has('page')).toBe(false)
  })

  it('pushListCursor cursor فعلی را به trail اضافه و cursor بعدی را می‌گذارد', () => {
    const p = pushListCursor('cursor=c1', 'c2')
    expect(p.get('cursor')).toBe('c2')
    expect(p.get('trail')).toBe('c1')
    expect(pushListCursor('cursor=c2&trail=c1', 'c3').get('trail')).toBe('c1~c2')
  })

  it('pushListCursor از صفحهٔ اول trail نمی‌سازد و cursor تهی/نامعتبر را حذف می‌کند', () => {
    expect(pushListCursor('', 'c1').toString()).toBe('cursor=c1')
    expect(pushListCursor('cursor=c1', null).has('cursor')).toBe(false)
    expect(pushListCursor('', 'bad!').has('cursor')).toBe(false)
  })

  it('popListCursor آخرین عنصر trail را به cursor برمی‌گرداند', () => {
    const p = popListCursor('cursor=c3&trail=c1~c2')
    expect(p.get('cursor')).toBe('c2')
    expect(p.get('trail')).toBe('c1')
  })

  it('popListCursor با trail خالی cursor را حذف می‌کند (صفحهٔ اول)', () => {
    expect(popListCursor('cursor=c1').toString()).toBe('')
    expect(popListCursor('cursor=c2&trail=c1').toString()).toBe('cursor=c1')
  })

  it('resetListPaging فیلترها را نگه می‌دارد و صفحه‌بندی را پاک می‌کند', () => {
    const p = resetListPaging('q=a&limit=50&page=2&cursor=c&trail=t')
    expect(p.toString()).toBe('q=a&limit=50')
    expect(resetListPaging('xPage=2&q=a', { prefix: 'x' }).toString()).toBe('q=a')
  })
})

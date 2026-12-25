import { beforeEach, describe, expect, it, vi } from 'vitest'

const { instance, get, post, patch, del, create, requestUse, responseUse } = vi.hoisted(() => {
  const get = vi.fn()
  const post = vi.fn()
  const patch = vi.fn()
  const del = vi.fn()
  const requestUse = vi.fn()
  const responseUse = vi.fn()
  const instance = {
    get,
    post,
    patch,
    delete: del,
    interceptors: {
      request: { use: requestUse },
      response: { use: responseUse },
    },
  }
  return {
    instance,
    get,
    post,
    patch,
    del,
    create: vi.fn(() => instance),
    requestUse,
    responseUse,
  }
})

vi.mock('axios', () => ({ default: { create } }))

async function load() {
  vi.resetModules()
  return import('@/services/apiClient')
}

describe('apiClient', () => {
  beforeEach(() => {
    for (const fn of [get, post, patch, del, create, requestUse, responseUse]) fn.mockReset()
    create.mockReturnValue(instance)
    get.mockResolvedValue({ data: { ok: true } })
    post.mockResolvedValue({ data: { id: '1' } })
    patch.mockResolvedValue({ data: { id: '2' } })
    del.mockResolvedValue({ data: { ok: true } })
    document.cookie = 'tillsamans_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
  })

  it('کلاینت را با تنظیمات امن پنل می‌سازد', async () => {
    await load()
    expect(create).toHaveBeenCalledWith({
      baseURL: '/api',
      timeout: 15000,
      withCredentials: true,
      headers: { 'Content-Type': 'application/json' },
    })
  })

  it('توکن CSRF را از کوکی می‌خواند و هدر را ست می‌کند', async () => {
    document.cookie = 'tillsamans_csrf=abc%20d'
    const { apiClient } = await load()
    expect(apiClient).toBeDefined()
    const requestHandler = requestUse.mock.calls[0][0] as (config: {
      headers: { set: (key: string, value: string) => void }
    }) => unknown
    const set = vi.fn()
    requestHandler({ headers: { set } })
    expect(set).toHaveBeenCalledWith('X-CSRF-Token', 'abc d')
  })

  it('بدون کوکی هدر CSRF را نمی‌گذارد', async () => {
    await load()
    const requestHandler = requestUse.mock.calls[0][0] as (config: unknown) => unknown
    const config = { headers: { set: vi.fn() } }
    expect(requestHandler(config)).toBe(config)
    expect(config.headers.set).not.toHaveBeenCalled()
  })

  it('خطای شبکه را به ApiError با پیام پیش‌فرض تبدیل می‌کند', async () => {
    const { ApiError } = await load()
    const reject = responseUse.mock.calls[0][1] as (error: unknown) => Promise<never>
    await expect(reject(new Error('net'))).rejects.toMatchObject({
      name: 'ApiError',
      message: 'ارتباط با سرور برقرار نشد',
      status: undefined,
    })
    expect(new ApiError('x')).toBeInstanceOf(Error)
  })

  it('خطای HTTP بدون پیام، پیام وضعیت می‌سازد', async () => {
    await load()
    const reject = responseUse.mock.calls[0][1] as (error: unknown) => Promise<never>
    await expect(reject({ response: { status: 502 } })).rejects.toMatchObject({
      message: 'خطای سرور (502)',
      status: 502,
    })
  })

  it('پیام، کد و خطاهای فیلد سرور را منتقل می‌کند', async () => {
    await load()
    const reject = responseUse.mock.calls[0][1] as (error: unknown) => Promise<never>
    await expect(
      reject({
        response: {
          status: 422,
          data: { message: 'نامعتبر', code: 'invalid', fields: { title: 'لازم است' } },
        },
      }),
    ).rejects.toMatchObject({
      message: 'نامعتبر',
      code: 'invalid',
      fields: { title: 'لازم است' },
    })
  })

  it('ApiError موجود را دوباره بسته‌بندی نمی‌کند', async () => {
    const { ApiError } = await load()
    const reject = responseUse.mock.calls[0][1] as (error: unknown) => Promise<never>
    const original = new ApiError('خودم', { status: 400 })
    await expect(reject(original)).rejects.toBe(original)
  })

  it('پاسخ موفق را بدون تغییر عبور می‌دهد', async () => {
    await load()
    const ok = responseUse.mock.calls[0][0] as (value: unknown) => unknown
    const response = { data: 1 }
    expect(ok(response)).toBe(response)
  })

  it('متدهای GET/POST/PATCH/DELETE داده را باز می‌کنند', async () => {
    const { apiClient } = await load()
    await expect(apiClient.get('/a', { params: { q: 1 } })).resolves.toEqual({ ok: true })
    expect(get).toHaveBeenCalledWith('/a', { params: { q: 1 } })

    await expect(apiClient.post('/b')).resolves.toEqual({ id: '1' })
    expect(post).toHaveBeenCalledWith('/b', {}, undefined)

    await expect(apiClient.post('/b', { x: 1 }, { timeout: 1 })).resolves.toEqual({ id: '1' })
    expect(post).toHaveBeenCalledWith('/b', { x: 1 }, { timeout: 1 })

    await expect(apiClient.patch('/c', { y: 2 })).resolves.toEqual({ id: '2' })
    expect(patch).toHaveBeenCalledWith('/c', { y: 2 }, undefined)

    await expect(apiClient.delete('/d')).resolves.toEqual({ ok: true })
    expect(del).toHaveBeenCalledWith('/d', undefined)
  })

  it('۴۰۱ روی مسیرهای کاری handler خروج اضطراری را صدا می‌زند اما روی /auth/login نه', async () => {
    const { setUnauthorizedHandler } = await load()
    const reject = responseUse.mock.calls[0][1] as (error: unknown) => Promise<never>
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)

    await reject({ response: { status: 401 }, config: { url: '/auth/login' } }).catch(() => null)
    expect(onUnauthorized).not.toHaveBeenCalled()

    await reject({ response: { status: 401 }, config: {} }).catch(() => null)
    expect(onUnauthorized).toHaveBeenCalledTimes(1)

    await reject({ response: { status: 401 }, config: { url: '/admin/news' } }).catch(() => null)
    expect(onUnauthorized).toHaveBeenCalledTimes(2)
    setUnauthorizedHandler(null)
  })
})

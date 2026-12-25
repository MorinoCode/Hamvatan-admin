import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  render: vi.fn(),
  createRoot: vi.fn(),
  setQueryData: vi.fn(),
  removeQueries: vi.fn(),
  setUnauthorizedHandler: vi.fn(),
}))

vi.mock('react-dom/client', () => ({ createRoot: mocks.createRoot }))
vi.mock('@/App', () => ({ default: () => <div>APP</div> }))
vi.mock('@/lib/queryClient', () => ({
  queryClient: { setQueryData: mocks.setQueryData, removeQueries: mocks.removeQueries },
}))
vi.mock('@/services/apiClient', () => ({
  setUnauthorizedHandler: mocks.setUnauthorizedHandler,
}))
vi.mock('@/style.css', () => ({}))

describe('main', () => {
  beforeEach(() => {
    mocks.render.mockReset()
    mocks.createRoot.mockReset().mockReturnValue({ render: mocks.render })
    document.body.innerHTML = '<div id="root"></div>'
    vi.resetModules()
  })

  it('عنوان و ریشه را می‌سازد', async () => {
    await import('@/main')
    expect(document.title).toBe('Hamvatan.se | پنل مدیریت')
    expect(mocks.createRoot).toHaveBeenCalledWith(document.getElementById('root'))
    expect(mocks.render).toHaveBeenCalled()

    const onUnauthorized = mocks.setUnauthorizedHandler.mock.calls[0][0] as () => void
    onUnauthorized()
    expect(mocks.setQueryData).toHaveBeenCalledWith(['auth', 'me'], { user: null })
    const { predicate } = mocks.removeQueries.mock.calls[0][0] as {
      predicate: (q: { queryKey: unknown[] }) => boolean
    }
    expect(predicate({ queryKey: ['auth', 'me'] })).toBe(false)
    expect(predicate({ queryKey: ['admin', 'news'] })).toBe(true)
  })

  it('بدون ریشه خطا می‌دهد', async () => {
    document.body.innerHTML = ''
    await expect(import('@/main')).rejects.toThrow('عنصر #root')
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  render: vi.fn(),
  createRoot: vi.fn(),
}))

vi.mock('react-dom/client', () => ({ createRoot: mocks.createRoot }))
vi.mock('@/App', () => ({ default: () => <div>APP</div> }))
vi.mock('@/lib/queryClient', () => ({ queryClient: {} }))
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
  })

  it('بدون ریشه خطا می‌دهد', async () => {
    document.body.innerHTML = ''
    await expect(import('@/main')).rejects.toThrow('عنصر #root')
  })
})

import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GettingStarted from '@/components/GettingStarted/GettingStarted'

afterEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('GettingStarted', () => {
  it('قدم‌های مجاز را نشان می‌دهد و پنهان/نمایش را در مرورگر نگه می‌دارد', () => {
    const { unmount } = render(
      <MemoryRouter>
        <GettingStarted canOpen={() => true} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'راهنمای شروع' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
    expect(screen.getByRole('link', { name: /تبلیغات/ })).toHaveAttribute('href', '/advertisers')

    fireEvent.click(screen.getByRole('button', { name: 'متوجه شدم، پنهان کن' }))
    expect(screen.queryByRole('heading', { name: 'راهنمای شروع' })).not.toBeInTheDocument()
    expect(window.localStorage.getItem('hamvatan-admin:getting-started-hidden')).toBe('1')
    unmount()

    // بعد از بارگذاری دوباره هم پنهان می‌ماند و با دکمه برمی‌گردد.
    render(
      <MemoryRouter>
        <GettingStarted canOpen={() => true} />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'نمایش راهنمای شروع' }))
    expect(screen.getByRole('heading', { name: 'راهنمای شروع' })).toBeInTheDocument()
    expect(window.localStorage.getItem('hamvatan-admin:getting-started-hidden')).toBeNull()
  })

  it('فقط بخش‌های مجاز نقش را نشان می‌دهد و بدون بخش مجاز چیزی نمی‌سازد', () => {
    const { container, unmount } = render(
      <MemoryRouter>
        <GettingStarted canOpen={() => false} />
      </MemoryRouter>,
    )
    expect(container).toBeEmptyDOMElement()
    unmount()
    render(
      <MemoryRouter>
        <GettingStarted canOpen={(to) => to === '/ad-requests'} />
      </MemoryRouter>,
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
  })

  it('اگر localStorage در دسترس نباشد باز هم کار می‌کند', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    render(
      <MemoryRouter>
        <GettingStarted canOpen={() => true} />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'متوجه شدم، پنهان کن' }))
    expect(screen.getByRole('button', { name: 'نمایش راهنمای شروع' })).toBeInTheDocument()
  })
})

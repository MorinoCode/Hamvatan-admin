import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'

const detailsOf = (container: HTMLElement) => container.querySelector('details') as HTMLDetailsElement

describe('AdvancedSection', () => {
  it('پیش‌فرض بسته است و برچسب پیش‌فرض را نشان می‌دهد', () => {
    const { container } = render(
      <AdvancedSection>
        <input aria-label="فیلد اختیاری" />
      </AdvancedSection>,
    )
    expect(screen.getByText('تنظیمات بیشتر (اختیاری)')).toBeInTheDocument()
    expect(detailsOf(container).open).toBe(false)
    // فیلد داخل بخش بسته هم در DOM هست
    expect(screen.getByLabelText('فیلد اختیاری')).toBeInTheDocument()
  })

  it('برچسب سفارشی و باز بودن اولیه را می‌پذیرد', () => {
    const { container } = render(
      <AdvancedSection summary="ترجمهٔ سوئدی" defaultOpen>
        <span>محتوا</span>
      </AdvancedSection>,
    )
    expect(screen.getByText('ترجمهٔ سوئدی')).toBeInTheDocument()
    expect(detailsOf(container).open).toBe(true)
  })

  it('با رویداد toggle وضعیت باز/بسته را همگام می‌کند', () => {
    const { container } = render(
      <AdvancedSection>
        <span>محتوا</span>
      </AdvancedSection>,
    )
    const details = detailsOf(container)
    details.open = true
    fireEvent(details, new Event('toggle'))
    expect(details.open).toBe(true)
    details.open = false
    fireEvent(details, new Event('toggle'))
    expect(details.open).toBe(false)
  })

  it('با true شدن defaultOpen (مثلاً خطا) باز می‌شود ولی با false شدن بسته نمی‌شود', () => {
    const view = (open: boolean) => (
      <AdvancedSection defaultOpen={open}>
        <span>محتوا</span>
      </AdvancedSection>
    )
    const { container, rerender } = render(view(false))
    expect(detailsOf(container).open).toBe(false)
    rerender(view(true))
    expect(detailsOf(container).open).toBe(true)
    rerender(view(false))
    expect(detailsOf(container).open).toBe(true)
  })
})

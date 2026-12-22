import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Modal from '@/components/Modal/Modal'

describe('Modal keyboard edge cases', () => {
  it('Tab وقتی هیچ کنترل فعالی نیست، فوکوس را روی خود دیالوگ نگه می‌دارد', () => {
    render(<Modal open title="t" onClose={() => {}}><div>x</div></Modal>)
    const dialog = screen.getByRole('dialog')
    screen.getByRole('button', { name: 'بستن' }).setAttribute('disabled', '')

    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    document.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(dialog)
  })

  it('Tab وقتی فوکوس بیرون دیالوگ است، آن را به اولین کنترل برمی‌گرداند', () => {
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    render(<Modal open title="t" onClose={() => {}}><div>x</div></Modal>)
    outside.focus()

    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    document.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'بستن' }))
    outside.remove()
  })

  it('Tab روی وسط کنترل‌ها و کلیدهای دیگر را دست‌نخورده می‌گذارد', () => {
    const onClose = vi.fn()
    render(
      <Modal open title="t" onClose={onClose}>
        <button type="button">الف</button>
        <button type="button">ب</button>
      </Modal>,
    )
    screen.getByRole('button', { name: 'الف' }).focus()

    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    document.dispatchEvent(tab)
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    document.dispatchEvent(enter)

    expect(tab.defaultPrevented).toBe(false)
    expect(enter.defaultPrevented).toBe(false)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('اگر بازکننده از DOM حذف شده باشد، فوکوس به آن برنمی‌گردد', () => {
    const opener = document.createElement('button')
    document.body.appendChild(opener)
    opener.focus()
    const { rerender } = render(<Modal open title="t" onClose={() => {}}><div>x</div></Modal>)
    opener.remove()

    rerender(<Modal open={false} title="t" onClose={() => {}}><div>x</div></Modal>)

    expect(document.activeElement).not.toBe(opener)
  })

  it('اگر پشت صفحه از قبل inert باشد، بعد از بستن همان‌طور می‌ماند', () => {
    const root = document.createElement('div')
    root.id = 'root'
    root.inert = true
    document.body.appendChild(root)
    const { rerender } = render(<Modal open title="t" onClose={() => {}}><div>x</div></Modal>)

    rerender(<Modal open={false} title="t" onClose={() => {}}><div>x</div></Modal>)

    expect(root.inert).toBe(true)
    root.remove()
  })
})

describe('Modal opener tracking', () => {
  it('اگر عنصر فعال HTMLElement نباشد (مثلاً SVG)، بازکننده‌ای ثبت نمی‌شود و خطایی رخ نمی‌دهد', () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('tabindex', '0')
    document.body.appendChild(svg)
    svg.focus()
    expect(document.activeElement).toBe(svg)

    const { rerender } = render(<Modal open title="t" onClose={() => {}}><div>x</div></Modal>)
    rerender(<Modal open={false} title="t" onClose={() => {}}><div>x</div></Modal>)

    expect(document.activeElement).not.toBe(svg)
    svg.remove()
  })
})

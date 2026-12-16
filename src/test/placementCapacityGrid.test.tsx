import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import PlacementCapacityGrid from '@/components/PlacementCapacityGrid/PlacementCapacityGrid'

const free = {
  code: 'free',
  label: 'آزاد',
  maxItems: 1,
  isActive: true,
  peakBooked: 0,
  fullDays: 0,
  days: [{ date: '2026-01-01', booked: 0, full: false }],
}
const busy = {
  code: 'busy',
  label: 'شلوغ',
  maxItems: 2,
  isActive: true,
  peakBooked: 1,
  fullDays: 0,
  days: [
    { date: '2026-01-01', booked: 1, full: false },
    { date: '2026-01-02', booked: 0, full: false },
  ],
}

describe('PlacementCapacityGrid', () => {
  it('راهنمای رنگ دارد و جایگاه‌های آزاد را جمع می‌کند', () => {
    render(<PlacementCapacityGrid placements={[busy, free]} />)
    expect(screen.getByLabelText('راهنمای رنگ‌ها')).toHaveTextContent('پر (تبلیغ تازه نمی‌شود تأیید کرد)')
    expect(screen.getByLabelText('ظرفیت شلوغ')).toBeInTheDocument()
    expect(screen.queryByLabelText('ظرفیت آزاد')).not.toBeInTheDocument()
    expect(screen.getByText(/شلوغ‌ترین روز: ۱ تبلیغ از ۲ جا/)).toBeInTheDocument()
    expect(screen.queryByText(/روز پر/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'نمایش ۱ جایگاه کاملاً آزاد' }))
    expect(screen.getByLabelText('ظرفیت آزاد')).toBeInTheDocument()
    expect(screen.getByText('کاملاً آزاد')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'فقط جایگاه‌های رزروشده را نشان بده' }))
    expect(screen.queryByLabelText('ظرفیت آزاد')).not.toBeInTheDocument()
  })

  it('وقتی هیچ رزروی نیست پیام ساده می‌دهد و بدون جایگاه دکمه ندارد', () => {
    const { unmount } = render(<PlacementCapacityGrid placements={[free]} />)
    expect(screen.getByText(/همهٔ جایگاه‌ها آزادند/)).toBeInTheDocument()
    unmount()
    render(<PlacementCapacityGrid placements={[]} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

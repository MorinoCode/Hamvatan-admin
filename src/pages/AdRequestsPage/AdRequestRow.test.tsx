import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { AdminAdRequest } from '@/types'
import AdRequestRow from './AdRequestRow'

const base = {
  id: 'r1',
  status: 'pending',
  advertiserName: 'برند',
  contactName: 'نام',
  contactEmail: '',
  contactPhone: '',
  placement: 'news-top',
  placementLabel: 'بالا',
  placementLiveAds: 1,
  placementMaxItems: 2,
  type: 'banner',
  title: 'عنوان',
  imageUrl: '',
  createdAt: new Date().toISOString(),
  assignedToName: null,
} as unknown as AdminAdRequest

const renderRow = (patch: Partial<AdminAdRequest>) =>
  render(
    <table>
      <tbody>
        <AdRequestRow
          item={{ ...base, ...patch }}
          selected={false}
          onToggleSelected={vi.fn()}
          onPreview={vi.fn()}
          onApprove={vi.fn()}
          onEdit={vi.fn()}
          onNeedsInfo={vi.fn()}
          onReject={vi.fn()}
          onAssign={vi.fn()}
        />
      </tbody>
    </table>,
  )

describe('AdRequestRow capacity', () => {
  it('shows the full badge and the replacement hint when the placement is at capacity', () => {
    renderRow({ placementLiveAds: 2, placementMaxItems: 2 })
    expect(screen.getByText('ظرفیت پر')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تأیید' })).toHaveAttribute(
      'title',
      expect.stringContaining('ظرفیت این جایگاه پر است'),
    )
  })

  it('shows no badge and no title when the placement has free capacity', () => {
    renderRow({ placementLiveAds: 1, placementMaxItems: 2 })
    expect(screen.queryByText('ظرفیت پر')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تأیید' })).not.toHaveAttribute('title')
  })

  it('shows no full badge when the placement max is zero', () => {
    renderRow({ placementLiveAds: 0, placementMaxItems: 0 })
    expect(screen.queryByText('ظرفیت پر')).not.toBeInTheDocument()
  })

  it('disables approve with the setup hint when placement or type is missing', () => {
    renderRow({ placement: null, type: null })
    const approve = screen.getByRole('button', { name: 'تأیید' })
    expect(approve).toBeDisabled()
    expect(approve).toHaveAttribute('title', expect.stringContaining('ویرایش'))
  })
})

import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdminAdRequest } from '@/types'

const m = vi.hoisted(() => ({ approve: vi.fn(), ads: vi.fn(), conflicts: vi.fn(), placements: vi.fn() }))
vi.mock('@/hooks/useAdminAdRequests', () => ({ useApproveAdRequest: m.approve }))
vi.mock('@/hooks/useAdminAds', () => ({ useAdminAds: m.ads }))
vi.mock('@/hooks/useAdOps', () => ({ useAdRequestConflicts: m.conflicts }))
vi.mock('@/hooks/usePlacements', () => ({ usePlacements: m.placements }))
vi.mock('@/services/adminService', () => ({ fieldErrorsFrom: () => ({}) }))

import ApproveModal from './ApproveModal'

const item = {
  id: 'r1',
  advertiserName: 'برند',
  title: 'عنوان',
  placement: null,
  placementLabel: null,
  type: 'banner',
  imageUrl: '/i.png',
  imageWidth: 10,
  imageHeight: 10,
  agreedAmount: null,
} as unknown as AdminAdRequest

const renderModal = (patch: Partial<AdminAdRequest> = {}) =>
  render(<ApproveModal item={{ ...item, ...patch }} onClose={vi.fn()} onResolved={vi.fn()} />)

describe('ApproveModal', () => {
  beforeEach(() => {
    m.approve.mockReset().mockReturnValue({ mutate: vi.fn(), isPending: false, error: null })
    m.ads.mockReset().mockReturnValue({ data: undefined })
    m.conflicts.mockReset().mockReturnValue({ data: undefined, isPending: false })
    m.placements.mockReset().mockReturnValue({ data: undefined })
  })

  it('queries ads without a placement filter and lists no replacement when the request has no placement', () => {
    renderModal()
    expect(m.ads).toHaveBeenCalledWith({ placement: undefined, limit: 50 })
    expect(screen.queryByLabelText('آگهی جایگزین‌شونده')).not.toBeInTheDocument()
    expect(screen.getByTestId('approve-preflight')).toHaveTextContent('منتشر می‌شود')
    expect(screen.getByLabelText('مبلغ توافق‌شده (کرون)')).toHaveValue(null)
  })

  it('warns that image rules are missing when the placement has no imageRules', () => {
    m.placements.mockReturnValue({ data: [{ code: 'p', liveAds: 0, maxItems: 2, basePrice: 500 }] })
    renderModal({ placement: 'p' as never })
    expect(screen.getByText(/قواعد تصویر این جایگاه بارگذاری نشده/)).toBeInTheDocument()
    expect(screen.getByLabelText('مبلغ توافق‌شده (کرون)')).toHaveValue(500)
  })

  it('treats a type without a rule in the placement as having no rule', () => {
    m.placements.mockReturnValue({ data: [{ code: 'p', liveAds: 0, maxItems: 2, basePrice: null, imageRules: {} }] })
    renderModal({ placement: 'p' as never })
    expect(screen.getByText(/قواعد تصویر این جایگاه بارگذاری نشده/)).toBeInTheDocument()
  })

  it('requires a replacement ad when the server reports the window as full', () => {
    m.conflicts.mockReturnValue({ data: { full: true, basePrice: null, conflicts: [] }, isPending: false })
    renderModal()
    expect(screen.getByRole('button', { name: 'تأیید و انتشار' })).toBeDisabled()
  })
})

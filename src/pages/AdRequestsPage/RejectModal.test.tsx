import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdminAdRequest } from '@/types'

const reject = vi.hoisted(() => vi.fn())
vi.mock('@/hooks/useAdminAdRequests', () => ({ useRejectAdRequest: reject }))
vi.mock('@/services/adminService', () => ({ fieldErrorsFrom: () => ({}) }))

import RejectModal from './RejectModal'
import { REJECTION_NOTE_TEMPLATES } from './adRequestShared'

const item = { id: 'r1', advertiserName: 'برند' } as AdminAdRequest

describe('RejectModal', () => {
  beforeEach(() => reject.mockReset().mockReturnValue({ mutate: vi.fn(), isPending: false, error: null }))

  it('fills the note from the reason template only while the note is empty', () => {
    render(<RejectModal item={item} onClose={vi.fn()} onResolved={vi.fn()} />)
    const note = screen.getByLabelText('توضیح برای آگهی‌دهنده')
    fireEvent.change(screen.getByLabelText('دلیل رد'), { target: { value: 'incomplete' } })
    expect(note).toHaveValue(REJECTION_NOTE_TEMPLATES.incomplete)
    fireEvent.change(screen.getByLabelText('دلیل رد'), { target: { value: 'other' } })
    expect(note).toHaveValue(REJECTION_NOTE_TEMPLATES.incomplete)
  })

  it('leaves the note empty when the placeholder (no template) is selected', () => {
    render(<RejectModal item={item} onClose={vi.fn()} onResolved={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('دلیل رد'), { target: { value: '' } })
    expect(screen.getByLabelText('توضیح برای آگهی‌دهنده')).toHaveValue('')
  })
})

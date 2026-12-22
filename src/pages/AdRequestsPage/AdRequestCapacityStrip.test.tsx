import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const capacity = vi.hoisted(() => vi.fn())
vi.mock('@/hooks/useAdminAdRequests', () => ({ useAdRequestCapacity: capacity }))

import AdRequestCapacityStrip from './AdRequestCapacityStrip'

describe('AdRequestCapacityStrip', () => {
  beforeEach(() => capacity.mockReset())

  it('renders nothing while capacity data has not loaded', () => {
    capacity.mockReturnValue({ data: undefined })
    const { container } = render(<AdRequestCapacityStrip />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing when no placement has pending or live items', () => {
    capacity.mockReturnValue({ data: { items: [{ code: 'a', label: 'A', maxItems: 1, pending: 0, live: 0, full: false }] } })
    const { container } = render(<AdRequestCapacityStrip />)
    expect(container).toBeEmptyDOMElement()
  })

  it('lists full placements first and marks each as full or free', () => {
    capacity.mockReturnValue({
      data: {
        items: [
          { code: 'a', label: 'آزاد', maxItems: 3, pending: 1, live: 1, full: false },
          { code: 'b', label: 'پرشده', maxItems: 1, pending: 0, live: 1, full: true },
        ],
      },
    })
    render(<AdRequestCapacityStrip />)
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('پرشده')
    expect(items[0]).toHaveTextContent('پر')
    expect(items[0]).toHaveClass('is-full')
    expect(items[1]).toHaveTextContent('آزاد')
    expect(items[1]).not.toHaveClass('is-full')
  })
})

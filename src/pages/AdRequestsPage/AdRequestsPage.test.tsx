import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ requests: vi.fn() }))

vi.mock('@/hooks/useAdminAdRequests', () => ({ useAdminAdRequestsCursor: m.requests }))
vi.mock('@/hooks/useListUrlState', () => ({
  PAGE_SIZES: [10, 20, 50],
  useListUrlState: () => ({
    limit: 20, cursor: null, hasPrevious: false,
    setSize: vi.fn(), setNextCursor: vi.fn(), setPreviousCursor: vi.fn(), resetPaging: vi.fn(),
  }),
}))
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: (v: unknown) => v }))
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle: vi.fn() }))
vi.mock('./AdRequestCapacityStrip', () => ({ default: () => null }))
vi.mock('./AdRequestFilters', () => ({ default: () => null }))
vi.mock('./ApproveModal', () => ({
  default: ({ item, onResolved }: { item: { id: string }; onResolved: (id: string, msg: string) => void }) => (
    <button onClick={() => onResolved(item.id, 'done-msg')}>resolve</button>
  ),
}))
import AdRequestsPage from './AdRequestsPage'

const makeItem = (id: string) => ({
  id, status: 'pending', advertiserName: `برند ${id}`, contactName: '', contactEmail: '', contactPhone: '',
  placement: 'p', placementLabel: 'جایگاه', placementLiveAds: 0, placementMaxItems: 5, type: 'banner',
  title: `عنوان ${id}`, imageUrl: '', createdAt: new Date().toISOString(), assignedToName: null,
  duplicateOf: null, overdue: false,
})

const respond = (items: ReturnType<typeof makeItem>[]) =>
  m.requests.mockReturnValue({
    isPending: false, isError: false, isFetching: false,
    data: { items, hasMore: false, nextCursor: null, summary: { pending: items.length } },
  })

const ui = () => <MemoryRouter><AdRequestsPage /></MemoryRouter>

describe('AdRequestsPage', () => {
  beforeEach(() => m.requests.mockReset())

  it('caps manual row selection at 50 rows', () => {
    respond(Array.from({ length: 51 }, (_, i) => makeItem(`r${i}`)))
    render(ui())
    const boxes = screen.getAllByRole('checkbox').slice(1)
    boxes.forEach((box) => fireEvent.click(box))
    expect(boxes.filter((b) => (b as HTMLInputElement).checked)).toHaveLength(50)
    expect((boxes[50] as HTMLInputElement).checked).toBe(false)
  })

  it('announces the result even when the resolved request is no longer in the list', () => {
    respond([makeItem('a')])
    const { rerender } = render(ui())
    fireEvent.click(screen.getByRole('button', { name: 'تأیید' }))
    respond([makeItem('b')])
    rerender(ui())
    act(() => screen.getByText('resolve').click())
    expect(screen.getByRole('status')).toHaveTextContent('done-msg')
  })

  it('skips refocusing when the refreshed list has no rows', () => {
    respond([makeItem('a')])
    const { rerender } = render(ui())
    fireEvent.click(screen.getByRole('button', { name: 'تأیید' }))
    act(() => screen.getByText('resolve').click())
    respond([])
    rerender(ui())
    expect(document.querySelector('.ad-requests-table')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('done-msg')
  })
})

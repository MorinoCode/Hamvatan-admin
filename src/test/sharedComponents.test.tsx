import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import DataTable from '@/components/DataTable/DataTable'
import FilterBar from '@/components/FilterBar/FilterBar'

describe('ConfirmDialog', () => {
  const base = { open: true, title: 'حذف', confirmLabel: 'حذف قطعی', onConfirm: vi.fn(), onClose: vi.fn() }

  it('بسته باشد چیزی نمی‌سازد', () => {
    render(<ConfirmDialog {...base} open={false}>پیام</ConfirmDialog>)
    expect(screen.queryByText('پیام')).not.toBeInTheDocument()
  })

  it('پیام، دکمهٔ danger و رویدادهای تأیید و انصراف', () => {
    const onConfirm = vi.fn()
    const onClose = vi.fn()
    render(<ConfirmDialog {...base} onConfirm={onConfirm} onClose={onClose}>پیام</ConfirmDialog>)
    expect(screen.getByText('پیام')).toBeInTheDocument()
    const confirm = screen.getByRole('button', { name: 'حذف قطعی' })
    expect(confirm).toHaveClass('btn--danger')
    fireEvent.click(confirm)
    expect(onConfirm).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    expect(onClose).toHaveBeenCalled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('در حال انجام: برچسب و غیرفعال شدن و خطا', () => {
    render(
      <ConfirmDialog {...base} tone="primary" isPending pendingLabel="در حال حذف…" error="خطا رخ داد">
        پیام
      </ConfirmDialog>,
    )
    const pending = screen.getByRole('button', { name: 'در حال حذف…' })
    expect(pending).toBeDisabled()
    expect(pending).toHaveClass('btn--primary')
    expect(screen.getByRole('alert')).toHaveTextContent('خطا رخ داد')
  })

  it('بدون pendingLabel همان confirmLabel می‌ماند', () => {
    render(<ConfirmDialog {...base} isPending>پیام</ConfirmDialog>)
    expect(screen.getByRole('button', { name: 'حذف قطعی' })).toBeDisabled()
  })
})

describe('FilterBar', () => {
  it('همان DOM و کلاس‌های toolbar را می‌سازد', () => {
    const { container } = render(
      <FilterBar filters={<div className="f">فیلتر</div>} trailing={<span>۳ نتیجه</span>}>
        <input aria-label="جست‌وجو" />
      </FilterBar>,
    )
    const bar = container.firstElementChild!
    expect(bar).toHaveClass('toolbar')
    expect(bar.children[0]).toHaveClass('toolbar__grow')
    expect(bar.children[0].querySelector('input')).not.toBeNull()
    expect(bar.children[1]).toHaveClass('f')
    expect(bar.children[2]).toHaveTextContent('۳ نتیجه')
  })

  it('بدون filters و trailing فقط ناحیهٔ کشیده دارد', () => {
    const { container } = render(<FilterBar>محتوا</FilterBar>)
    expect(container.firstElementChild!.children).toHaveLength(1)
  })
})

describe('DataTable', () => {
  const columns = [
    { key: 'name', label: 'نام', className: 'col-name' },
    { key: 'actions', label: '' },
  ]

  it('پوستهٔ table-wrap با سرستون و ردیف‌ها', () => {
    const { container } = render(
      <DataTable columns={columns} className="jobs-table">
        <tr>
          <td>علی</td>
          <td />
        </tr>
      </DataTable>,
    )
    expect(container.firstElementChild).toHaveClass('table-wrap')
    const table = container.querySelector('table')!
    expect(table).toHaveClass('table', 'jobs-table')
    const ths = container.querySelectorAll('thead th')
    expect(ths).toHaveLength(2)
    expect(ths[0]).toHaveClass('col-name')
    expect(ths[0]).toHaveTextContent('نام')
    expect(ths[1]).toBeEmptyDOMElement()
    expect(container.querySelector('tbody td')).toHaveTextContent('علی')
  })

  it('بدون className فقط کلاس table دارد', () => {
    const { container } = render(
      <DataTable columns={columns}>
        <tr />
      </DataTable>,
    )
    expect(container.querySelector('table')!.className).toBe('table')
  })
})

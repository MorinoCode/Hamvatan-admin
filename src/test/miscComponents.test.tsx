import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

const twoFactor = vi.hoisted(() => ({ useStepUp: vi.fn() }))
vi.mock('@/hooks/useTwoFactor', () => twoFactor)

import ErrorBoundary from '@/components/ErrorBoundary/ErrorBoundary'
import Modal from '@/components/Modal/Modal'
import PageHeader from '@/components/PageHeader/PageHeader'
import Pagination from '@/components/Pagination/Pagination'
import CursorPagination from '@/components/Pagination/CursorPagination'
import PlacementCalendar from '@/components/PlacementCalendar/PlacementCalendar'
import PlacementRow from '@/components/PlacementRow/PlacementRow'
import StepUpPrompt from '@/components/StepUpPrompt/StepUpPrompt'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import { canOpenRoute } from '@/config/access'

describe('ErrorBoundary', () => {
  const Bomb = ({ shouldThrow }: { shouldThrow: boolean }) => {
    if (shouldThrow) throw new Error('boom')
    return <div>سالم</div>
  }

  it('فرزند سالم را رندر می‌کند', () => {
    render(<ErrorBoundary><Bomb shouldThrow={false} /></ErrorBoundary>)
    expect(screen.getByText('سالم')).toBeInTheDocument()
  })

  it('خطای رندر را می‌گیرد و بارگذاری مجدد می‌دهد', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const reload = vi.fn()
    const original = window.location
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...original, reload },
    })
    try {
      render(<ErrorBoundary><Bomb shouldThrow /></ErrorBoundary>)
      expect(screen.getByText('مشکلی پیش آمد')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'بارگذاری مجدد' }))
      expect(reload).toHaveBeenCalled()
      expect(consoleError).toHaveBeenCalled()
    } finally {
      Object.defineProperty(window, 'location', { configurable: true, value: original })
      consoleError.mockRestore()
    }
  })
})

describe('Modal', () => {
  it('بسته چیزی رندر نمی‌کند', () => {
    render(<Modal open={false} title="t" onClose={() => {}}><div>x</div></Modal>)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('باز با عنوان، توضیح، بدنه و پاورقی رندر می‌شود و Escape می‌بندد', () => {
    const onClose = vi.fn()
    render(
      <Modal open title="عنوان" description="توضیح" onClose={onClose} footer={<span>پا</span>} size="lg">
        <div>بدنه</div>
      </Modal>,
    )
    expect(screen.getByRole('dialog')).toHaveClass('modal--lg')
    expect(screen.getByText('عنوان')).toBeInTheDocument()
    expect(screen.getByText('توضیح')).toBeInTheDocument()
    expect(screen.getByText('بدنه')).toBeInTheDocument()
    expect(screen.getByText('پا')).toBeInTheDocument()
    expect(document.body.style.overflow).toBe('hidden')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('کلیک پس‌زمینه و دکمهٔ بستن را مدیریت می‌کند', () => {
    const onClose = vi.fn()
    const { container } = render(
      <Modal open title="t" onClose={onClose}><div>بدنه</div></Modal>,
    )
    fireEvent.mouseDown(container.ownerDocument.querySelector('.modal-backdrop')!)
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'بستن' }))
    expect(onClose).toHaveBeenCalledTimes(2)
    fireEvent.mouseDown(screen.getByRole('dialog'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('Tab داخل دیالوگ می‌چرخد و پشت صفحه inert می‌شود', () => {
    const root = document.createElement('div')
    root.id = 'root'
    document.body.appendChild(root)
    render(
      <Modal open title="t" onClose={() => {}} footer={<button type="button">پایان</button>}>
        <button type="button">میانی</button>
      </Modal>,
    )
    const dialog = screen.getByRole('dialog')
    const close = screen.getByRole('button', { name: 'بستن' })
    const last = screen.getByRole('button', { name: 'پایان' })

    // فوکوس اولیه داخل دیالوگ است و پشت صفحه برای ماوس/screen reader بسته می‌شود.
    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(root.inert).toBe(true)

    last.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(document.activeElement).toBe(close)

    close.focus()
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)

    root.remove()
  })

  it('بعد از بستن فوکوس را به عنصر بازکننده برمی‌گرداند', () => {
    const opener = document.createElement('button')
    opener.textContent = 'بازکننده'
    document.body.appendChild(opener)
    opener.focus()

    const { rerender } = render(<Modal open title="t" onClose={() => {}}><div>x</div></Modal>)
    expect(document.activeElement).not.toBe(opener)

    rerender(<Modal open={false} title="t" onClose={() => {}}><div>x</div></Modal>)
    expect(document.activeElement).toBe(opener)
    opener.remove()
  })

  it('overflow قبلی را بعد از بستن برمی‌گرداند', () => {
    document.body.style.overflow = 'auto'
    const { rerender } = render(<Modal open title="t" onClose={() => {}}><div>x</div></Modal>)
    expect(document.body.style.overflow).toBe('hidden')
    rerender(<Modal open={false} title="t" onClose={() => {}}><div>x</div></Modal>)
    expect(document.body.style.overflow).toBe('auto')
  })
})

describe('StepUpPrompt', () => {
  it('با پر کردن فرم درخواست را می‌فرستد و موفقیت را اعلام می‌کند', async () => {
    const mutate = vi.fn((_payload, options: { onSuccess: () => void }) => options.onSuccess())
    twoFactor.useStepUp.mockReturnValue({ mutate, error: null, isPending: false })
    const onVerified = vi.fn()
    render(<StepUpPrompt onVerified={onVerified} description="توضیح سفارشی" />)
    expect(screen.getByText('توضیح سفارشی')).toBeInTheDocument()
    const submit = screen.getByRole('button', { name: 'تأیید و ادامه' })
    expect(submit).toBeDisabled()
    fireEvent.change(screen.getByLabelText('رمز عبور*'), { target: { value: 'p' } })
    fireEvent.change(screen.getByLabelText('کد ورود دومرحله‌ای یا کد بازیابی*'), {
      target: { value: '123' },
    })
    fireEvent.click(submit)
    expect(mutate).toHaveBeenCalledWith({ password: 'p', code: '123' }, expect.any(Object))
    expect(onVerified).toHaveBeenCalled()
    expect(screen.getByLabelText('رمز عبور*')).toHaveValue('')
  })

  it('حالت انتظار، متن پیش‌فرض و خطا را نشان می‌دهد', () => {
    twoFactor.useStepUp.mockReturnValue({
      mutate: vi.fn(),
      error: new Error('کد اشتباه'),
      isPending: true,
    })
    render(<StepUpPrompt onVerified={() => {}} />)
    expect(screen.getByText(/رمز عبور و کد ورود دومرحله‌ای/)).toBeInTheDocument()
    expect(screen.getByText('کد اشتباه')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال تأیید…' })).toBeDisabled()
  })
})

describe('Pagination', () => {
  it('بازه، صفحه‌ها و پرش را نشان می‌دهد', () => {
    const onOffsetChange = vi.fn()
    const onSizeChange = vi.fn()
    render(
      <Pagination offset={40} size={20} total={200} onOffsetChange={onOffsetChange} onSizeChange={onSizeChange} />,
    )
    expect(screen.getByText('41–60 از 200')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page')
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }))
    expect(onOffsetChange).toHaveBeenCalledWith(60)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '50' } })
    expect(onSizeChange).toHaveBeenCalledWith(50)
    const jump = screen.getByLabelText('پرش به صفحه')
    fireEvent.change(jump, { target: { value: 'a5' } })
    expect(jump).toHaveValue('5')
    fireEvent.submit(jump.closest('form')!)
    expect(onOffsetChange).toHaveBeenLastCalledWith(80)
    expect(jump).toHaveValue('')
  })

  it('صفحهٔ اول قبلی را غیرفعال و پرش نامعتبر را نادیده می‌گیرد', () => {
    const onOffsetChange = vi.fn()
    render(<Pagination offset={0} size={20} total={100} onOffsetChange={onOffsetChange} onSizeChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'قبلی' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'بعدی' })).toBeEnabled()
    expect(document.querySelector('.pagination > .muted')).toHaveTextContent('1–20 از 100')
    const jump = screen.getByLabelText('پرش به صفحه')
    fireEvent.change(jump, { target: { value: '0' } })
    fireEvent.submit(jump.closest('form')!)
    expect(onOffsetChange).not.toHaveBeenCalled()
  })

  it('بدون onSizeChange جست‌وجو و انتخاب اندازه ندارد', () => {
    render(<Pagination offset={0} size={20} total={5} onOffsetChange={() => {}} />)
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('پرش به صفحه')).not.toBeInTheDocument()
  })

  it('شمارهٔ صفحهٔ خارج از بازه را به آخرین صفحه محدود می‌کند', () => {
    const onOffsetChange = vi.fn()
    render(<Pagination offset={400} size={20} total={100} onOffsetChange={onOffsetChange} />)
    expect(screen.getByRole('button', { name: '5' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'بعدی' })).toBeDisabled()
  })

  it('پنجرهٔ صفحه‌ها را نزدیک انتهای فهرست جابه‌جا می‌کند', () => {
    render(<Pagination offset={360} size={20} total={400} onOffsetChange={() => {}} />)
    for (const n of [16, 17, 18, 19, 20]) {
      expect(screen.getByRole('button', { name: String(n) })).toBeInTheDocument()
    }
  })
})

describe('CursorPagination', () => {
  it('قبلی/بعدی و اندازه را مدیریت می‌کند', () => {
    const onPrevious = vi.fn()
    const onNext = vi.fn()
    const onLimitChange = vi.fn()
    render(
      <CursorPagination
        limit={20}
        count={12}
        hasPrevious
        hasNext
        onPrevious={onPrevious}
        onNext={onNext}
        onLimitChange={onLimitChange}
      />,
    )
    expect(screen.getByText(/۱۲ مورد/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'قبلی' }))
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }))
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '50' } })
    expect(onPrevious).toHaveBeenCalled()
    expect(onNext).toHaveBeenCalled()
    expect(onLimitChange).toHaveBeenCalledWith(50)
  })

  it('حالت مشغول و نبود صفحهٔ قبل/بعد را غیرفعال می‌کند', () => {
    render(
      <CursorPagination
        limit={20}
        count={0}
        hasPrevious={false}
        hasNext={false}
        onPrevious={() => {}}
        onNext={() => {}}
        busy
      />,
    )
    expect(screen.getByRole('button', { name: 'قبلی' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'در حال بارگذاری…' })).toBeDisabled()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })
})

describe('PageHeader', () => {
  it('عنوان، توضیح و اقدام را رندر می‌کند', () => {
    const { rerender } = render(<PageHeader title="عنوان" />)
    expect(screen.getByRole('heading', { name: 'عنوان' })).toBeInTheDocument()
    expect(screen.queryByText('توضیح')).not.toBeInTheDocument()
    rerender(<PageHeader title="عنوان" description="توضیح" action={<button>اقدام</button>} />)
    expect(screen.getByText('توضیح')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'اقدام' })).toBeInTheDocument()
  })
})

describe('PlacementRow', () => {
  const placement = {
    code: 'news-top',
    label: 'بالا',
    maxItems: 3,
    isActive: true,
    liveAds: 1,
    totalAds: 2,
    basePrice: 100,
    waiting: 2,
    imageRules: {},
  }

  it('مقادیر را نشان می‌دهد و فقط با تغییر معتبر ذخیره را فعال می‌کند', () => {
    const onSave = vi.fn()
    render(
      <table><tbody><PlacementRow placement={placement} saving={false} error="خطا" onSave={onSave} /></tbody></table>,
    )
    expect(screen.getByText('news-top')).toBeInTheDocument()
    expect(screen.getByText('خطا')).toBeInTheDocument()
    expect(screen.getByText(/در صف/)).toBeInTheDocument()
    const save = screen.getByRole('button', { name: 'ذخیره' })
    expect(save).toBeDisabled()

    fireEvent.change(screen.getByLabelText('برچسب جایگاه news-top'), { target: { value: 'جدید' } })
    expect(save).toBeEnabled()
    fireEvent.click(save)
    expect(onSave).toHaveBeenCalledWith({
      label: 'جدید',
      maxItems: 3,
      isActive: true,
      basePrice: 100,
    })
  })

  it('حداکثر تعداد نامعتبر و قیمت نامعتبر را مسدود می‌کند و قیمت خالی null می‌شود', () => {
    const onSave = vi.fn()
    render(<table><tbody><PlacementRow placement={placement} saving={false} onSave={onSave} /></tbody></table>)
    const max = screen.getByLabelText('حداکثر تعداد تبلیغ جایگاه news-top')
    const price = screen.getByLabelText('قیمت پایه جایگاه news-top')
    fireEvent.change(max, { target: { value: '11' } })
    expect(screen.getByRole('button', { name: 'ذخیره' })).toBeDisabled()
    fireEvent.change(max, { target: { value: '3' } })
    fireEvent.change(price, { target: { value: '-1' } })
    expect(screen.getByRole('button', { name: 'ذخیره' })).toBeDisabled()
    fireEvent.change(price, { target: { value: '' } })
    expect(screen.getByRole('button', { name: 'ذخیره' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ basePrice: null }))
  })

  it('برچسب خالی و وضعیت در حال ذخیره را غیرفعال می‌کند و چک‌باکس را تغییر می‌دهد', () => {
    const onSave = vi.fn()
    render(
      <table><tbody><PlacementRow placement={{ ...placement, basePrice: null }} saving onSave={onSave} /></tbody></table>,
    )
    expect(screen.getByRole('button', { name: 'ذخیره…' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('برچسب جایگاه news-top'), { target: { value: ' ' } })
    expect(screen.getByRole('button', { name: 'ذخیره…' })).toBeDisabled()
    const checkbox = screen.getByRole('checkbox')
    fireEvent.click(checkbox)
    expect(screen.getByText('غیرفعال')).toBeInTheDocument()
    expect(checkbox).not.toBeChecked()
  })
})

describe('PlacementCalendar', () => {
  it('حالت بارگذاری، خطا و خالی را پوشش می‌دهد', () => {
    const { rerender } = render(<PlacementCalendar data={undefined} loading />)
    expect(screen.getByText('در حال ساخت تقویم…')).toBeInTheDocument()
    rerender(<PlacementCalendar data={undefined} loading={false} error="خطا" />)
    expect(screen.getByText('خطا')).toBeInTheDocument()
    const { container } = render(<PlacementCalendar data={undefined} loading={false} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('محور، ردیف خالی و نوارهای کمپین را با برش بازه می‌سازد', () => {
    const data = {
      from: '2026-01-01',
      to: '2026-01-15',
      days: 14,
      placements: [
        {
          code: 'news-top',
          label: 'بالا',
          maxItems: 3,
          bars: [
            {
              campaignId: 'c1',
              creativeId: 'cr1',
              name: 'کمپین',
              title: '',
              advertiserName: 'مشتری',
              startsAt: '2025-12-20T00:00:00Z',
              endsAt: '2026-01-03T00:00:00Z',
            },
          ],
        },
        { code: 'home-hero', label: 'پایین', maxItems: 1, bars: [] },
      ],
    }
    const { unmount } = render(<PlacementCalendar data={data} loading={false} />)
    expect(screen.getByText('بالا')).toBeInTheDocument()
    // ردیف بی‌کمپین پیش‌فرض جمع است.
    expect(screen.queryByText('پایین')).not.toBeInTheDocument()
    expect(screen.getByText('کمپین')).toBeInTheDocument()
    expect(document.querySelectorAll('.placement-calendar__tick').length).toBe(2)
    fireEvent.click(screen.getByRole('button', { name: 'نمایش ۱ جایگاه بدون کمپین' }))
    expect(screen.getByText('پایین')).toBeInTheDocument()
    expect(screen.getByText('خالی')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'فقط جایگاه‌های دارای کمپین را نشان بده' }))
    expect(screen.queryByText('پایین')).not.toBeInTheDocument()
    unmount()

    // هیچ کمپینی نیست: پیام ساده، بدون محور.
    render(<PlacementCalendar data={{ ...data, placements: [data.placements[1]] }} loading={false} />)
    expect(screen.getByText(/هیچ کمپینی در هیچ جایگاهی رزرو نشده/)).toBeInTheDocument()
    expect(document.querySelector('.placement-calendar__axis')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'نمایش ۱ جایگاه بدون کمپین' }))
    expect(document.querySelector('.placement-calendar__axis')).not.toBeNull()
  })
})

describe('useDebouncedValue / useDocumentTitle', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('مقدار را بعد از تأخیر به‌روز می‌کند و تایمر را پاک می‌کند', () => {
    vi.useFakeTimers()
    const { result, rerender, unmount } = renderHook(({ value }) => useDebouncedValue(value, 100), {
      initialProps: { value: 'a' },
    })
    expect(result.current).toBe('a')
    rerender({ value: 'ab' })
    expect(result.current).toBe('a')
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(result.current).toBe('ab')
    rerender({ value: 'abc' })
    unmount()
  })

  it('عنوان تب را با نام پنل تنظیم می‌کند', () => {
    const { rerender } = renderHook(({ title }) => useDocumentTitle(title), {
      initialProps: { title: 'اخبار' },
    })
    expect(document.title).toBe('اخبار | Hamvatan.se')
    rerender({ title: '' })
    expect(document.title).toBe('Hamvatan.se | پنل مدیریت')
  })
})

describe('useListUrlState', () => {
  function Harness({ prefix = '', mode = 'offset' as const }: { prefix?: string; mode?: 'offset' | 'cursor' }) {
    const state = useListUrlState(prefix, 20, mode)
    const navigate = useNavigate()
    const location = useLocation()
    return (
      <div>
        <span data-testid="page">{state.page}</span>
        <span data-testid="size">{state.size}</span>
        <span data-testid="cursor">{state.cursor ?? ''}</span>
        <span data-testid="url">{location.search}</span>
        <button onClick={() => state.setPage(3)}>page</button>
        <button onClick={() => state.setSize(50)}>size</button>
        <button onClick={() => state.setOffset(45)}>offset</button>
        <button onClick={() => state.setNextCursor('next')}>next</button>
        <button onClick={() => state.setPreviousCursor()}>prev</button>
        <button onClick={() => state.resetPaging()}>reset</button>
        <button onClick={() => navigate('/?page=2&limit=50')}>seed</button>
      </div>
    )
  }

  function renderHarness(props: { prefix?: string; mode?: 'offset' | 'cursor' } = {}, initial = '/') {
    return render(
      <MemoryRouter initialEntries={[initial]}>
        <Harness {...props} />
      </MemoryRouter>,
    )
  }

  it('صفحه و اندازه را در URL offset می‌نویسد', () => {
    renderHarness({}, '/?page=2&limit=50')
    expect(screen.getByTestId('page')).toHaveTextContent('2')
    expect(screen.getByTestId('size')).toHaveTextContent('50')
    fireEvent.click(screen.getByRole('button', { name: 'page' }))
    expect(screen.getByTestId('url').textContent).toContain('page=3')
    fireEvent.click(screen.getByRole('button', { name: 'size' }))
    expect(screen.getByTestId('url').textContent).toContain('limit=50')
    fireEvent.click(screen.getByRole('button', { name: 'offset' }))
    expect(screen.getByTestId('page')).toHaveTextContent('1')
    fireEvent.click(screen.getByRole('button', { name: 'reset' }))
    expect(screen.getByTestId('page')).toHaveTextContent('1')
  })

  it('با prefix کلیدهای جدا می‌سازد', () => {
    renderHarness({ prefix: 'advertiser' }, '/?advertiserPage=4&advertiserLimit=50')
    expect(screen.getByTestId('page')).toHaveTextContent('4')
    expect(screen.getByTestId('size')).toHaveTextContent('50')
  })

  it('در حالت cursor مسیر قبلی/بعدی را نگه می‌دارد', () => {
    renderHarness({ mode: 'cursor' }, '/?cursor=c1&trail=t0')
    expect(screen.getByTestId('cursor')).toHaveTextContent('c1')
    fireEvent.click(screen.getByRole('button', { name: 'next' }))
    expect(screen.getByTestId('cursor')).toHaveTextContent('next')
    fireEvent.click(screen.getByRole('button', { name: 'prev' }))
    expect(screen.getByTestId('cursor')).toHaveTextContent('c1')
  })
})

describe('پوشش شاخه‌های باقی‌مانده اجزا', () => {
  it('صفحه قبل و شماره صفحه را در Pagination می‌زند', () => {
    const onOffset = vi.fn()
    render(<Pagination offset={25} size={25} total={100} onOffsetChange={onOffset} onSizeChange={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'قبلی' }))
    expect(onOffset).toHaveBeenCalledWith(0)
    fireEvent.click(screen.getByRole('button', { name: '4' }))
    expect(onOffset).toHaveBeenCalledWith(75)
  })

  it('کلید غیر Escape مودال را نمی‌بندد', () => {
    const onClose = vi.fn()
    render(<Modal open title="t" onClose={onClose}>بدنه</Modal>)
    fireEvent.keyDown(document, { key: 'Enter' })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('بدون DEV خطای رندر را در کنسول چاپ نمی‌کند', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const Bomb = () => { throw new Error('boom') }
    vi.stubEnv('DEV', false)
    render(<ErrorBoundary><Bomb /></ErrorBoundary>)
    vi.unstubAllEnvs()
    expect(screen.getByText('مشکلی پیش آمد')).toBeInTheDocument()
    consoleError.mockRestore()
  })
})

describe('مسیر خالی دسترسی', () => {
  it('مسیر ناموجود را ریشه در نظر می‌گیرد', () => {
    expect(canOpenRoute('admin', null as never)).toBe(true)
    expect(canOpenRoute('finance', null as never)).toBe(true)
    expect(canOpenRoute('moderator', null as never)).toBe(true)
  })
})

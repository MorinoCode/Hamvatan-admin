import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Badge from '@/components/Badge/Badge'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import PageLoader from '@/components/PageLoader/PageLoader'
import SelectField from '@/components/SelectField/SelectField'
import StatCard from '@/components/StatCard/StatCard'
import TextareaField from '@/components/TextareaField/TextareaField'

describe('Badge', () => {
  it('رنگ پیش‌فرض و رنگ سفارشی را اعمال می‌کند', () => {
    const { rerender } = render(<Badge>تازه</Badge>)
    expect(screen.getByText('تازه')).toHaveClass('badge', 'badge--info')
    rerender(<Badge tone="danger">خطا</Badge>)
    expect(screen.getByText('خطا')).toHaveClass('badge--danger')
  })
})

describe('EmptyState', () => {
  it('عنوان پیش‌فرض را نشان می‌دهد', () => {
    render(<EmptyState />)
    expect(screen.getByText('فعلاً چیزی اینجا نیست')).toBeInTheDocument()
    expect(screen.queryByRole('paragraph')).not.toBeInTheDocument()
  })

  it('توضیح و دکمهٔ اقدام را رندر می‌کند', () => {
    render(
      <EmptyState title="خالی" description="چیزی پیدا نشد" action={<button>تلاش دوباره</button>} />,
    )
    expect(screen.getByText('خالی')).toBeInTheDocument()
    expect(screen.getByText('چیزی پیدا نشد')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تلاش دوباره' })).toBeInTheDocument()
  })
})

describe('FormAlert', () => {
  it('بدون فرزند چیزی رندر نمی‌کند', () => {
    const { container } = render(<FormAlert />)
    expect(container).toBeEmptyDOMElement()
  })

  it('برای خطا نقش alert و برای موفقیت نقش status دارد', () => {
    const { rerender } = render(<FormAlert>خطا</FormAlert>)
    expect(screen.getByRole('alert')).toHaveTextContent('خطا')
    rerender(<FormAlert tone="success">ذخیره شد</FormAlert>)
    expect(screen.getByRole('status')).toHaveClass('form-alert--success')
    rerender(<FormAlert tone="info">اطلاع</FormAlert>)
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })
})

describe('PageLoader', () => {
  it('برچسب پیش‌فرض و سفارشی را نشان می‌دهد', () => {
    const { rerender } = render(<PageLoader />)
    expect(screen.getByRole('status')).toHaveTextContent('در حال بارگذاری…')
    rerender(<PageLoader label="در حال ذخیره" />)
    expect(screen.getByText('در حال ذخیره')).toBeInTheDocument()
  })
})

describe('StatCard', () => {
  it('برچسب، مقدار و راهنما را با رنگ پیش‌فرض نشان می‌دهد', () => {
    render(<StatCard label="بازدید" value={12} />)
    expect(screen.getByText('بازدید')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(document.querySelector('.stat-card--default')).not.toBeNull()
  })

  it('راهنما و رنگ سفارشی را اعمال می‌کند', () => {
    render(<StatCard label="کلیک" value="۳" hint="دیروز" tone="success" />)
    expect(screen.getByText('دیروز')).toBeInTheDocument()
    expect(document.querySelector('.stat-card--success')).not.toBeNull()
  })
})

describe('SelectField', () => {
  const options = [
    { value: 'a', label: 'الف' },
    { value: 'b', label: 'ب' },
  ]

  it('برچسب، ستارهٔ الزامی و گزینه‌ها را رندر می‌کند', () => {
    render(
      <SelectField
        id="sel"
        label="نوع"
        value="a"
        onChange={() => {}}
        options={options}
        required
        hint="راهنما"
      />,
    )
    expect(screen.getByLabelText('نوع*')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toHaveValue('a')
    expect(screen.getByText('راهنما')).toHaveAttribute('id', 'sel-hint')
  })

  it('برچسب خالی را با aria-label جایگزین می‌کند و placeholder می‌گذارد', () => {
    render(
      <SelectField
        id="sel2"
        label=""
        ariaLabel="وضعیت"
        value=""
        onChange={() => {}}
        options={options}
        placeholder="همه"
        error="انتخاب لازم است"
        disabled
      />,
    )
    const select = screen.getByRole('combobox', { name: 'وضعیت' })
    expect(select).toBeDisabled()
    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAttribute('aria-describedby', 'sel2-error')
    expect(screen.getByRole('option', { name: 'همه' })).toBeInTheDocument()
    expect(screen.getByText('انتخاب لازم است')).toHaveAttribute('id', 'sel2-error')
  })

  it('تغییر مقدار را به onChange می‌دهد', () => {
    const onChange = vi.fn()
    render(<SelectField id="sel3" label="نوع" value="a" onChange={onChange} options={options} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'b' } })
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

describe('TextareaField', () => {
  it('مقدار، جهت و راهنما را رندر می‌کند', () => {
    render(
      <TextareaField
        id="ta"
        label="متن"
        value="سلام"
        onChange={() => {}}
        rows={5}
        dir="rtl"
        maxLength={100}
        hint="حداکثر ۱۰۰"
        required
      />,
    )
    const textarea = screen.getByLabelText('متن*')
    expect(textarea).toHaveValue('سلام')
    expect(textarea).toHaveAttribute('rows', '5')
    expect(textarea).toHaveAttribute('dir', 'rtl')
    expect(textarea).toHaveAttribute('maxlength', '100')
    expect(textarea).toHaveAttribute('aria-describedby', 'ta-hint')
  })

  it('حالت خطا و غیرفعال را اعمال می‌کند', () => {
    render(
      <TextareaField
        id="ta2"
        label="متن"
        value=""
        onChange={() => {}}
        error="الزامی است"
        disabled
      />,
    )
    const textarea = screen.getByLabelText('متن')
    expect(textarea).toBeDisabled()
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('الزامی است')).toHaveAttribute('id', 'ta2-error')
  })
})

describe('FormField', () => {
  it('همهٔ ویژگی‌های ورودی را پاس می‌دهد', () => {
    render(
      <FormField
        id="f"
        label="ایمیل"
        type="email"
        value="a@b.se"
        onChange={() => {}}
        placeholder="you@example.com"
        autoComplete="email"
        dir="ltr"
        min={1}
        max={9}
        maxLength={50}
        hint="راهنما"
      />,
    )
    const input = screen.getByLabelText('ایمیل')
    expect(input).toHaveAttribute('type', 'email')
    expect(input).toHaveAttribute('placeholder', 'you@example.com')
    expect(input).toHaveAttribute('autocomplete', 'email')
    expect(input).toHaveAttribute('dir', 'ltr')
    expect(input).toHaveAttribute('min', '1')
    expect(input).toHaveAttribute('max', '9')
    expect(input).toHaveAttribute('maxlength', '50')
    expect(input).toHaveAttribute('aria-describedby', 'f-hint')
  })

  it('خطا جای راهنما را می‌گیرد و ورودی نامعتبر علامت می‌خورد', () => {
    render(
      <FormField
        id="f2"
        label="نام"
        value=""
        onChange={() => {}}
        error="نام لازم است"
        hint="نام کامل"
        required
      />,
    )
    const input = screen.getByLabelText('نام*')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'f2-error')
    expect(screen.queryByText('نام کامل')).not.toBeInTheDocument()
  })

  it('تغییر مقدار را به onChange می‌دهد', () => {
    const onChange = vi.fn()
    render(<FormField id="f3" label="نام" value="" onChange={onChange} disabled />)
    expect(screen.getByLabelText('نام')).toBeDisabled()
    fireEvent.change(screen.getByLabelText('نام'), { target: { value: 'علی' } })
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})

import type { ReactNode } from 'react'

interface FilterBarProps {
  /** اولین ناحیهٔ کشیده‌شونده (معمولاً جست‌وجو) داخل toolbar__grow */
  children: ReactNode
  /** سایر فیلترها بعد از ناحیهٔ کشیده‌شونده */
  filters?: ReactNode
  /** بخش انتهایی نوار، مثل شمارندهٔ نتایج */
  trailing?: ReactNode
}

/** نوار فیلتر مشترک صفحه‌های فهرست؛ همان DOM و کلاس‌های toolbar را تولید می‌کند. */
export default function FilterBar({ children, filters, trailing }: FilterBarProps) {
  return (
    <div className="toolbar">
      <div className="toolbar__grow">{children}</div>
      {filters}
      {trailing}
    </div>
  )
}

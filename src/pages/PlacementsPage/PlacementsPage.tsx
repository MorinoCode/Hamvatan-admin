import { useMemo, useState } from 'react'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import PlacementCalendar from '@/components/PlacementCalendar/PlacementCalendar'
import PlacementRow from '@/components/PlacementRow/PlacementRow'
import FormAlert from '@/components/FormAlert/FormAlert'
import EmptyState from '@/components/EmptyState/EmptyState'
import { usePlacementCapacity, usePlacements, useUpdatePlacement } from '@/hooks/usePlacements'
import { usePlacementCalendar } from '@/hooks/useAdOps'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { formatNumber } from '@/utils/format'
import './PlacementsPage.css'

export default function PlacementsPage() {
  useDocumentTitle('جایگاه‌های تبلیغ')

  const placements = usePlacements()
  const updatePlacement = useUpdatePlacement()
  // بازه دلخواه ظرفیت؛ خالی یعنی بازه پیش‌فرض بک‌اند (۳۰ روز).
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const capacityParams = useMemo(
    () => (from && to ? { from, to } : {}),
    [from, to],
  )
  const capacity = usePlacementCapacity(capacityParams)
  const calendar = usePlacementCalendar(capacityParams)

  return (
    <div className="stack">
      <PageHeader
        title="جایگاه‌های تبلیغ"
        description="هر جایگاه با یک کد ثابت در کد سایت استفاده می‌شود. برچسب، سقف تعداد و فعال بودن را از اینجا تنظیم کنید؛ خود آگهی‌ها در تب «تبلیغات» مدیریت می‌شوند."
      />

      <FormAlert>{updatePlacement.error?.message}</FormAlert>

      {placements.isPending && <PageLoader label="در حال دریافت جایگاه‌ها…" />}

      {placements.isError && (
        <FormAlert>دریافت جایگاه‌ها ممکن نشد: {(placements.error as Error).message}</FormAlert>
      )}

      {placements.data?.length === 0 && (
        <EmptyState
          title="هنوز جایگاهی ثبت نشده"
          description="جایگاه‌ها داده مرجع‌اند و با اجرای db/seed.sql ساخته می‌شوند."
        />
      )}

      {Boolean(placements.data?.length) && (
        <section className="panel">
          <div className="panel__head">
            <div>
              <h2 className="panel__title">جایگاه‌ها</h2>
              <p className="panel__hint">
                تغییر سقف تعداد، بلافاصله در پاسخ <span className="mono">GET /api/ads</span> اثر می‌گذارد.
              </p>
            </div>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>کد و قالب مجاز</th>
                  <th>صفحهٔ استفاده</th>
                  <th>برچسب نمایشی</th>
                  <th>سقف تعداد</th>
                  <th>قیمت پایه (کرون)</th>
                  <th>زنده / کل آگهی</th>
                  <th>وضعیت</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {placements.data?.map((placement) => (
                  <PlacementRow
                    // بعد از ذخیره، سرور منبع حقیقت است؛ کلید جدید ردیف را با داده تازه می‌سازد.
                    key={`${placement.code}:${placement.label}:${placement.maxItems}:${placement.isActive}`}
                    placement={placement}
                    saving={updatePlacement.isPending && updatePlacement.variables?.code === placement.code}
                    error={
                      updatePlacement.variables?.code === placement.code
                        ? updatePlacement.error?.message
                        : undefined
                    }
                    onSave={(patch) => updatePlacement.mutate({ code: placement.code, patch })}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">ظرفیت جایگاه‌ها</h2>
            <p className="panel__hint">
              هر خانه یک روز است؛ خانه پر یعنی جایگاه آن روز پر است و تأیید جدید ۴۰۹ می‌گیرد.
              {capacity.data ? ` بازه: ${capacity.data.from} تا ${capacity.data.to}.` : ''}
            </p>
          </div>
          <div className="capacity-range">
            <label className="field" htmlFor="capacity-from">
              <span className="field__label">از تاریخ</span>
              <input
                id="capacity-from"
                className="field__control"
                type="date"
                dir="ltr"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </label>
            <label className="field" htmlFor="capacity-to">
              <span className="field__label">تا تاریخ</span>
              <input
                id="capacity-to"
                className="field__control"
                type="date"
                dir="ltr"
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setFrom('')
                setTo('')
              }}
            >
              بازه پیش‌فرض
            </button>
          </div>
        </div>

        {capacity.isPending && <PageLoader label="در حال محاسبه ظرفیت…" />}
        {capacity.isError && (
          <FormAlert>دریافت پیش‌بینی ظرفیت ممکن نشد: {(capacity.error as Error).message}</FormAlert>
        )}

        {capacity.data && (
          <div className="capacity-list">
            {capacity.data.placements.map((item) => (
              <div className="capacity-row" key={item.code}>
                <div className="capacity-row__head">
                  <strong>{item.label}</strong>
                  <span className="muted">
                    اوج {formatNumber(item.peakBooked)} از {formatNumber(item.maxItems)} ·{' '}
                    {formatNumber(item.fullDays)} روز پر
                  </span>
                </div>
                <div className="capacity-days" aria-label={`ظرفیت ${item.label}`}>
                  {item.days.map((day) => (
                    <span
                      key={day.date}
                      className={`capacity-day${day.full ? ' is-full' : day.booked > 0 ? ' is-partial' : ''}`}
                      title={`${day.date} — ${formatNumber(day.booked)} از ${formatNumber(item.maxItems)}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">تقویم جایگاه‌ها</h2>
            <p className="panel__hint">
              هر نوار یک کمپین فعال است؛ اگر ردیفی بیش از ظرفیتش نوار داشته باشد، تأیید جدید رد می‌شود.
              {calendar.data ? ` بازه: ${calendar.data.from} تا ${calendar.data.to}.` : ''}
            </p>
          </div>
        </div>
        <PlacementCalendar
          data={calendar.data}
          loading={calendar.isPending}
          error={calendar.isError ? (calendar.error as Error).message : undefined}
        />
      </section>

      <section className="placements-note">
        <h2>نکته‌ها</h2>
        <ul>
          <li>کد جایگاه قرارداد بین سایت، API و پنل است و قابل تغییر نیست؛ فقط برچسب تغییر می‌کند.</li>
          <li>غیرفعال‌کردن یک جایگاه، درخواست‌های آن جایگاه را ۴۰۴ می‌کند و سایت آن بخش را خالی نشان می‌دهد.</li>
          <li>آگهی با قالبی که جایگاه نمی‌پذیرد، در سایت رندر نمی‌شود؛ در فرم آگهی هشدار داده می‌شود.</li>
        </ul>
      </section>
    </div>
  )
}

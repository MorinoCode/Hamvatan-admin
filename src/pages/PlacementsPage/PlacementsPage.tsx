import { useMemo, useState } from 'react'
import DataTable from '@/components/DataTable/DataTable'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import PlacementCalendar from '@/components/PlacementCalendar/PlacementCalendar'
import PlacementCapacityGrid from '@/components/PlacementCapacityGrid/PlacementCapacityGrid'
import PlacementRow from '@/components/PlacementRow/PlacementRow'
import FormAlert from '@/components/FormAlert/FormAlert'
import EmptyState from '@/components/EmptyState/EmptyState'
import { usePlacementCapacity, usePlacements, useUpdatePlacement } from '@/hooks/usePlacements'
import { usePlacementCalendar } from '@/hooks/useAdOps'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { formatDate } from '@/utils/format'
import './PlacementsPage.css'

// ستون‌های جدول؛ بیرون از کامپوننت تا در هر رندر ساخته نشود.
const TABLE_COLUMNS = [
  { key: 'کد و قالب مجاز', label: 'کد و قالب مجاز' },
  { key: 'صفحهٔ استفاده', label: 'صفحهٔ استفاده' },
  { key: 'برچسب نمایشی', label: 'برچسب نمایشی' },
  { key: 'سقف تعداد', label: 'سقف تعداد' },
  { key: 'قیمت پایه (کرون)', label: 'قیمت پایه (کرون)' },
  { key: 'زنده / کل آگهی', label: 'زنده / کل آگهی' },
  { key: 'وضعیت', label: 'وضعیت' },
  { key: 'actions', label: '' },
]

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
        description="جاهایی از سایت که تبلیغ نشان می‌دهند. این‌جا فقط نام، حداکثر تعداد تبلیغ و روشن یا خاموش بودن هر جایگاه را تنظیم کنید؛ خود تبلیغ‌ها در تب «بنرها» هستند."
      />

      <FormAlert>{updatePlacement.error?.message}</FormAlert>

      {placements.isPending && <PageLoader label="در حال دریافت جایگاه‌ها…" />}

      {placements.isError && (
        <FormAlert>دریافت جایگاه‌ها ممکن نشد: {(placements.error as Error).message}</FormAlert>
      )}

      {placements.data?.length === 0 && (
        <EmptyState
          title="هنوز جایگاهی ثبت نشده"
          description="جایگاه‌ها هنگام راه‌اندازی سایت ساخته می‌شوند. اگر این پیام را می‌بینید، به پشتیبان فنی خبر دهید."
        />
      )}

      {Boolean(placements.data?.length) && (
        <section className="panel">
          <div className="panel__head">
            <div>
              <h2 className="panel__title">جایگاه‌ها</h2>
              <p className="panel__hint">
                بعد از هر تغییر «ذخیره» را بزنید؛ سایت حداکثر حدود یک دقیقه بعد به‌روز می‌شود.
              </p>
            </div>
          </div>

          <DataTable columns={TABLE_COLUMNS}>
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
          </DataTable>
        </section>
      )}

      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">جای خالی جایگاه‌ها در روزهای آینده</h2>
            <p className="panel__hint">
              قبل از تأیید یک درخواست تبلیغ این‌جا ببینید جایگاهِ موردنظر در آن روزها جا دارد یا نه.
              هر مربع یک روز است؛ ماوس را روی مربع ببرید تا تاریخ و تعداد رزرو را ببینید.
              {capacity.data
                ? ` بازهٔ نمایش: ${formatDate(capacity.data.from)} تا ${formatDate(capacity.data.to)}.`
                : ''}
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
                value={from || capacity.data?.from || ''}
                onChange={(event) => {
                  setFrom(event.target.value)
                  // تاریخ دوم هنوز همان پیش‌فرض است؛ ثابتش می‌کنیم تا بازه کامل شود.
                  if (!to && capacity.data) setTo(capacity.data.to)
                }}
              />
            </label>
            <label className="field" htmlFor="capacity-to">
              <span className="field__label">تا تاریخ</span>
              <input
                id="capacity-to"
                className="field__control"
                type="date"
                dir="ltr"
                value={to || capacity.data?.to || ''}
                onChange={(event) => {
                  setTo(event.target.value)
                  if (!from && capacity.data) setFrom(capacity.data.from)
                }}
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
              ۳۰ روز آینده
            </button>
          </div>
        </div>

        {capacity.isPending && <PageLoader label="در حال محاسبه ظرفیت…" />}
        {capacity.isError && (
          <FormAlert>دریافت پیش‌بینی ظرفیت ممکن نشد: {(capacity.error as Error).message}</FormAlert>
        )}

        {capacity.data && <PlacementCapacityGrid placements={capacity.data.placements} />}
      </section>

      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">کدام کمپین کجا و تا کی؟</h2>
            <p className="panel__hint">
              هر نوار رنگی یک کمپین است و طولش نشان می‌دهد تا کی در آن جایگاه دیده می‌شود.
              {calendar.data
                ? ` بازهٔ نمایش: ${formatDate(calendar.data.from)} تا ${formatDate(calendar.data.to)}.`
                : ''}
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
          <li>کد جایگاه (مثل news-top) ثابت است و عوض نمی‌شود؛ فقط نام نمایشی را می‌توانید تغییر دهید.</li>
          <li>اگر جایگاهی را غیرفعال کنید و ذخیره بزنید، آن قسمت کلاً از سایت حذف می‌شود؛ نه تبلیغی نشان داده می‌شود و نه کادر «اینجا جای تبلیغ شماست».</li>
          <li>جایگاه فعالِ بدون تبلیغ، کادر «اینجا جای تبلیغ شماست» را نشان می‌دهد تا مشتری تازه جذب کند.</li>
          <li>هر جایگاه فقط بعضی قالب‌ها (بنر، کارت، لینک) را می‌پذیرد؛ فرم بنر در این مورد هشدار می‌دهد.</li>
        </ul>
      </section>
    </div>
  )
}

import { useMemo, useState } from 'react'
import CursorPagination from '@/components/Pagination/CursorPagination'
import FormAlert from '@/components/FormAlert/FormAlert'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import SelectField from '@/components/SelectField/SelectField'
import { useAuditPage } from '@/hooks/useAdminOps'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import { formatDateTime, formatNumber } from '@/utils/format'
const ENTITY_OPTIONS = [
  { value: 'ad', label: 'آگهی' },
  { value: 'ad_request', label: 'درخواست آگهی' },
  { value: 'campaign', label: 'کمپین' },
  { value: 'user', label: 'کاربر' },
  { value: 'report', label: 'گزارش تخلف' },
  { value: 'news', label: 'خبر' },
  { value: 'listing', label: 'آگهی کاربر' },
  { value: 'job', label: 'آگهی شغلی' },
  { value: 'classified', label: 'آگهی متفرقه' },
  { value: 'notification', label: 'اعلان' },
  { value: 'placement', label: 'جایگاه' },
  { value: 'advertiser', label: 'آگهی‌دهنده' },
  { value: 'business', label: 'کسب‌وکار' },
]

const ACTION_LABELS: Record<string, string> = {
  'ad.create': 'ساخت آگهی',
  'ad.update': 'ویرایش آگهی',
  'ad.archive': 'آرشیو آگهی',
  'ad.restore': 'بازیابی آگهی',
  'ad.replace': 'جایگزینی آگهی',
  'request.approve': 'تأیید درخواست',
  'request.reject': 'رد درخواست',
  'request.needs_info': 'درخواست اطلاعات',
  'request.content_update': 'ویرایش محتوای درخواست',
  'request.meta_update': 'واگذاری درخواست',
  'campaign.create': 'ساخت کمپین',
  'campaign.update': 'ویرایش کمپین',
  'campaign.duplicate': 'کپی کمپین',
  'campaign.extend': 'تمدید کمپین',
  'team.update': 'تغییر عضو تیم',
  'report.remove': 'برداشتن محتوا پس از گزارش تخلف',
  'report.dismiss': 'رد گزارش تخلف',
  'news.archive': 'بایگانی خبر',
  'request.assign_fair': 'تخصیص عادلانهٔ درخواست',
  'listing.approve': 'تأیید آگهی کاربر',
  'listing.reject': 'رد آگهی کاربر',
  'news.create': 'ساخت خبر',
  'news.update': 'ویرایش خبر',
  'news.delete': 'حذف خبر',
  'job.create': 'ساخت آگهی شغلی',
  'job.update': 'ویرایش آگهی شغلی',
  'job.delete': 'حذف آگهی شغلی',
  'classified.create': 'ساخت آگهی متفرقه',
  'classified.update': 'ویرایش آگهی متفرقه',
  'classified.delete': 'حذف آگهی متفرقه',
  'placement.update': 'ویرایش جایگاه',
  'advertiser.create': 'ساخت آگهی‌دهنده',
  'advertiser.update': 'ویرایش آگهی‌دهنده',
  'campaign.report_link': 'ساخت لینک گزارش کمپین',
  'business.create': 'ساخت کسب‌وکار',
  'business.update': 'ویرایش کسب‌وکار',
  'business.publish': 'انتشار کسب‌وکار',
  'business.unpublish': 'لغو انتشار کسب‌وکار',
  'business.delete': 'حذف کسب‌وکار',
  'notification.retry': 'ارسال مجدد اعلان',
  'listing.takedown': 'برداشتن آگهی پس از گزارش تخلف',
}

export default function AuditPage() {
  useDocumentTitle('تاریخچه تغییرات')
  const [entityType, setEntityType] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  // keyset: تاریخچه فقط با cursor پیمایش می‌شود؛ نه COUNT(*) دارد نه offset عمیق.
  // cursor و limit در URL هستند تا رفرش/Back/لینک اشتراکی همان صفحه را بیاورد.
  const {
    limit,
    cursor,
    hasPrevious,
    setSize,
    setNextCursor,
    setPreviousCursor,
    resetPaging,
  } = useListUrlState('', 20, 'cursor')

  const query = useMemo(
    () => ({ entityType: entityType || undefined, limit, cursor: cursor ?? undefined }),
    [entityType, limit, cursor],
  )
  const audit = useAuditPage(query)
  const items = audit.data?.items ?? []
  const hasMore = audit.data?.hasMore ?? false

  return (
    <div className="stack">
      <PageHeader
        title="تاریخچه تغییرات"
        description="هر تغییر مدیریتی با کاربر، زمان، IP و مقدار قبل/بعد ثبت می‌شود. این تاریخچه فقط افزودنی است و از پنل قابل ویرایش نیست."
      />

      <div className="panel toolbar">
        <div className="ad-requests-filter">
          <SelectField
            id="audit-entity"
            label="نوع موجودیت"
            value={entityType}
            onChange={(event) => {
              setEntityType(event.target.value)
              resetPaging()
            }}
            options={ENTITY_OPTIONS}
            placeholder="همه"
          />
        </div>
      </div>

      {audit.isPending && <PageLoader label="در حال دریافت تاریخچه…" />}
      {audit.isError && <FormAlert>دریافت تاریخچه ممکن نشد: {(audit.error as Error).message}</FormAlert>}
      {!audit.isPending && !audit.isError && items.length === 0 && (
        <div className="panel muted">هنوز رویدادی ثبت نشده است.</div>
      )}

      {items.length > 0 && (
        <div className="panel">
          {/* همان الگوی جدول‌های پنل: هدر پنل پیش از جدول (شمارش در هینت). */}
          <div className="panel__head">
            <div>
              <h2 className="panel__title">رویدادها</h2>
              <p className="panel__hint">{formatNumber(items.length)} رویداد در این صفحه</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
            <thead>
              <tr>
                <th>زمان</th>
                <th>کاربر</th>
                <th>اقدام</th>
                <th>موجودیت</th>
                <th>IP</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((entry) => (
                <tr key={entry.id}>
                  <td>{formatDateTime(entry.createdAt)}</td>
                  <td>
                    {entry.actor ? (
                      <div className="table__cell-main">
                        <span>{entry.actor.name}</span>
                        <span className="table__meta" dir="ltr">{entry.actor.email}</span>
                      </div>
                    ) : (
                      <span className="muted">سیستم</span>
                    )}
                  </td>
                  <td>{ACTION_LABELS[entry.action] ?? entry.action}</td>
                  <td>
                    {entry.entityType} #{entry.entityId ?? '—'}
                  </td>
                  <td dir="ltr">{entry.ipAddress ?? '—'}</td>
                  <td>
                    <div className="table__actions">
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}
                      >
                        {expanded === entry.id ? 'بستن' : 'جزئیات'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {expanded && (
                <tr>
                  <td colSpan={6}>
                    <div className="audit-detail" dir="ltr">
                      <div>
                        <strong>before</strong>
                        <pre>{JSON.stringify(items.find((item) => item.id === expanded)?.before, null, 2)}</pre>
                      </div>
                      <div>
                        <strong>after</strong>
                        <pre>{JSON.stringify(items.find((item) => item.id === expanded)?.after, null, 2)}</pre>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CursorPagination
        limit={limit}
        count={items.length}
        hasPrevious={hasPrevious}
        hasNext={hasMore}
        onPrevious={setPreviousCursor}
        onNext={() => setNextCursor(audit.data?.nextCursor ?? null)}
        onLimitChange={setSize}
        busy={audit.isFetching}
      />
    </div>
  )
}

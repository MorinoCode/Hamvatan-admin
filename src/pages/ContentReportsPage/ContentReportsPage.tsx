import './ContentReportsPage.css'
import { useMemo, useState } from 'react'
import Badge from '@/components/Badge/Badge'
import DataTable from '@/components/DataTable/DataTable'
import EmptyState from '@/components/EmptyState/EmptyState'
import FilterBar from '@/components/FilterBar/FilterBar'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import type { BadgeTone } from '@/constants/ads'
import { env } from '@/config/env'
import { useAuth } from '@/hooks/useAuth'
import { useContentReports, useResolveContentReport } from '@/hooks/useContentReports'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import { fieldErrorsFrom } from '@/services/adminService'
import type {
  ContentReport,
  ContentReportFilters,
  ContentReportReason,
  ContentReportStatus,
  ContentReportTargetType,
} from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'

const TARGET_LABELS: Record<ContentReportTargetType, string> = {
  classified: 'آگهی متفرقه',
  job: 'آگهی کاری',
  news: 'خبر',
}

const REASON_LABELS: Record<ContentReportReason, string> = {
  scam: 'کلاهبرداری',
  spam: 'تبلیغات مزاحم',
  copyright: 'نقض حق نشر',
  inappropriate: 'محتوای نامناسب',
  other: 'سایر',
}

const STATUS_LABELS: Record<ContentReportStatus, string> = {
  open: 'باز',
  resolved: 'رسیدگی‌شده',
  dismissed: 'ردشده',
}

const STATUS_TONE: Record<ContentReportStatus, BadgeTone> = {
  open: 'warning',
  resolved: 'success',
  dismissed: 'muted',
}

function ageLabel(hours: number) {
  if (hours < 24) return `${formatNumber(hours)} ساعت`
  return `${formatNumber(Math.floor(hours / 24))} روز`
}

// ستون‌های جدول؛ بیرون از کامپوننت تا در هر رندر ساخته نشود.
const TABLE_COLUMNS = [
  { key: 'محتوا', label: 'محتوا' },
  { key: 'دلیل', label: 'دلیل' },
  { key: 'گزارش‌ها', label: 'گزارش‌ها' },
  { key: 'توضیح / گزارش‌دهنده', label: 'توضیح / گزارش‌دهنده' },
  { key: 'وضعیت', label: 'وضعیت' },
  { key: 'actions', label: '' },
]

export default function ContentReportsPage() {
  useDocumentTitle('گزارش‌های تخلف')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [statusFilter, setStatusFilter] = useState<ContentReportStatus | ''>('open')
  const [typeFilter, setTypeFilter] = useState<ContentReportTargetType | ''>('')
  const { limit, offset, setSize, setOffset, resetPaging } = useListUrlState('', 25)

  const [resolving, setResolving] = useState<ContentReport | null>(null)
  const [action, setAction] = useState<'remove' | 'dismiss'>('remove')
  const [note, setNote] = useState('')
  const [localError, setLocalError] = useState('')

  const filters = useMemo<ContentReportFilters>(
    () => ({
      status: statusFilter || undefined,
      targetType: typeFilter || undefined,
      q: debouncedSearch.trim() || undefined,
      limit,
      offset,
    }),
    [statusFilter, typeFilter, debouncedSearch, limit, offset],
  )

  const { user } = useAuth()
  const reports = useContentReports(filters)
  const resolve = useResolveContentReport()
  const fieldErrors = fieldErrorsFrom(resolve.error)

  const items = reports.data?.items ?? []
  const summary = reports.data?.summary

  const openDialog = (report: ContentReport, nextAction: 'remove' | 'dismiss') => {
    setResolving(report)
    setAction(nextAction)
    setNote('')
    setLocalError('')
    resolve.reset()
  }

  const submit = () => {
    const trimmed = note.trim()
    // برای برداشتن محتوا، دلیل کوتاه برای آگهی‌دهنده/تاریخچه لازم است.
    if (action === 'remove' && trimmed.length < 5) {
      setLocalError('دلیل برداشتن محتوا را بنویسید (حداقل ۵ نویسه)')
      return
    }
    setLocalError('')
    resolve.mutate(
      { id: resolving!.id, payload: { action, note: trimmed || null } },
      { onSuccess: () => setResolving(null) },
    )
  }

  return (
    <div className="stack">
      <PageHeader
        title="گزارش‌های تخلف"
        description="کاربران این خبرها یا آگهی‌ها را مشکل‌دار گزارش کرده‌اند. اگر گزارش درست است محتوا را بردارید، وگرنه گزارش را نادیده بگیرید. محتوای برداشته‌شده پاک نمی‌شود و بعداً قابل برگرداندن است."
      />

      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault()
          resetPaging()
        }}
      >
        <FilterBar
          filters={
            <>
              <div className="content-reports-filter">
                <SelectField
                  id="content-reports-type"
                  label="نوع محتوا"
                  value={typeFilter}
                  onChange={(event) => {
                    setTypeFilter(event.target.value as ContentReportTargetType | '')
                    resetPaging()
                  }}
                  options={Object.entries(TARGET_LABELS).map(([value, label]) => ({ value, label }))}
                  placeholder="همه انواع"
                />
              </div>
              <div className="content-reports-filter">
                <SelectField
                  id="content-reports-status"
                  label="وضعیت"
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value as ContentReportStatus | '')
                    resetPaging()
                  }}
                  options={Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))}
                  placeholder="همه وضعیت‌ها"
                />
              </div>
            </>
          }
        >
            <label className="field__label" htmlFor="content-reports-search">
              جست‌وجو
            </label>
            <input
              id="content-reports-search"
              className="field__control"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                resetPaging()
              }}
              placeholder="عنوان محتوا، توضیح گزارش یا ایمیل گزارش‌دهنده"
            />
        </FilterBar>

        {reports.isPending && <PageLoader label="در حال دریافت گزارش‌ها…" />}
        {reports.isError && (
          <div className="content-reports-alert">
            <FormAlert>دریافت صف گزارش‌ها ممکن نشد: {(reports.error as Error).message}</FormAlert>
          </div>
        )}
        {!reports.isPending && !reports.isError && items.length === 0 && (
          <EmptyState
            title="گزارشی با این فیلترها نیست"
            description="صف به‌طور پیش‌فرض گزارش‌های باز را نشان می‌دهد؛ وضعیت را تغییر دهید تا تاریخچه را ببینید."
          />
        )}

        {items.length > 0 && (
          <>
            {/* همان الگوی بقیهٔ جدول‌های پنل: هدر پنل پیش از جدول، با شمارش
                صفحه و صف باز (به‌جای گذاشتن متن بلند داخل نوار فیلتر). */}
            <div className="panel__head">
              <div>
                <h2 className="panel__title">گزارش‌های این صفحه</h2>
                <p className="panel__hint content-reports-count">
                  {formatNumber(items.length)} نتیجه در این صفحه · صف باز: {formatNumber(summary?.open ?? 0)}
                  {` (${formatNumber(summary?.openClassified ?? 0)} متفرقه، ${formatNumber(
                    summary?.openJob ?? 0,
                  )} کاری، ${formatNumber(summary?.openNews ?? 0)} خبر)`}
                </p>
              </div>
            </div>
            <DataTable columns={TABLE_COLUMNS} className="content-reports-table">
                {items.map((report) => (
                  <tr key={report.id}>
              <td>
                <div className="table__cell-main">
                  <a
                    className="table__title"
                    href={`${env.siteUrl}${report.targetUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {report.targetTitle}
                  </a>
                  <span className="table__meta">
                    <Badge tone="info">{TARGET_LABELS[report.targetType]}</Badge>{' '}
                    #{report.targetId}
                  </span>
                </div>
              </td>
              <td>
                <Badge tone={report.reason === 'copyright' ? 'danger' : 'warning'}>
                  {REASON_LABELS[report.reason]}
                </Badge>
              </td>
              <td className="content-reports-meta">
                <span>{formatNumber(report.reportCount)} گزارش</span>
                <span className="table__meta">
                  آخرین: {formatDateTime(report.lastReportedAt)}
                </span>
                {report.status === 'open' && (
                  <span className="table__meta">سن: {ageLabel(report.waitingHours)}</span>
                )}
              </td>
              <td className="content-reports-details">
                <span>{report.details || '—'}</span>
                {report.reporterEmail && (
                  <span className="table__meta" dir="ltr">
                    {report.reporterEmail}
                  </span>
                )}
              </td>
              <td>
                <div className="table__cell-main">
                  <Badge tone={STATUS_TONE[report.status]}>{STATUS_LABELS[report.status]}</Badge>
                  {report.actionTaken === 'removed' && (
                    <span className="table__meta">محتوا برداشته شد</span>
                  )}
                  {report.resolutionNote && (
                    <span className="table__meta content-reports-note" title={report.resolutionNote}>
                      {report.resolutionNote}
                    </span>
                  )}
                  {report.resolvedAt && (
                    <span className="table__meta">
                      {report.resolvedByName || 'سیستم'} · {formatDateTime(report.resolvedAt)}
                    </span>
                  )}
                </div>
              </td>
              <td>
                {report.status === 'open' ? (
                  <div className="table__actions">
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      disabled={user?.role !== 'admin' && report.targetType === 'news'}
                      title={
                        user?.role !== 'admin' && report.targetType === 'news'
                          ? 'برداشتن خبر فقط برای مدیر کامل مجاز است'
                          : undefined
                      }
                      onClick={() => openDialog(report, 'remove')}
                    >
                      برداشتن محتوا
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => openDialog(report, 'dismiss')}
                    >
                      رد گزارش
                    </button>
                  </div>
                ) : (
                  // ستون عملیات در همهٔ ردیف‌ها یک ساختار دارد تا قاعدهٔ
                  // sticky ستون عملیات برای ردیف‌های رسیدگی‌شده هم برقرار باشد.
                  <div className="table__actions">
                    <span className="table__meta">{formatDateTime(report.lastReportedAt)}</span>
                  </div>
                )}
              </td>
                  </tr>
                ))}
            </DataTable>
          </>
        )}

        <Pagination
          offset={offset}
          size={limit}
          total={reports.data?.total ?? 0}
          onOffsetChange={setOffset}
          onSizeChange={setSize}
        />
      </form>

      <Modal
        open={Boolean(resolving)}
        title={action === 'remove' ? 'برداشتن محتوا' : 'رد گزارش'}
        onClose={() => (resolve.isPending ? null : setResolving(null))}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setResolving(null)}>
              انصراف
            </button>
            <button
              type="button"
              className={`btn ${action === 'remove' ? 'btn--danger' : 'btn--primary'}`}
              onClick={submit}
              disabled={resolve.isPending}
            >
              {resolve.isPending
                ? 'در حال ثبت…'
                : action === 'remove'
                  ? 'برداشتن محتوا'
                  : 'رد گزارش'}
            </button>
          </>
        }
      >
        {resolving && (
          <div className="stack">
            <FormAlert>{resolve.error?.message}</FormAlert>

            {action === 'remove' ? (
              <FormAlert tone="info">
                «{resolving.targetTitle}» از سایت برداشته می‌شود؛ خبر بایگانی و آگهی رد می‌شود،
                ولی ردیف و گزارش برای تاریخچه باقی می‌ماند. اگر آگهی ایمیل تماس داشته باشد،
                دلیل برداشتن برای آگهی‌دهنده ارسال می‌شود.
              </FormAlert>
            ) : (
              <p>
                گزارش «{resolving.targetTitle}» بدون تغییر محتوا بسته می‌شود. اگر دوباره گزارش
                شود، همان ردیف باز می‌شود.
              </p>
            )}

            <TextareaField
              id="content-report-note"
              label={action === 'remove' ? 'دلیل برداشتن (برای تاریخچه و آگهی‌دهنده)' : 'یادداشت بررسی (اختیاری)'}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              maxLength={500}
              required={action === 'remove'}
              error={localError || fieldErrors.note}
              hint="حداکثر ۵۰۰ نویسه؛ در audit ثبت می‌شود."
            />
          </div>
        )}
      </Modal>
    </div>
  )
}

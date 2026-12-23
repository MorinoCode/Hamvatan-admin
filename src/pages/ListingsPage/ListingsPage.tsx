import './ListingsPage.css'
import { useMemo, useState } from 'react'
import Badge from '@/components/Badge/Badge'
import DataTable from '@/components/DataTable/DataTable'
import EmptyState from '@/components/EmptyState/EmptyState'
import FilterBar from '@/components/FilterBar/FilterBar'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import CursorPagination from '@/components/Pagination/CursorPagination'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import type { BadgeTone } from '@/constants/ads'
import { useAdminListingsCursor, useApproveListing, useRejectListing } from '@/hooks/useAdminListings'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import { fieldErrorsFrom } from '@/services/adminService'
import { LISTING_FIELD_LABELS } from '@/lib/fieldLabels'
import type { AdminListing, AdminListingFilters, ListingKind, ListingStatus } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'
import { safeMediaSrc } from '@/utils/safeUrl'


const KIND_LABELS: Record<ListingKind, string> = {
  classified: 'متفرقه',
  job: 'کاری',
}

const STATUS_LABELS: Record<ListingStatus, string> = {
  draft: 'پیش‌نویس',
  pending_review: 'در انتظار بازبینی',
  active: 'منتشرشده',
  paused: 'متوقف',
  expired: 'منقضی',
  rejected: 'ردشده',
}

const STATUS_TONE: Record<ListingStatus, BadgeTone> = {
  draft: 'muted',
  pending_review: 'warning',
  active: 'success',
  paused: 'info',
  expired: 'muted',
  rejected: 'danger',
}

const REJECTION_REASONS = [
  { value: 'incomplete', label: 'اطلاعات ناقص' },
  { value: 'incompatible', label: 'ناسازگار با دسته' },
  { value: 'prohibited', label: 'محتوای غیرمجاز' },
  { value: 'duplicate', label: 'تکراری' },
  { value: 'other', label: 'سایر' },
]

function ageLabel(value: string) {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3_600_000))
  if (hours < 24) return `${formatNumber(hours)} ساعت`
  return `${formatNumber(Math.floor(hours / 24))} روز`
}

function priceLabel(item: AdminListing) {
  if (item.kind === 'job') {
    if (item.salaryMin === null && item.salaryMax === null) return 'حقوق توافقی'
    const min = item.salaryMin === null ? null : formatNumber(item.salaryMin)
    const max = item.salaryMax === null ? null : formatNumber(item.salaryMax)
    if (min && max) return `${min}–${max} SEK`
    return `${min ?? max} SEK`
  }
  if (item.priceType === 'free') return 'رایگان'
  if (item.priceType === 'negotiable' || item.priceAmount === null) return 'توافقی'
  return `${formatNumber(item.priceAmount)} SEK`
}

/** اعتبارسنجی سمت کلاینت دقیقاً همان قواعد سرور را آینه می‌کند. */
function validateNote(note: string) {
  if (!note.trim()) return 'دلیل رد را برای آگهی‌دهنده بنویسید'
  if (note.trim().length > 500) return 'توضیح حداکثر ۵۰۰ نویسه است'
  return ''
}

function validateDuration(value: number) {
  if (!Number.isInteger(value) || value < 1 || value > 90) return 'مدت انتشار باید بین ۱ تا ۹۰ روز باشد'
  return ''
}

// ستون‌های جدول؛ بیرون از کامپوننت تا در هر رندر ساخته نشود.
const TABLE_COLUMNS = [
  { key: 'آگهی', label: 'آگهی' },
  { key: 'دسته / شهر', label: 'دسته / شهر' },
  { key: 'تماس', label: 'تماس' },
  { key: 'قیمت / حقوق', label: 'قیمت / حقوق' },
  { key: 'سن', label: 'سن' },
  { key: 'وضعیت', label: 'وضعیت' },
  { key: 'actions', label: '' },
]

export default function ListingsPage() {
  useDocumentTitle('آگهی‌های کاربران')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [kindFilter, setKindFilter] = useState<ListingKind | ''>('')
  const [statusFilter, setStatusFilter] = useState<ListingStatus | ''>('pending_review')
  const [sort, setSort] = useState<'oldest' | 'newest'>('oldest')
  const {
    limit,
    cursor,
    hasPrevious,
    setSize,
    setNextCursor,
    setPreviousCursor,
    resetPaging,
  } = useListUrlState('', 20, 'cursor')

  const [approving, setApproving] = useState<AdminListing | null>(null)
  const [rejecting, setRejecting] = useState<AdminListing | null>(null)
  const [durationDays, setDurationDays] = useState(30)
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({})

  const filters = useMemo<AdminListingFilters>(
    () => ({
      kind: kindFilter || undefined,
      status: statusFilter || undefined,
      q: debouncedSearch.trim() || undefined,
      sort,
      limit,
      cursor: cursor ?? undefined,
    }),
    [kindFilter, statusFilter, debouncedSearch, sort, limit, cursor],
  )

  const listings = useAdminListingsCursor(filters)
  const approve = useApproveListing()
  const reject = useRejectListing()

  const items = listings.data?.items ?? []
  const hasMore = listings.data?.hasMore ?? false
  const summary = listings.data?.summary

  const approveErrors = fieldErrorsFrom(approve.error)
  const rejectErrors = fieldErrorsFrom(reject.error)

  const resetToFirstPage = () => resetPaging()

  const openApprove = (item: AdminListing) => {
    setLocalErrors({})
    setDurationDays(30)
    approve.reset()
    setApproving(item)
  }

  const openReject = (item: AdminListing) => {
    setLocalErrors({})
    setNote('')
    setReason('')
    reject.reset()
    setRejecting(item)
  }

  const submitApprove = () => {
    const error = validateDuration(durationDays)
    setLocalErrors(error ? { durationDays: error } : {})
    if (error) return
    approve.mutate(
      { kind: approving!.kind, id: approving!.id, payload: { durationDays } },
      { onSuccess: () => setApproving(null) },
    )
  }

  const submitReject = () => {
    const trimmed = note.trim()
    const error = validateNote(note)
    setLocalErrors(error ? { note: error } : {})
    if (error) return
    reject.mutate(
      {
        kind: rejecting!.kind,
        id: rejecting!.id,
        payload: { note: trimmed, reason: reason || undefined },
      },
      { onSuccess: () => setRejecting(null) },
    )
  }

  return (
    <div className="stack">
      <PageHeader
        title="آگهی‌های کاربران"
        description="آگهی‌های متفرقه و کاری که از فرم سایت ثبت می‌شوند در انتظار بازبینی می‌مانند. تأیید، آگهی را همان لحظه منتشر می‌کند؛ رد با دلیل به آگهی‌دهنده اعلام می‌شود."
      />

      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault()
          resetToFirstPage()
        }}
      >
        <FilterBar
          filters={
            <>
              <div className="listings-filter">
                <SelectField
                  id="listings-kind"
                  label="نوع آگهی"
                  value={kindFilter}
                  onChange={(event) => {
                    setKindFilter(event.target.value as ListingKind | '')
                    resetToFirstPage()
                  }}
                  options={[
                    { value: 'classified', label: KIND_LABELS.classified },
                    { value: 'job', label: KIND_LABELS.job },
                  ]}
                  placeholder="همه انواع"
                />
              </div>
              <div className="listings-filter">
                <SelectField
                  id="listings-status"
                  label="وضعیت"
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value as ListingStatus | '')
                    resetToFirstPage()
                  }}
                  options={Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))}
                  placeholder="همه وضعیت‌ها"
                />
              </div>
              <div className="listings-filter">
                <SelectField
                  id="listings-sort"
                  label="ترتیب"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as 'oldest' | 'newest')}
                  options={[
                    { value: 'oldest', label: 'قدیمی‌ترین اول' },
                    { value: 'newest', label: 'جدیدترین اول' },
                  ]}
                />
              </div>
            </>
          }
          trailing={
            <>
              <span className="listings-count muted">
                {formatNumber(items.length)} نتیجه در این صفحه · صف: {formatNumber(
                  summary?.pending ?? 0,
                )} در انتظار
                {` (${formatNumber(summary?.pendingClassified ?? 0)} متفرقه، ${formatNumber(
                  summary?.pendingJob ?? 0,
                )} کاری)`}
                {summary?.duplicates
                  ? ` · ${formatNumber(summary.duplicates)} تکراری`
                  : ''}
              </span>
            </>
          }
        >
            <label className="field__label" htmlFor="listings-search">
              جست‌وجو
            </label>
            <input
              id="listings-search"
              className="field__control"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                resetToFirstPage()
              }}
              placeholder="عنوان، ایمیل تماس یا نام شرکت"
            />
        </FilterBar>

        {listings.isPending && <PageLoader label="در حال دریافت آگهی‌ها…" />}
        {listings.isError && (
          <div className="listings-alert">
            <FormAlert>دریافت صف آگهی‌ها ممکن نشد: {(listings.error as Error).message}</FormAlert>
          </div>
        )}
        {!listings.isPending && !listings.isError && items.length === 0 && (
          <EmptyState
            title="آگهی‌ای با این فیلترها نیست"
            description="فیلتر نوع یا وضعیت را تغییر دهید؛ صف به‌طور پیش‌فرض آگهی‌های در انتظار بازبینی را نشان می‌دهد."
          />
        )}

        {items.length > 0 && (
          <DataTable columns={TABLE_COLUMNS} className="listings-table">
                {items.map((item) => {
            const isOpen = item.status === 'pending_review'
            return (
              <tr key={`${item.kind}-${item.id}`}>
                <td>
                  <div className="listings-ad">
                    {safeMediaSrc(item.imageUrl) ? (
                      <img
                        className="listings-thumb"
                        src={safeMediaSrc(item.imageUrl)!}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="listings-thumb listings-thumb--empty" aria-hidden="true">
                        {KIND_LABELS[item.kind]}
                      </span>
                    )}
                    <span className="table__cell-main">
                      <span className="table__title">{item.title}</span>
                      <span className="table__meta">
                        <Badge tone={item.kind === 'job' ? 'info' : 'muted'}>
                          {KIND_LABELS[item.kind]}
                        </Badge>
                        {item.companyName ? ` ${item.companyName}` : ''}
                      </span>
                      {item.duplicate && <Badge tone="warning">ثبت تکراری این فرستنده</Badge>}
                    </span>
                  </div>
                </td>
                <td>
                  <div className="table__cell-main">
                    <span>{item.categoryLabel}</span>
                    <span className="table__meta">{item.cityLabel || 'بدون شهر'}</span>
                  </div>
                </td>
                <td>
                  <div className="table__cell-main">
                    <span>{item.contactName || item.companyName || '—'}</span>
                    <span className="table__meta" dir="ltr">
                      {item.contactEmail}
                      {item.contactPhone ? ` · ${item.contactPhone}` : ''}
                    </span>
                  </div>
                </td>
                <td className="listings-price">{priceLabel(item)}</td>
                <td className="listings-date">{ageLabel(item.createdAt)}</td>
                <td>
                  <div className="table__cell-main">
                    <Badge tone={STATUS_TONE[item.status]}>{STATUS_LABELS[item.status]}</Badge>
                    {item.status === 'rejected' && (
                      <span className="table__meta listings-note" title={item.reviewNote}>
                        {REJECTION_REASONS.find((entry) => entry.value === item.rejectionReason)
                          ?.label ?? item.reviewNote}
                      </span>
                    )}
                    {item.publishedAt && item.status === 'active' && (
                      <span className="table__meta">انتشار: {formatDateTime(item.publishedAt)}</span>
                    )}
                  </div>
                </td>
                <td>
                  {isOpen ? (
                    <div className="table__actions">
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={() => openApprove(item)}
                      >
                        تأیید
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        onClick={() => openReject(item)}
                      >
                        رد
                      </button>
                    </div>
                  ) : (
                    <span className="table__meta">{formatDateTime(item.reviewedAt)}</span>
                  )}
                </td>
              </tr>
            )
                })}
          </DataTable>
        )}

        <CursorPagination
          limit={limit}
          count={items.length}
          hasPrevious={hasPrevious}
          hasNext={hasMore}
          onPrevious={setPreviousCursor}
          onNext={() => setNextCursor(listings.data?.nextCursor ?? null)}
          onLimitChange={setSize}
          busy={listings.isFetching}
        />
      </form>

      <Modal
        open={Boolean(approving)}
        title="تأیید و انتشار آگهی"
        onClose={() => (approve.isPending ? null : setApproving(null))}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setApproving(null)}>
              انصراف
            </button>
            <button type="button" className="btn btn--primary" onClick={submitApprove} disabled={approve.isPending}>
              {approve.isPending ? 'در حال انتشار…' : 'تأیید و انتشار'}
            </button>
          </>
        }
      >
        {approving && (
          <div className="stack">
            <FormAlert
              fields={approveErrors}
              fieldLabels={LISTING_FIELD_LABELS}
              shown={['durationDays']}
            >
              {approve.error?.message}
            </FormAlert>
            <p>
              آگهی <strong>{approving.title}</strong> بلافاصله در سایت منتشر می‌شود و لینک پیگیری آن برای
              آگهی‌دهنده به‌روزرسانی می‌شود.
            </p>
            {approving.duplicate && (
              <FormAlert tone="info">
                این فرستنده پیش‌تر آگهی مشابهی ثبت کرده است؛ پیش از تأیید محتوا را مقایسه کنید.
              </FormAlert>
            )}
            <FormField
              id="listing-approve-days"
              label="مدت انتشار (روز)"
              type="number"
              min={1}
              max={90}
              value={String(durationDays)}
              onChange={(event) => setDurationDays(Number(event.target.value))}
              error={localErrors.durationDays ?? approveErrors.durationDays}
              hint="بین ۱ تا ۹۰ روز؛ پس از آن آگهی به‌صورت خودکار منقضی می‌شود."
            />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(rejecting)}
        title="رد آگهی"
        onClose={() => (reject.isPending ? null : setRejecting(null))}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setRejecting(null)}>
              انصراف
            </button>
            <button type="button" className="btn btn--danger" onClick={submitReject} disabled={reject.isPending}>
              {reject.isPending ? 'در حال ثبت…' : 'رد آگهی'}
            </button>
          </>
        }
      >
        {rejecting && (
          <div className="stack">
            <FormAlert
              fields={rejectErrors}
              fieldLabels={LISTING_FIELD_LABELS}
              shown={['reason', 'note']}
            >
              {reject.error?.message}
            </FormAlert>
            <p>
              آگهی <strong>{rejecting.title}</strong> منتشر نمی‌شود و دلیل رد برای آگهی‌دهنده ارسال می‌شود.
            </p>
            <SelectField
              id="listing-reject-reason"
              label="دلیل رد"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              options={REJECTION_REASONS}
              placeholder="انتخاب کنید"
              error={rejectErrors.reason}
            />
            <TextareaField
              id="listing-reject-note"
              label="توضیح برای آگهی‌دهنده"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={4}
              required
              maxLength={500}
              error={localErrors.note ?? rejectErrors.note}
              hint="الزامی؛ حداکثر ۵۰۰ نویسه."
            />
          </div>
        )}
      </Modal>
    </div>
  )
}

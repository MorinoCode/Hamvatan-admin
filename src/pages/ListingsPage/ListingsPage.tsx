import './ListingsPage.css'
import { useMemo, useState } from 'react'
import Badge from '@/components/Badge/Badge'
import DataTable from '@/components/DataTable/DataTable'
import EmptyState from '@/components/EmptyState/EmptyState'
import FilterBar from '@/components/FilterBar/FilterBar'
import FormAlert from '@/components/FormAlert/FormAlert'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import CursorPagination from '@/components/Pagination/CursorPagination'
import SelectField from '@/components/SelectField/SelectField'
import { useAdminListingsCursor, useApproveListing, useRejectListing } from '@/hooks/useAdminListings'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import { fieldErrorsFrom } from '@/services/adminService'
import type { AdminListing, AdminListingFilters, ListingKind, ListingStatus } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'
import { safeMediaSrc } from '@/utils/safeUrl'
import ListingActionModals from './ListingActionModals'
import {
  ageLabel,
  KIND_LABELS,
  priceLabel,
  REJECTION_REASONS,
  STATUS_LABELS,
  STATUS_TONE,
  validateDuration,
  validateNote,
} from './listingLabels'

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
      {
        kind: approving!.kind,
        id: approving!.id,
        payload: { durationDays, version: approving!.version },
      },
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
        payload: { note: trimmed, reason: reason || undefined, version: rejecting!.version },
      },
      { onSuccess: () => setRejecting(null) },
    )
  }

  return (
    <div className="stack">
      <PageHeader title="آگهی‌های کاربران" />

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
                        {item.status === 'pending_review' && item.publishedAt && (
                          <Badge tone="info">ویرایش‌شده (تأیید مجدد)</Badge>
                        )}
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

      <ListingActionModals
        approving={approving}
        rejecting={rejecting}
        durationDays={durationDays}
        note={note}
        reason={reason}
        localErrors={localErrors}
        approvePending={approve.isPending}
        rejectPending={reject.isPending}
        approveError={approve.error}
        rejectError={reject.error}
        approveErrors={approveErrors}
        rejectErrors={rejectErrors}
        onDurationChange={setDurationDays}
        onNoteChange={setNote}
        onReasonChange={setReason}
        onCloseApprove={() => setApproving(null)}
        onCloseReject={() => setRejecting(null)}
        onSubmitApprove={submitApprove}
        onSubmitReject={submitReject}
      />
    </div>
  )
}

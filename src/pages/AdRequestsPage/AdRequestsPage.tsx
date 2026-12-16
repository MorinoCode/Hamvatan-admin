import './AdRequestsPage.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import CursorPagination from '@/components/Pagination/CursorPagination'
import { useAdminAdRequestsCursor } from '@/hooks/useAdminAdRequests'
import { useListUrlState } from '@/hooks/useListUrlState'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { AdminAdRequest, AdminAdRequestFilters, AdRequestStatus } from '@/types'
import AdRequestBulkBar from './AdRequestBulkBar'
import AdRequestCapacityStrip from './AdRequestCapacityStrip'
import AdRequestFilters from './AdRequestFilters'
import AdRequestTable from './AdRequestTable'
import ApproveModal from './ApproveModal'
import BulkModal from './BulkModal'
import EditModal from './EditModal'
import MetaModal from './MetaModal'
import NeedsInfoModal from './NeedsInfoModal'
import PreviewModal from './PreviewModal'
import RejectModal from './RejectModal'
import { BULK_MAX_ROWS } from './adRequestShared'
import { useAdRequestShortcuts } from './useAdRequestShortcuts'

export default function AdRequestsPage() {
  useDocumentTitle('درخواست‌های تبلیغ')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [statusFilter, setStatusFilter] = useState<AdRequestStatus | ''>('pending')
  const [assignedFilter, setAssignedFilter] = useState<'me' | 'unassigned' | ''>('')
  const [sort, setSort] = useState<'oldest' | 'newest'>('oldest')
  const [duplicatesFilter, setDuplicatesFilter] = useState<'' | 'only' | 'exclude'>('')
  const [overdueOnly, setOverdueOnly] = useState(false)
  const {
    limit,
    cursor,
    hasPrevious,
    setSize,
    setNextCursor,
    setPreviousCursor,
    resetPaging,
  } = useListUrlState('', 20, 'cursor')
  const [selected, setSelected] = useState<string[]>([])

  // هر مودال با آیتم هدفش باز می‌شود؛ state داخلی فرم‌ها در خود مودال‌هاست.
  const [approving, setApproving] = useState<AdminAdRequest | null>(null)
  const [rejecting, setRejecting] = useState<AdminAdRequest | null>(null)
  const [needsInfo, setNeedsInfo] = useState<AdminAdRequest | null>(null)
  const [editing, setEditing] = useState<AdminAdRequest | null>(null)
  const [meta, setMeta] = useState<AdminAdRequest | null>(null)
  const [preview, setPreview] = useState<AdminAdRequest | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  // هر بار باز کردن اقدام گروهی فرم را از نو می‌سازد (اقدام و توضیح قبلی نماند).
  const [bulkSession, setBulkSession] = useState(0)

  // اعلام وضعیت ردیف برای screen reader؛ شمارندهٔ صف فقط تعداد را می‌گوید،
  // ولی کاربر باید بداند کدام درخواست و با چه نتیجه‌ای تغییر کرد.
  const [liveMessage, setLiveMessage] = useState('')
  // ردیفی که بعد از یک اقدام باید فوکوس بگیرد؛ با رسیدن دادهٔ تازه اعمال می‌شود.
  const pendingFocusIndex = useRef<number | null>(null)

  const filters = useMemo<AdminAdRequestFilters>(
    () => ({
      q: debouncedSearch.trim() || undefined,
      status: (statusFilter || undefined) as AdRequestStatus | undefined,
      assigned: assignedFilter || undefined,
      duplicates: duplicatesFilter || undefined,
      overdue: overdueOnly ? 'only' : undefined,
      sort,
      limit,
      cursor: cursor ?? undefined,
    }),
    [debouncedSearch, statusFilter, assignedFilter, duplicatesFilter, overdueOnly, sort, limit, cursor],
  )

  const requests = useAdminAdRequestsCursor(filters)
  const items = requests.data?.items ?? []
  const hasMore = requests.data?.hasMore ?? false

  const resetToFirstPage = () => {
    resetPaging()
    setSelected([])
  }

  /**
   * بعد از اقدام روی یک ردیف، همان جایگاه در صف باید فوکوس بگیرد تا بازبینی
   * پشت‌سرهم با کیبورد ممکن باشد؛ داده که تازه شد ردیف‌ها یکی بالا می‌آیند.
   */
  const handleResolved = (id: string, message: string) => {
    const index = items.findIndex((item) => item.id === id)
    pendingFocusIndex.current = index >= 0 ? index : null
    setLiveMessage(message)
  }

  useEffect(() => {
    const index = pendingFocusIndex.current
    if (index === null) return
    const rows = document.querySelectorAll<HTMLElement>('.ad-requests-table tbody tr')
    if (!rows.length) return
    rows[Math.min(index, rows.length - 1)]
      .querySelector<HTMLButtonElement>('.table__actions .btn')
      ?.focus()
    pendingFocusIndex.current = null
  }, [requests.data])

  useAdRequestShortcuts(Boolean(approving || rejecting || needsInfo || editing || meta || preview || bulkOpen))

  const toggleSelected = (id: string) => {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id)
      return current.length >= BULK_MAX_ROWS ? current : [...current, id]
    })
  }

  return (
    <div className="stack">
      <PageHeader
        title="درخواست‌های تبلیغ"
        description="هر آگهی ثبت‌شده پیش از انتشار اینجا بازبینی می‌شود. می‌توانید محتوا را اصلاح کنید، اطلاعات بخواهید، دلیل رد را ثبت کنید و انتشار را زمان‌بندی کنید."
      />

      <AdRequestCapacityStrip />

      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault()
          resetToFirstPage()
        }}
      >
        <AdRequestFilters
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          assignedFilter={assignedFilter}
          onAssignedChange={setAssignedFilter}
          duplicatesFilter={duplicatesFilter}
          onDuplicatesChange={setDuplicatesFilter}
          overdueOnly={overdueOnly}
          onOverdueChange={setOverdueOnly}
          sort={sort}
          onSortChange={setSort}
          onFilterChanged={resetToFirstPage}
          count={items.length}
          summary={requests.data?.summary}
        />

        {selected.length > 0 && (
          <AdRequestBulkBar
            count={selected.length}
            onClear={() => setSelected([])}
            onOpen={() => {
              setBulkSession((value) => value + 1)
              setBulkOpen(true)
            }}
          />
        )}

        {requests.isPending && <PageLoader label="در حال دریافت درخواست‌ها…" />}
        {requests.isError && (
          <div className="ad-requests-alert">
            <FormAlert>دریافت صف بازبینی ممکن نشد: {(requests.error as Error).message}</FormAlert>
          </div>
        )}
        {!requests.isPending && !requests.isError && items.length === 0 && (
          <EmptyState
            title="درخواستی با این فیلترها نیست"
            description="فیلتر وضعیت، مسئول یا جست‌وجو را تغییر دهید."
          />
        )}

        <p className="sr-only" role="status" aria-live="polite">
          {liveMessage}
        </p>

        {items.length > 0 && (
          <p className="ad-requests-shortcuts muted">
            میان‌بر: <kbd>j</kbd>/<kbd>k</kbd> ردیف بعد/قبل، <kbd>a</kbd> تأیید، <kbd>e</kbd> ویرایش،{' '}
            <kbd>i</kbd> اطلاعات، <kbd>r</kbd> رد، <kbd>m</kbd> واگذاری.
          </p>
        )}

        {items.length > 0 && (
          <AdRequestTable
            items={items}
            selected={selected}
            onSelectedChange={setSelected}
            onToggleSelected={toggleSelected}
            onPreview={setPreview}
            onApprove={setApproving}
            onEdit={setEditing}
            onNeedsInfo={setNeedsInfo}
            onReject={setRejecting}
            onAssign={setMeta}
          />
        )}

        <CursorPagination
          limit={limit}
          count={items.length}
          hasPrevious={hasPrevious}
          hasNext={hasMore}
          onPrevious={setPreviousCursor}
          onNext={() => setNextCursor(requests.data?.nextCursor ?? null)}
          onLimitChange={setSize}
          busy={requests.isFetching}
        />
      </form>

      {approving && (
        <ApproveModal item={approving} onClose={() => setApproving(null)} onResolved={handleResolved} />
      )}
      {rejecting && (
        <RejectModal item={rejecting} onClose={() => setRejecting(null)} onResolved={handleResolved} />
      )}
      {needsInfo && (
        <NeedsInfoModal item={needsInfo} onClose={() => setNeedsInfo(null)} onResolved={handleResolved} />
      )}
      {editing && <EditModal item={editing} onClose={() => setEditing(null)} />}
      {meta && <MetaModal item={meta} onClose={() => setMeta(null)} />}
      {bulkOpen && (
        <BulkModal key={bulkSession} ids={selected} onClose={() => setBulkOpen(false)} onDone={() => setSelected([])} />
      )}
      {preview && (
        <PreviewModal
          item={preview}
          onClose={() => setPreview(null)}
          onShowSender={(advertiserName) => {
            setSearch(advertiserName)
            setPreview(null)
            resetToFirstPage()
          }}
        />
      )}
    </div>
  )
}

import './JobsPage.css'
import { useMemo, useState } from 'react'
import Badge from '@/components/Badge/Badge'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import DataTable from '@/components/DataTable/DataTable'
import EmptyState from '@/components/EmptyState/EmptyState'
import FilterBar from '@/components/FilterBar/FilterBar'
import FormAlert from '@/components/FormAlert/FormAlert'
import JobFormModal from '@/components/JobFormModal/JobFormModal'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import SelectField from '@/components/SelectField/SelectField'
import { env } from '@/config/env'
import { useAdminJobs, useDeleteJob, useJobOptions } from '@/hooks/useAdminJobs'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import type { BadgeTone } from '@/constants/ads'
import type { AdminJob, AdminJobFilters, JobStatus } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'

const STATUS_OPTIONS: Array<{ value: JobStatus; label: string }> = [
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'pending_review', label: 'در انتظار بازبینی' },
  { value: 'active', label: 'منتشرشده' },
  { value: 'paused', label: 'متوقف' },
  { value: 'expired', label: 'منقضی' },
  { value: 'rejected', label: 'ردشده' },
]

const STATUS_LABELS: Record<JobStatus, string> = {
  draft: 'پیش‌نویس',
  pending_review: 'در انتظار بازبینی',
  active: 'منتشرشده',
  paused: 'متوقف',
  expired: 'منقضی',
  rejected: 'ردشده',
}

const STATUS_TONE: Record<JobStatus, BadgeTone> = {
  draft: 'muted',
  pending_review: 'warning',
  active: 'success',
  paused: 'muted',
  expired: 'muted',
  rejected: 'danger',
}

const EMPLOYMENT_LABELS: Record<string, string> = {
  'full-time': 'تمام‌وقت',
  'part-time': 'پاره‌وقت',
  remote: 'دورکاری',
  internship: 'کارآموزی',
  temporary: 'موقت',
}

/** فهرست همه آگهی‌های کاری؛ همان ردیف‌هایی که سایت از /api/jobs می‌خواند. */
// ستون‌های جدول؛ بیرون از کامپوننت تا در هر رندر ساخته نشود.
const TABLE_COLUMNS = [
  { key: 'آگهی', label: 'آگهی' },
  { key: 'دسته', label: 'دسته' },
  { key: 'شهر', label: 'شهر' },
  { key: 'نوع', label: 'نوع' },
  { key: 'وضعیت', label: 'وضعیت' },
  { key: 'انتشار', label: 'انتشار' },
  { key: 'آخرین ویرایش', label: 'آخرین ویرایش' },
  { key: 'actions', label: '' },
]

export default function JobsPage() {
  useDocumentTitle('آگهی‌های کاری')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const { offset, size, setOffset, setSize } = useListUrlState()

  const [formOpen, setFormOpen] = useState(false)
  const [editingJob, setEditingJob] = useState<AdminJob | null>(null)
  const [deletingJob, setDeletingJob] = useState<AdminJob | null>(null)

  const filters = useMemo<AdminJobFilters>(
    () => ({
      q: debouncedSearch.trim() || undefined,
      category: categoryFilter || undefined,
      status: (statusFilter || undefined) as JobStatus | undefined,
      limit: size,
      offset,
    }),
    [debouncedSearch, categoryFilter, statusFilter, offset, size],
  )

  const jobs = useAdminJobs(filters)
  const options = useJobOptions()
  const deleteJob = useDeleteJob()

  const categories = options.data?.categories ?? []
  const total = jobs.data?.total ?? 0
  const items = jobs.data?.items ?? []

  const openCreate = () => {
    setEditingJob(null)
    setFormOpen(true)
  }

  const openEdit = (item: AdminJob) => {
    setEditingJob(item)
    setFormOpen(true)
  }

  const resetToFirstPage = () => setOffset(0)

  const publicUrl = (item: AdminJob) => `${env.siteUrl.replace(/\/+$/, '')}/jobs/${encodeURIComponent(item.slug)}`

  return (
    <div className="stack">
      <PageHeader
        title="آگهی‌های کاری"
        action={
          <button
            type="button"
            className="btn btn--primary"
            onClick={openCreate}
            disabled={!categories.length}
          >
            آگهی کاری جدید
          </button>
        }
      />

      {options.isError && (
        <FormAlert>دریافت دسته‌ها و شهرها ممکن نشد: {(options.error as Error).message}</FormAlert>
      )}

      {!options.isPending && !categories.length && (
        <FormAlert tone="info">
          هنوز هیچ دستهٔ شغلی تعریف نشده، پس آگهی تازه نمی‌توان ساخت. به پشتیبان فنی خبر دهید (جدول job_categories).
        </FormAlert>
      )}

      {/* div نه form: Pagination داخل این پنل یک <form> برای «پرش به صفحه» دارد. */}
      <div className="panel">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            resetToFirstPage()
          }}
        >
        <FilterBar
          filters={
            <>
              <div className="job-filter">
                <SelectField
                  id="jobs-filter-category"
                  label="دسته"
                  value={categoryFilter}
                  onChange={(event) => {
                    setCategoryFilter(event.target.value)
                    resetToFirstPage()
                  }}
                  options={categories.map((category) => ({
                    value: category.slug,
                    label: category.label,
                  }))}
                  placeholder="همه دسته‌ها"
                />
              </div>

              <div className="job-filter">
                <SelectField
                  id="jobs-filter-status"
                  label="وضعیت"
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value)
                    resetToFirstPage()
                  }}
                  options={STATUS_OPTIONS}
                  placeholder="همه وضعیت‌ها"
                />
              </div>
            </>
          }
          trailing={
            <>
              <span className="job-count muted">{formatNumber(total)} آگهی</span>
            </>
          }
        >
            <label className="field__label" htmlFor="jobs-search">
              جست‌وجو
            </label>
            <input
              id="jobs-search"
              className="field__control"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                resetToFirstPage()
              }}
              placeholder="عنوان، شرکت، متن یا نشانی"
            />
        </FilterBar>
        </form>

        {jobs.isPending && <PageLoader label="در حال دریافت آگهی‌های کاری…" />}

        {jobs.isError && (
          <div className="job-alert">
            <FormAlert>دریافت فهرست ممکن نشد: {(jobs.error as Error).message}</FormAlert>
          </div>
        )}

        {!jobs.isPending && items.length === 0 && (
          <EmptyState
            title="آگهی کاری با این فیلترها نیست"
            description="فیلترها را پاک کنید یا اولین آگهی کاری را بسازید."
            action={
              <button
                type="button"
                className="btn btn--primary"
                onClick={openCreate}
                disabled={!categories.length}
              >
                آگهی کاری جدید
              </button>
            }
          />
        )}

        {items.length > 0 && (
          <DataTable columns={TABLE_COLUMNS} className="jobs-table">
                {items.map((item) => (
            <tr key={item.id}>
              <td>
                <div className="table__cell-main">
                  <span className="table__title">{item.title}</span>
                  <span className="table__meta mono">/{item.slug}</span>
                  {item.companyName && (
                    <span className="jobs-table__company">{item.companyName}</span>
                  )}
                  {item.status === 'active' ? (
                    <a
                      className="jobs-public-link"
                      href={publicUrl(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      مشاهده در سایت
                    </a>
                  ) : (
                    <span className="table__meta">در سایت منتشر نشده</span>
                  )}
                </div>
              </td>
              <td>{item.categoryLabel || '—'}</td>
              <td>{item.cityLabel || '—'}</td>
              <td>{EMPLOYMENT_LABELS[item.employmentType] ?? item.employmentType}</td>
              <td>
                <Badge tone={STATUS_TONE[item.status]}>{STATUS_LABELS[item.status]}</Badge>
              </td>
              <td className="nowrap table__meta">
                {item.publishedAt ? formatDateTime(item.publishedAt) : '—'}
              </td>
              <td className="nowrap table__meta">{formatDateTime(item.updatedAt)}</td>
              <td>
                <div className="table__actions">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => openEdit(item)}
                  >
                    ویرایش
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => setDeletingJob(item)}
                  >
                    حذف
                  </button>
                </div>
              </td>
            </tr>
                ))}
          </DataTable>
        )}

        <Pagination
          offset={offset}
          size={size}
          total={total}
          onOffsetChange={setOffset}
          onSizeChange={setSize}
        />
      </div>

      <JobFormModal
        open={formOpen}
        item={editingJob}
        options={options.data ?? { categories: [], cities: [] }}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingJob)}
        title="حذف آگهی کاری"
        confirmLabel="حذف قطعی"
        pendingLabel="در حال حذف…"
        isPending={deleteJob.isPending}
        error={deleteJob.error?.message}
        onConfirm={() => deleteJob.mutate(deletingJob!.id, { onSuccess: () => setDeletingJob(null) })}
        onClose={() => setDeletingJob(null)}
      >
        <p>
          آگهی «{deletingJob?.title}» برای همیشه حذف می‌شود و دیگر در سایت دیده نمی‌شود.
        </p>
        <p className="muted">لینک عمومی این آگهی دیگر باز نمی‌شود.</p>
      </ConfirmDialog>
    </div>
  )
}

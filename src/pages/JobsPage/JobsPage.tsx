import './JobsPage.css'
import { useMemo, useState } from 'react'
import Badge from '@/components/Badge/Badge'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import JobFormModal from '@/components/JobFormModal/JobFormModal'
import Modal from '@/components/Modal/Modal'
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
        description="افزودن، ویرایش و حذف آگهی‌های صفحه /jobs. همه ردیف‌ها از دیتابیس می‌آیند و هر تغییر همین‌جا در سایت دیده می‌شود."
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
          هیچ دسته شغلی فعالی نیست؛ ابتدا داده مرجع job_categories را بررسی کنید.
        </FormAlert>
      )}

      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault()
          resetToFirstPage()
        }}
      >
        <div className="toolbar">
          <div className="toolbar__grow">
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
          </div>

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

          <span className="job-count muted">{formatNumber(total)} آگهی</span>
        </div>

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
          <div className="table-wrap">
            <table className="table jobs-table">
              <thead>
                <tr>
                  <th>آگهی</th>
                  <th>دسته</th>
                  <th>شهر</th>
                  <th>نوع</th>
                  <th>وضعیت</th>
                  <th>انتشار</th>
                  <th>آخرین ویرایش</th>
                  <th />
                </tr>
              </thead>
              <tbody>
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
                            rel="noreferrer"
                          >
                            مشاهده در سایت ↗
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
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          offset={offset}
          size={size}
          total={total}
          onOffsetChange={setOffset}
          onSizeChange={setSize}
        />
      </form>

      <JobFormModal
        open={formOpen}
        item={editingJob}
        options={options.data ?? { categories: [], cities: [] }}
        onClose={() => setFormOpen(false)}
      />

      <Modal
        open={Boolean(deletingJob)}
        title="حذف آگهی کاری"
        onClose={() => setDeletingJob(null)}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setDeletingJob(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn btn--danger"
              disabled={deleteJob.isPending}
              onClick={() => deleteJob.mutate(deletingJob!.id, { onSuccess: () => setDeletingJob(null) })}
            >
              {deleteJob.isPending ? 'در حال حذف…' : 'حذف قطعی'}
            </button>
          </>
        }
      >
        <p>
          آگهی «{deletingJob?.title}» از دیتابیس حذف می‌شود و بلافاصله از /jobs برداشته می‌شود.
        </p>
        <p className="muted">لینک عمومی این آگهی از این پس ۴۰۴ برمی‌گرداند.</p>
        <FormAlert>{deleteJob.error?.message}</FormAlert>
      </Modal>
    </div>
  )
}

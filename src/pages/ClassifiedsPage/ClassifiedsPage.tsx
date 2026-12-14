import './ClassifiedsPage.css'
import { useMemo, useState } from 'react'
import Badge from '@/components/Badge/Badge'
import ClassifiedFormModal from '@/components/ClassifiedFormModal/ClassifiedFormModal'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import SelectField from '@/components/SelectField/SelectField'
import { env } from '@/config/env'
import {
  useAdminClassifieds,
  useClassifiedOptions,
  useDeleteClassified,
} from '@/hooks/useAdminClassifieds'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import type { BadgeTone } from '@/constants/ads'
import type { AdminClassified, AdminClassifiedFilters, ClassifiedStatus } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'

const STATUS_OPTIONS: Array<{ value: ClassifiedStatus; label: string }> = [
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'pending_review', label: 'در انتظار بازبینی' },
  { value: 'active', label: 'منتشرشده' },
  { value: 'paused', label: 'متوقف' },
  { value: 'expired', label: 'منقضی' },
  { value: 'rejected', label: 'ردشده' },
]

const STATUS_LABELS: Record<ClassifiedStatus, string> = {
  draft: 'پیش‌نویس',
  pending_review: 'در انتظار بازبینی',
  active: 'منتشرشده',
  paused: 'متوقف',
  expired: 'منقضی',
  rejected: 'ردشده',
}

const STATUS_TONE: Record<ClassifiedStatus, BadgeTone> = {
  draft: 'muted',
  pending_review: 'warning',
  active: 'success',
  paused: 'muted',
  expired: 'muted',
  rejected: 'danger',
}

/** همان قاعده‌ی `formatClassifiedPrice` در بک‌اند، برای ستون جدول. */
function priceLabel(item: AdminClassified): string {
  if (item.priceType === 'free') return 'رایگان'
  if (item.priceType === 'negotiable' || item.priceAmount === null) return 'توافقی'
  const suffix = item.priceType === 'per_month' ? ' در ماه' : ''
  return `${formatNumber(item.priceAmount)} ${item.currency}${suffix}`
}

/** فهرست همه آگهی‌های متفرقه؛ همان ردیف‌هایی که سایت از /api/classifieds می‌خواند. */
export default function ClassifiedsPage() {
  useDocumentTitle('آگهی‌های متفرقه')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const { offset, size, setOffset, setSize } = useListUrlState()

  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<AdminClassified | null>(null)
  const [deletingItem, setDeletingItem] = useState<AdminClassified | null>(null)

  const filters = useMemo<AdminClassifiedFilters>(
    () => ({
      q: debouncedSearch.trim() || undefined,
      category: categoryFilter || undefined,
      status: (statusFilter || undefined) as ClassifiedStatus | undefined,
      limit: size,
      offset,
    }),
    [debouncedSearch, categoryFilter, statusFilter, offset, size],
  )

  const classifieds = useAdminClassifieds(filters)
  const options = useClassifiedOptions()
  const deleteClassified = useDeleteClassified()

  const categories = options.data?.categories ?? []
  const total = classifieds.data?.total ?? 0
  const items = classifieds.data?.items ?? []

  const openCreate = () => {
    setEditingItem(null)
    setFormOpen(true)
  }

  const openEdit = (item: AdminClassified) => {
    setEditingItem(item)
    setFormOpen(true)
  }

  const resetToFirstPage = () => setOffset(0)

  const publicUrl = (item: AdminClassified) =>
    `${env.siteUrl.replace(/\/+$/, '')}/classifieds/${encodeURIComponent(item.slug)}`

  return (
    <div className="stack">
      <PageHeader
        title="آگهی‌های متفرقه"
        description="افزودن، ویرایش و حذف آگهی‌های صفحه /classifieds. همه ردیف‌ها از دیتابیس می‌آیند و هر تغییر همین‌جا در سایت دیده می‌شود."
        action={
          <button
            type="button"
            className="btn btn--primary"
            onClick={openCreate}
            disabled={!categories.length}
          >
            آگهی متفرقه جدید
          </button>
        }
      />

      {options.isError && (
        <FormAlert>دریافت دسته‌ها و شهرها ممکن نشد: {(options.error as Error).message}</FormAlert>
      )}

      {!options.isPending && !categories.length && (
        <FormAlert tone="info">
          هیچ دسته‌ای برای آگهی متفرقه فعال نیست؛ ابتدا داده مرجع classified_categories را بررسی
          کنید.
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
            <label className="field__label" htmlFor="classifieds-search">
              جست‌وجو
            </label>
            <input
              id="classifieds-search"
              className="field__control"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                resetToFirstPage()
              }}
              placeholder="عنوان، متن، نام تماس یا نشانی"
            />
          </div>

          <div className="classified-filter">
            <SelectField
              id="classifieds-filter-category"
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

          <div className="classified-filter">
            <SelectField
              id="classifieds-filter-status"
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

          <span className="classified-count muted">{formatNumber(total)} آگهی</span>
        </div>

        {classifieds.isPending && <PageLoader label="در حال دریافت آگهی‌های متفرقه…" />}

        {classifieds.isError && (
          <div className="classified-alert">
            <FormAlert>دریافت فهرست ممکن نشد: {(classifieds.error as Error).message}</FormAlert>
          </div>
        )}

        {!classifieds.isPending && items.length === 0 && (
          <EmptyState
            title="آگهی متفرقه‌ای با این فیلترها نیست"
            description="فیلترها را پاک کنید یا اولین آگهی متفرقه را بسازید."
            action={
              <button
                type="button"
                className="btn btn--primary"
                onClick={openCreate}
                disabled={!categories.length}
              >
                آگهی متفرقه جدید
              </button>
            }
          />
        )}

        {items.length > 0 && (
          <div className="table-wrap">
            <table className="table classifieds-table">
              <thead>
                <tr>
                  <th>آگهی</th>
                  <th>دسته</th>
                  <th>شهر</th>
                  <th>قیمت</th>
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
                        {item.contactName && (
                          <span className="classifieds-table__contact">{item.contactName}</span>
                        )}
                        {item.status === 'active' ? (
                          <a
                            className="classifieds-public-link"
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
                    <td className="nowrap">{priceLabel(item)}</td>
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
                          onClick={() => setDeletingItem(item)}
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

      <ClassifiedFormModal
        open={formOpen}
        item={editingItem}
        options={options.data ?? { categories: [], cities: [] }}
        onClose={() => setFormOpen(false)}
      />

      <Modal
        open={Boolean(deletingItem)}
        title="حذف آگهی متفرقه"
        onClose={() => setDeletingItem(null)}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setDeletingItem(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn btn--danger"
              disabled={deleteClassified.isPending}
              onClick={() => deleteClassified.mutate(deletingItem!.id, { onSuccess: () => setDeletingItem(null) })}
            >
              {deleteClassified.isPending ? 'در حال حذف…' : 'حذف قطعی'}
            </button>
          </>
        }
      >
        <p>
          آگهی «{deletingItem?.title}» از دیتابیس حذف می‌شود و بلافاصله از /classifieds برداشته
          می‌شود.
        </p>
        <p className="muted">لینک عمومی این آگهی از این پس ۴۰۴ برمی‌گرداند.</p>
        <FormAlert>{deleteClassified.error?.message}</FormAlert>
      </Modal>
    </div>
  )
}

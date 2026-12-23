import './ClassifiedsPage.css'
import { useMemo, useState } from 'react'
import Badge from '@/components/Badge/Badge'
import ClassifiedFormModal from '@/components/ClassifiedFormModal/ClassifiedFormModal'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import DataTable from '@/components/DataTable/DataTable'
import EmptyState from '@/components/EmptyState/EmptyState'
import FilterBar from '@/components/FilterBar/FilterBar'
import FormAlert from '@/components/FormAlert/FormAlert'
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
// ستون‌های جدول؛ بیرون از کامپوننت تا در هر رندر ساخته نشود.
const TABLE_COLUMNS = [
  { key: 'آگهی', label: 'آگهی' },
  { key: 'دسته', label: 'دسته' },
  { key: 'شهر', label: 'شهر' },
  { key: 'قیمت', label: 'قیمت' },
  { key: 'وضعیت', label: 'وضعیت' },
  { key: 'انتشار', label: 'انتشار' },
  { key: 'آخرین ویرایش', label: 'آخرین ویرایش' },
  { key: 'actions', label: '' },
]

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
        description="همهٔ آگهی‌های خرید و فروش، اجاره و خدمات سایت. هر تغییری که این‌جا بدهید بلافاصله در سایت دیده می‌شود."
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
          هنوز هیچ دسته‌ای برای آگهی متفرقه تعریف نشده، پس آگهی تازه نمی‌توان ساخت. به پشتیبان
          فنی خبر دهید (جدول classified_categories).
        </FormAlert>
      )}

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
            </>
          }
          trailing={
            <>
              <span className="classified-count muted">{formatNumber(total)} آگهی</span>
            </>
          }
        >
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
        </FilterBar>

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
          <DataTable columns={TABLE_COLUMNS} className="classifieds-table">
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
                      rel="noopener noreferrer"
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
          </DataTable>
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

      <ConfirmDialog
        open={Boolean(deletingItem)}
        title="حذف آگهی متفرقه"
        confirmLabel="حذف قطعی"
        pendingLabel="در حال حذف…"
        isPending={deleteClassified.isPending}
        error={deleteClassified.error?.message}
        onConfirm={() => deleteClassified.mutate(deletingItem!.id, { onSuccess: () => setDeletingItem(null) })}
        onClose={() => setDeletingItem(null)}
      >
        <p>
          آگهی «{deletingItem?.title}» برای همیشه حذف می‌شود و دیگر در سایت دیده نمی‌شود.
        </p>
        <p className="muted">لینک عمومی این آگهی دیگر باز نمی‌شود.</p>
      </ConfirmDialog>
    </div>
  )
}

import './BusinessesPage.css'
import { useMemo, useState } from 'react'
import Badge from '@/components/Badge/Badge'
import BusinessFormModal from '@/components/BusinessFormModal/BusinessFormModal'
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
  useAdminBusinesses,
  useBusinessOptions,
  useDeleteBusiness,
  useSetBusinessPublished,
} from '@/hooks/useAdminBusinesses'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import type { AdminBusiness, AdminBusinessFilters, BusinessState } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'
import { safeMediaSrc } from '@/utils/safeUrl'


const STATE_OPTIONS = [
  { value: 'published', label: 'منتشرشده' },
  { value: 'draft', label: 'پیش‌نویس' },
]

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}

/** فهرست همه پروفایل‌ها؛ همان ردیف‌هایی که سایت از /api/businesses می‌خواند. */
// ستون‌های جدول؛ بیرون از کامپوننت تا در هر رندر ساخته نشود.
const TABLE_COLUMNS = [
  { key: 'کسب‌وکار', label: 'کسب‌وکار' },
  { key: 'دسته', label: 'دسته' },
  { key: 'شهر', label: 'شهر' },
  { key: 'وضعیت', label: 'وضعیت' },
  { key: 'آخرین ویرایش', label: 'آخرین ویرایش' },
  { key: 'actions', label: '' },
]

export default function BusinessesPage() {
  useDocumentTitle('کسب‌وکارها')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [stateFilter, setStateFilter] = useState('')
  const { offset, size, setOffset, setSize } = useListUrlState()

  const [formOpen, setFormOpen] = useState(false)
  const [editingBusiness, setEditingBusiness] = useState<AdminBusiness | null>(null)
  const [deletingBusiness, setDeletingBusiness] = useState<AdminBusiness | null>(null)

  const filters = useMemo<AdminBusinessFilters>(
    () => ({
      q: debouncedSearch.trim() || undefined,
      category: categoryFilter || undefined,
      state: (stateFilter || undefined) as BusinessState | undefined,
      limit: size,
      offset,
    }),
    [debouncedSearch, categoryFilter, stateFilter, offset, size],
  )

  const businesses = useAdminBusinesses(filters)
  const options = useBusinessOptions()
  const setPublished = useSetBusinessPublished()
  const deleteBusiness = useDeleteBusiness()

  const categories = options.data?.categories ?? []
  const total = businesses.data?.total ?? 0
  const items = businesses.data?.items ?? []

  const openCreate = () => {
    setEditingBusiness(null)
    setFormOpen(true)
  }

  const openEdit = (business: AdminBusiness) => {
    setEditingBusiness(business)
    setFormOpen(true)
  }

  const resetToFirstPage = () => setOffset(0)

  const publicUrl = (business: AdminBusiness) =>
    `${env.siteUrl.replace(/\/+$/, '')}/businesses/${encodeURIComponent(business.slug)}`

  return (
    <div className="stack">
      <PageHeader
        title="کسب‌وکارها"
        description="راهنمای کسب‌وکارهای ایرانی در سوئد. هر تغییری که این‌جا بدهید بلافاصله در صفحهٔ کسب‌وکارها و پروفایل همان کسب‌وکار دیده می‌شود."
        action={
          <button
            type="button"
            className="btn btn--primary"
            onClick={openCreate}
            disabled={!categories.length}
          >
            کسب‌وکار جدید
          </button>
        }
      />

      {options.isError && (
        <FormAlert>دریافت دسته‌ها و شهرها ممکن نشد: {(options.error as Error).message}</FormAlert>
      )}

      {!options.isPending && !categories.length && (
        <FormAlert tone="info">
          هنوز هیچ دستهٔ کسب‌وکاری تعریف نشده، پس پروفایل تازه نمی‌توان ساخت. به پشتیبان فنی خبر دهید (جدول business_categories).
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
              <div className="businesses-filter">
                <SelectField
                  id="businesses-filter-category"
                  label="دسته"
                  value={categoryFilter}
                  onChange={(event) => {
                    setCategoryFilter(event.target.value)
                    resetToFirstPage()
                  }}
                  options={categories.map((category) => ({
                    value: category.slug,
                    label: category.name,
                  }))}
                  placeholder="همه دسته‌ها"
                />
              </div>

              <div className="businesses-filter">
                <SelectField
                  id="businesses-filter-state"
                  label="وضعیت"
                  value={stateFilter}
                  onChange={(event) => {
                    setStateFilter(event.target.value)
                    resetToFirstPage()
                  }}
                  options={STATE_OPTIONS}
                  placeholder="همه وضعیت‌ها"
                />
              </div>
            </>
          }
          trailing={
            <>
              <span className="businesses-count muted">{formatNumber(total)} کسب‌وکار</span>
            </>
          }
        >
            <label className="field__label" htmlFor="businesses-search">
              جست‌وجو
            </label>
            <input
              id="businesses-search"
              className="field__control"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                resetToFirstPage()
              }}
              placeholder="نام، نشانی یا معرفی کوتاه"
            />
        </FilterBar>

        {businesses.isPending && <PageLoader label="در حال دریافت کسب‌وکارها…" />}

        {businesses.isError && (
          <div className="businesses-alert">
            <FormAlert>دریافت فهرست ممکن نشد: {(businesses.error as Error).message}</FormAlert>
          </div>
        )}

        {setPublished.error && (
          <div className="businesses-alert">
            <FormAlert>تغییر وضعیت انتشار ممکن نشد: {setPublished.error.message}</FormAlert>
          </div>
        )}

        {!businesses.isPending && items.length === 0 && (
          <EmptyState
            title="کسب‌وکاری با این فیلترها نیست"
            description="فیلترها را پاک کنید یا اولین پروفایل را بسازید."
            action={
              <button
                type="button"
                className="btn btn--primary"
                onClick={openCreate}
                disabled={!categories.length}
              >
                کسب‌وکار جدید
              </button>
            }
          />
        )}

        {items.length > 0 && (
          <DataTable columns={TABLE_COLUMNS} className="businesses-table">
                {items.map((business) => (
            <tr key={business.id}>
              <td>
                <div className="businesses-identity">
                  {safeMediaSrc(business.logoUrl) ? (
                    <img
                      className="businesses-identity__logo"
                      src={safeMediaSrc(business.logoUrl)!}
                      alt=""
                      width={40}
                      height={40}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="businesses-identity__avatar" aria-hidden="true">
                      {initials(business.name)}
                    </span>
                  )}
                  <div className="table__cell-main">
                    <span className="table__title">{business.name}</span>
                    <span className="table__meta mono">/{business.slug}</span>
                    {business.isPublished ? (
                      <a
                        className="businesses-public-link"
                        href={publicUrl(business)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        مشاهده در سایت ↗
                      </a>
                    ) : (
                      <span className="table__meta">در سایت منتشر نشده</span>
                    )}
                  </div>
                </div>
              </td>
              <td>{business.categoryLabel || '—'}</td>
              <td>{business.cityLabel || '—'}</td>
              <td>
                <Badge tone={business.isPublished ? 'success' : 'muted'}>
                  {business.isPublished ? 'منتشرشده' : 'پیش‌نویس'}
                </Badge>
              </td>
              <td className="nowrap table__meta">{formatDateTime(business.updatedAt)}</td>
              <td>
                <div className="table__actions">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => openEdit(business)}
                  >
                    ویرایش
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() =>
                      setPublished.mutate({
                        id: business.id,
                        isPublished: !business.isPublished,
                      })
                    }
                    disabled={setPublished.isPending}
                  >
                    {business.isPublished ? 'لغو انتشار' : 'انتشار'}
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => setDeletingBusiness(business)}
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

      <BusinessFormModal
        open={formOpen}
        business={editingBusiness}
        options={options.data ?? { categories: [], cities: [] }}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingBusiness)}
        title="حذف کسب‌وکار"
        confirmLabel="حذف قطعی"
        pendingLabel="در حال حذف…"
        isPending={deleteBusiness.isPending}
        error={deleteBusiness.error?.message}
        onConfirm={() => deleteBusiness.mutate(deletingBusiness!.id, { onSuccess: () => setDeletingBusiness(null) })}
        onClose={() => setDeletingBusiness(null)}
      >
        <p>
          پروفایل «{deletingBusiness?.name}» برای همیشه حذف می‌شود و دیگر در سایت دیده نمی‌شود.
        </p>
        <p className="muted">پروفایل عمومی این کسب‌وکار دیگر باز نمی‌شود.</p>
      </ConfirmDialog>
    </div>
  )
}

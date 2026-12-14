import './NewsPage.css'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Badge from '@/components/Badge/Badge'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import NewsFormModal from '@/components/NewsFormModal/NewsFormModal'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import SelectField from '@/components/SelectField/SelectField'
import { env } from '@/config/env'
import { useAdminNews, useDeleteNews, useNewsOptions } from '@/hooks/useAdminNews'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import type { BadgeTone } from '@/constants/ads'
import type { AdminNews, AdminNewsFilters, NewsStatus } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'

const STATUS_OPTIONS: Array<{ value: NewsStatus; label: string }> = [
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'published', label: 'منتشرشده' },
  { value: 'archived', label: 'آرشیو' },
]

const STATUS_LABELS: Record<NewsStatus, string> = {
  draft: 'پیش‌نویس',
  published: 'منتشرشده',
  archived: 'آرشیو',
}

const STATUS_TONE: Record<NewsStatus, BadgeTone> = {
  draft: 'muted',
  published: 'success',
  archived: 'muted',
}

/** فهرست همه اخبار؛ همان ردیف‌هایی که سایت از /api/news می‌خواند. */
export default function NewsPage() {
  useDocumentTitle('اخبار')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  // فیلتر ترجمه در URL می‌نشیند تا لینک داشبورد («خبرهای بدون ترجمه») مستقیم
  // همین نمای تحریریه را باز کند و رفرش/اشتراک لینک هم همان فیلتر را نگه دارد.
  const [searchParams, setSearchParams] = useSearchParams()
  const swedishParam = searchParams.get('swedish')
  const swedishFilter: '' | 'yes' | 'no' =
    swedishParam === 'yes' || swedishParam === 'no' ? swedishParam : ''
  const setSwedishFilter = (value: '' | 'yes' | 'no') => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set('swedish', value)
    else next.delete('swedish')
    // تغییر فیلتر یعنی صفحهٔ اول؛ شمارهٔ صفحهٔ قبلی روی نتیجهٔ جدید معنا ندارد.
    next.delete('page')
    setSearchParams(next)
  }
  const { offset, size, setOffset, setSize } = useListUrlState()

  const [formOpen, setFormOpen] = useState(false)
  const [editingNews, setEditingNews] = useState<AdminNews | null>(null)
  const [deletingNews, setDeletingNews] = useState<AdminNews | null>(null)

  const filters = useMemo<AdminNewsFilters>(
    () => ({
      q: debouncedSearch.trim() || undefined,
      category: categoryFilter || undefined,
      status: (statusFilter || undefined) as NewsStatus | undefined,
      swedish: swedishFilter || undefined,
      limit: size,
      offset,
    }),
    [debouncedSearch, categoryFilter, statusFilter, swedishFilter, offset, size],
  )

  const news = useAdminNews(filters)
  const options = useNewsOptions()
  const deleteNews = useDeleteNews()

  const categories = options.data?.categories ?? []
  const total = news.data?.total ?? 0
  const items = news.data?.items ?? []

  const openCreate = () => {
    setEditingNews(null)
    setFormOpen(true)
  }

  const openEdit = (item: AdminNews) => {
    setEditingNews(item)
    setFormOpen(true)
  }

  const resetToFirstPage = () => setOffset(0)

  /** همان قاعدهٔ سرور/نقشهٔ سایت: تیتر، خلاصه و متن سوئدی بعد از trim پر باشند. */
  const hasSwedish = (item: AdminNews) =>
    Boolean(item.titleSv?.trim() && item.excerptSv?.trim() && item.bodySv?.trim())

  const publicUrl = (item: AdminNews) =>
    `${env.siteUrl.replace(/\/+$/, '')}/news/${encodeURIComponent(item.slug)}`

  return (
    <div className="stack">
      <PageHeader
        title="اخبار"
        description="افزودن، ویرایش و حذف خبرهای صفحه /news. همه ردیف‌ها از دیتابیس می‌آیند و هر تغییر همین‌جا در سایت دیده می‌شود."
        action={
          <button
            type="button"
            className="btn btn--primary"
            onClick={openCreate}
            disabled={!categories.length}
          >
            خبر جدید
          </button>
        }
      />

      {options.isError && (
        <FormAlert>دریافت دسته‌ها و منابع ممکن نشد: {(options.error as Error).message}</FormAlert>
      )}

      {!options.isPending && !categories.length && (
        <FormAlert tone="info">
          هیچ دسته خبری فعال نیست؛ ابتدا داده مرجع news_categories را بررسی کنید.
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
            <label className="field__label" htmlFor="news-search">
              جست‌وجو
            </label>
            <input
              id="news-search"
              className="field__control"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                resetToFirstPage()
              }}
              placeholder="عنوان، خلاصه یا نشانی"
            />
          </div>

          <div className="news-filter">
            <SelectField
              id="news-filter-category"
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

          <div className="news-filter">
            <SelectField
              id="news-filter-status"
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

          <div className="news-filter">
            <SelectField
              id="news-filter-swedish"
              label="نسخهٔ سوئدی"
              value={swedishFilter}
              onChange={(event) => setSwedishFilter(event.target.value as '' | 'yes' | 'no')}
              options={[
                { value: 'no', label: 'بدون ترجمه' },
                { value: 'yes', label: 'دارد' },
              ]}
              placeholder="همه"
            />
          </div>

          <span className="news-count muted">{formatNumber(total)} خبر</span>
        </div>

        {news.isPending && <PageLoader label="در حال دریافت اخبار…" />}

        {news.isError && (
          <div className="news-alert">
            <FormAlert>دریافت فهرست ممکن نشد: {(news.error as Error).message}</FormAlert>
          </div>
        )}

        {!news.isPending && items.length === 0 && (
          <EmptyState
            title="خبری با این فیلترها نیست"
            description="فیلترها را پاک کنید یا اولین خبر را بسازید."
            action={
              <button
                type="button"
                className="btn btn--primary"
                onClick={openCreate}
                disabled={!categories.length}
              >
                خبر جدید
              </button>
            }
          />
        )}

        {items.length > 0 && (
          <div className="table-wrap">
            <table className="table news-table">
              <thead>
                <tr>
                  <th>خبر</th>
                  <th>دسته</th>
                  <th>منبع</th>
                  <th>سوئدی</th>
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
                        {item.summary && <span className="news-table__summary">{item.summary}</span>}
                        {item.status === 'published' ? (
                          <a
                            className="news-public-link"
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
                    <td>{item.sourceLabel || '—'}</td>
                    <td>
                      {hasSwedish(item) ? (
                        <Badge tone="success">دارد</Badge>
                      ) : (
                        <Badge tone="muted">ندارد</Badge>
                      )}
                    </td>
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
                          onClick={() => setDeletingNews(item)}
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

      <NewsFormModal
        open={formOpen}
        item={editingNews}
        options={options.data ?? { categories: [], sources: [] }}
        onClose={() => setFormOpen(false)}
      />

      <Modal
        open={Boolean(deletingNews)}
        title="حذف خبر"
        onClose={() => setDeletingNews(null)}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setDeletingNews(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn btn--danger"
              disabled={deleteNews.isPending}
              onClick={() => deleteNews.mutate(deletingNews!.id, { onSuccess: () => setDeletingNews(null) })}
            >
              {deleteNews.isPending ? 'در حال حذف…' : 'حذف قطعی'}
            </button>
          </>
        }
      >
        <p>
          خبر «{deletingNews?.title}» از دیتابیس حذف می‌شود و بلافاصله از /news برداشته می‌شود.
        </p>
        <p className="muted">لینک عمومی این خبر از این پس ۴۰۴ برمی‌گرداند.</p>
        <FormAlert>{deleteNews.error?.message}</FormAlert>
      </Modal>
    </div>
  )
}

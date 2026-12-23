import './NewsReviewPage.css'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '@/components/Badge/Badge'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import NewsFormModal from '@/components/NewsFormModal/NewsFormModal'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { ROUTES } from '@/config/routes'
import { useAdminNews, useApproveNews, useNewsOptions, useRejectNews } from '@/hooks/useAdminNews'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import type { AdminNews, AdminNewsFilters } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'
import { safeHttpUrl, safeMediaSrc } from '@/utils/safeUrl'

type QueueView = 'pending' | 'rejected'

const VIEW_OPTIONS: Array<{ value: QueueView; label: string }> = [
  { value: 'pending', label: 'در انتظار بازبینی' },
  { value: 'rejected', label: 'ردشده' },
]

const LANGUAGE_LABELS: Record<string, string> = {
  sv: 'سوئدی',
  en: 'انگلیسی',
  de: 'آلمانی',
  fr: 'فرانسوی',
  ar: 'عربی',
  fa: 'فارسی',
}

/** نام زبان اصل خبر؛ کد ناشناخته همان‌طور نشان داده می‌شود. */
function languageLabel(code: string | null | undefined): string {
  if (!code) return '—'
  return LANGUAGE_LABELS[code] ?? code.toUpperCase()
}

/**
 * صف بازبینی خبرهای ابزار خودکار: مدیر ترجمه را می‌خواند، اگر لازم بود ویرایش
 * می‌کند و بعد منتشر یا با دلیل رد می‌کند. هیچ خبر خودکاری بدون این مرحله در
 * سایت دیده نمی‌شود (مگر ابزار «انتشار خودکار» داشته باشد).
 */
export default function NewsReviewPage() {
  useDocumentTitle('خبرهای خودکار')

  const [view, setView] = useState<QueueView>('pending')
  const { offset, size, setOffset, setSize } = useListUrlState()
  const [editing, setEditing] = useState<AdminNews | null>(null)
  const [rejecting, setRejecting] = useState<AdminNews | null>(null)
  const [reason, setReason] = useState('')
  const [approvingId, setApprovingId] = useState<string | null>(null)

  const filters = useMemo<AdminNewsFilters>(() => ({ status: view, limit: size, offset }), [view, size, offset])
  const news = useAdminNews(filters)
  const options = useNewsOptions()
  const approve = useApproveNews()
  const reject = useRejectNews()

  const items = news.data?.items ?? []
  const total = news.data?.total ?? 0

  const runApprove = (item: AdminNews, withPush = false) => {
    setApprovingId(item.id)
    approve.mutate(
      withPush ? { id: item.id, sendPush: true, pushScope: 'category' } : item.id,
      { onSettled: () => setApprovingId(null) },
    )
  }

  const closeReject = () => {
    setRejecting(null)
    setReason('')
    reject.reset()
  }

  return (
    <div className="stack">
      <PageHeader
        title="خبرهای خودکار"
        description="خبرهایی که ابزار خودکار از سایت‌های دیگر گرفته و ترجمه کرده است. تا شما تأیید نکنید، در سایت دیده نمی‌شوند."
        action={
          <Link className="btn btn--ghost" to={ROUTES.ingestClients}>
            کلیدهای ابزار
          </Link>
        }
      />

      <div className="panel panel__body">
        <div className="review-filter">
          <SelectField
            id="review-view"
            label="نمایش"
            value={view}
            onChange={(event) => {
              setView(event.target.value as QueueView)
              setOffset(0)
            }}
            options={VIEW_OPTIONS}
          />
        </div>
        <p className="muted">{formatNumber(total)} خبر</p>
      </div>

      {approve.error && <FormAlert>تأیید ممکن نشد: {approve.error.message}</FormAlert>}
      {news.isError && <FormAlert>دریافت صف ممکن نشد: {(news.error as Error).message}</FormAlert>}
      {news.isPending && <PageLoader label="در حال دریافت خبرها…" />}

      {!news.isPending && !news.isError && items.length === 0 && (
        <div className="panel">
          <EmptyState
            title={view === 'pending' ? 'خبری منتظر بازبینی نیست' : 'خبر ردشده‌ای نیست'}
            description={
              view === 'pending'
                ? 'وقتی ابزار خودکار خبر تازه بفرستد، همین‌جا نشان داده می‌شود.'
                : 'خبرهایی که رد کنید با دلیلشان این‌جا می‌مانند.'
            }
          />
        </div>
      )}

      {items.length > 0 && (
        <ul className="review-list" aria-label="صف خبرهای خودکار">
          {items.map((item) => (
            <li key={item.id} className="panel review-card">
              <div className="review-card__main">
                <span className="review-card__title">{item.title}</span>
                <div className="review-card__meta">
                  <Badge tone={item.status === 'rejected' ? 'danger' : 'warning'}>
                    {item.status === 'rejected' ? 'ردشده' : 'در انتظار بازبینی'}
                  </Badge>
                  <span>{item.categoryLabel}</span>
                  <span>منبع: {item.ingest?.sourceName || item.sourceLabel || '—'}</span>
                  <span>زبان اصلی: {languageLabel(item.ingest?.originalLanguage)}</span>
                  {item.ingest?.clientName && <span>ابزار: {item.ingest.clientName}</span>}
                  <span>دریافت: {formatDateTime(item.createdAt)}</span>
                </div>
                {item.ingest?.originalTitle && (
                  <p className="review-card__original" dir="auto">
                    تیتر اصلی: {item.ingest.originalTitle}
                  </p>
                )}
                {item.summary && <p className="review-card__summary">{item.summary}</p>}
                {item.reviewNote && <p className="review-card__note">دلیل رد: {item.reviewNote}</p>}
                {safeHttpUrl(item.sourceUrl) && (
                  <a
                    className="review-card__source"
                    href={safeHttpUrl(item.sourceUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    خبر اصلی در سایت منبع ↗
                  </a>
                )}
                <div className="review-card__actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={approvingId === item.id}
                    onClick={() => runApprove(item)}
                  >
                    {approvingId === item.id ? 'در حال انتشار…' : 'تأیید و انتشار'}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={approvingId === item.id}
                    onClick={() => runApprove(item, true)}
                  >
                    انتشار + پوش
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditing(item)}>
                    ویرایش
                  </button>
                  {item.status === 'pending' && (
                    <button type="button" className="btn btn--danger btn--sm" onClick={() => setRejecting(item)}>
                      رد
                    </button>
                  )}
                </div>
              </div>
              {safeMediaSrc(item.coverImageUrl) && (
                <img
                  className="review-card__cover"
                  src={safeMediaSrc(item.coverImageUrl)!}
                  alt={item.imageAlt ?? ''}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              )}
            </li>
          ))}
        </ul>
      )}

      <Pagination offset={offset} size={size} total={total} onOffsetChange={setOffset} onSizeChange={setSize} />

      <NewsFormModal
        open={Boolean(editing)}
        item={editing}
        options={options.data ?? { categories: [], sources: [] }}
        onClose={() => setEditing(null)}
      />

      <Modal
        open={Boolean(rejecting)}
        title="رد خبر"
        description="دلیل رد برای ابزار فرستنده هم فرستاده می‌شود."
        onClose={closeReject}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={closeReject}>
              انصراف
            </button>
            <button
              type="button"
              className="btn btn--danger"
              disabled={reject.isPending || reason.trim().length < 3}
              onClick={() =>
                reject.mutate({ id: rejecting!.id, reason: reason.trim() }, { onSuccess: closeReject })
              }
            >
              {reject.isPending ? 'در حال ثبت…' : 'رد خبر'}
            </button>
          </>
        }
      >
        <p>«{rejecting?.title}»</p>
        <TextareaField
          id="review-reject-reason"
          label="دلیل رد"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          required
          hint="مثلاً: ترجمه ناقص است، خبر تکراری است، به جامعهٔ ما مربوط نیست."
        />
        <FormAlert>{reject.error?.message}</FormAlert>
      </Modal>
    </div>
  )
}

import './OutboxPage.css'
import { useMemo, useState } from 'react'
import Badge from '@/components/Badge/Badge'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import SelectField from '@/components/SelectField/SelectField'
import {
  OUTBOX_STATUS_LABELS,
  OUTBOX_STATUS_TONES,
  OUTBOX_STATUSES,
  OUTBOX_TEMPLATE_OPTIONS,
  outboxTemplateLabel,
} from '@/constants/notifications'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import { useOutbox, useRetryOutboxNotification } from '@/hooks/useOutbox'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { OutboxNotification, OutboxRetryResult, OutboxStatus } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'

// صف اعلان‌ها فقط خواندنی است به‌جز «ارسال دوباره»ی ردیف‌های ناموفق/ردشده.
// payload از سرور نمی‌آید (توکن یک‌بارمصرف دارد)، پس صفحه فقط گیرنده/قالب/وضعیت
// و آخرین خطای ماسک‌شده را نشان می‌دهد.

const STATUS_OPTIONS = OUTBOX_STATUSES.map((status) => ({
  value: status,
  label: OUTBOX_STATUS_LABELS[status],
}))

/** سنِ قدیمی‌ترین ردیف به متن کوتاه فارسی؛ null یعنی ردیفی در آن وضعیت نیست. */
function ageLabel(seconds: number | null): string {
  if (seconds === null) return '—'
  if (seconds < 60) return 'کمتر از یک دقیقه'
  if (seconds < 3600) return `${formatNumber(Math.floor(seconds / 60))} دقیقه`
  if (seconds < 86_400) return `${formatNumber(Math.floor(seconds / 3600))} ساعت`
  return `${formatNumber(Math.floor(seconds / 86_400))} روز`
}

function retryResultMessage(result: OutboxRetryResult): string {
  const label = outboxTemplateLabel(result.item.template)
  const testTransport = result.delivery.transport !== 'resend'
  if (result.item.status === 'sent') {
    return testTransport
      ? `«${label}» با transport آزمایشی «${result.delivery.transport}» علامت ارسال‌شده خورد؛ ایمیل واقعی ارسال نشد.`
      : `«${label}» به ${result.item.recipient} ارسال شد.`
  }
  if (result.item.status === 'queued') {
    return `ارسال دوباره انجام نشد؛ ردیف «${label}» دوباره در صف است (تلاش ${formatNumber(
      result.item.attempts,
    )} از ${formatNumber(result.delivery.maxAttempts)}).`
  }
  return `وضعیت ردیف «${label}»: ${OUTBOX_STATUS_LABELS[result.item.status]}.`
}

export default function OutboxPage() {
  useDocumentTitle('صندوق اعلان‌ها')

  const [statusFilter, setStatusFilter] = useState<OutboxStatus | ''>('')
  const [templateFilter, setTemplateFilter] = useState('')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  // ۲۰ یکی از PAGE_SIZES است؛ عددی بیرون از فهرست، انتخاب‌گر را با داده ناهماهنگ می‌کرد.
  const { limit, offset, setSize, setOffset, resetPaging } = useListUrlState('', 20)

  const [retrying, setRetrying] = useState<OutboxNotification | null>(null)
  const [notice, setNotice] = useState('')

  const filters = useMemo(
    () => ({
      status: statusFilter || undefined,
      template: templateFilter || undefined,
      q: debouncedSearch.trim() || undefined,
      limit,
      offset,
    }),
    [statusFilter, templateFilter, debouncedSearch, limit, offset],
  )

  const outbox = useOutbox(filters)
  const retry = useRetryOutboxNotification()

  const items = outbox.data?.items ?? []
  const summary = outbox.data?.summary
  const delivery = outbox.data?.delivery
  const total = outbox.data?.total ?? 0

  const openRetry = (item: OutboxNotification) => {
    retry.reset()
    setNotice('')
    setRetrying(item)
  }

  const submitRetry = () => {
    retry.mutate(retrying!.id, {
      onSuccess: (result) => {
        setRetrying(null)
        setNotice(retryResultMessage(result))
      },
    })
  }

  return (
    <div className="stack">
      <PageHeader
        title="صندوق اعلان‌ها"
        description="ایمیل‌هایی که پنل برای آگهی‌دهندگان، گزارش‌دهندگان و هشدارهای جست‌وجو در صف می‌گذارد. ارسال با transport سرور انجام می‌شود و تلاش‌های ناموفق با backoff تکرار می‌شوند؛ ردیف ناموفق یا ردشده را می‌توانید دستی دوباره بفرستید."
      />

      {delivery && delivery.transport !== 'resend' && (
        <FormAlert tone="info">
          transport فعلی «{delivery.transport}» است و ایمیل واقعی ارسال نمی‌شود (برای ارسال
          واقعی سرور باید با OUTBOX_TRANSPORT=resend و کلید Resend اجرا شود). ردیف‌ها فقط
          برای پیگیری و آزمون دیده می‌شوند.
        </FormAlert>
      )}

      {/* div نه form: خود Pagination یک <form> برای «پرش به صفحه» دارد و form تودرتو HTML نامعتبر است. فیلترها با onChange خودشان صفحه را صفر می‌کنند. */}
      <div className="panel">
        <div className="toolbar">
          <div className="toolbar__grow">
            <label className="field__label" htmlFor="outbox-search">
              جست‌وجو
            </label>
            <input
              id="outbox-search"
              className="field__control"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                resetPaging()
              }}
              placeholder="ایمیل گیرنده"
            />
          </div>
          <div className="outbox-filter">
            <SelectField
              id="outbox-status"
              label="وضعیت"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as OutboxStatus | '')
                resetPaging()
              }}
              options={STATUS_OPTIONS}
              placeholder="همه وضعیت‌ها"
            />
          </div>
          <div className="outbox-filter">
            <SelectField
              id="outbox-template"
              label="قالب"
              value={templateFilter}
              onChange={(event) => {
                setTemplateFilter(event.target.value)
                resetPaging()
              }}
              options={OUTBOX_TEMPLATE_OPTIONS}
              placeholder="همه قالب‌ها"
            />
          </div>
        </div>

        {notice && (
          <div className="outbox-notice">
            <FormAlert tone="info">{notice}</FormAlert>
          </div>
        )}

        {outbox.isPending && <PageLoader label="در حال دریافت صف اعلان‌ها…" />}
        {outbox.isError && (
          <FormAlert>دریافت صف اعلان‌ها ممکن نشد: {(outbox.error as Error).message}</FormAlert>
        )}
        {!outbox.isPending && !outbox.isError && items.length === 0 && (
          <EmptyState
            title="اعلانی با این فیلترها نیست"
            description="با تأیید یا رد درخواست‌های تبلیغ و آگهی، ردیف تازه در همین صف ساخته می‌شود."
          />
        )}

        {items.length > 0 && (
          <>
            <div className="panel__head">
              <div>
                <h2 className="panel__title">اعلان‌های این صفحه</h2>
                <p className="panel__hint">
                  {formatNumber(items.length)} ردیف در این صفحه · در صف:{' '}
                  {formatNumber(summary?.counts.queued ?? 0)} · ناموفق:{' '}
                  {formatNumber(summary?.counts.failed ?? 0)} · ارسال‌شده:{' '}
                  {formatNumber(summary?.counts.sent ?? 0)}
                  {` · قدیمی‌ترین در صف: ${ageLabel(summary?.oldestQueuedSeconds ?? null)}`}
                  {` · قدیمی‌ترین ناموفق: ${ageLabel(summary?.oldestFailedSeconds ?? null)}`}
                </p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="table outbox-table">
                <thead>
                  <tr>
                    <th>زمان</th>
                    <th>گیرنده</th>
                    <th>قالب</th>
                    <th>وضعیت</th>
                    <th>تلاش</th>
                    <th>آخرین خطا</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const retryable = item.status === 'failed' || item.status === 'skipped'
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="table__cell-main">
                            <span>{formatDateTime(item.createdAt)}</span>
                            {item.sentAt && (
                              <span className="table__meta">
                                ارسال: {formatDateTime(item.sentAt)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className="outbox-recipient" dir="ltr">
                            {item.recipient}
                          </span>
                        </td>
                        <td className="outbox-template">
                          <div className="table__cell-main">
                            <span>{outboxTemplateLabel(item.template)}</span>
                            {outboxTemplateLabel(item.template) !== item.template && (
                              <span className="table__meta">
                                <code dir="ltr">{item.template}</code>
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="table__cell-main">
                            <Badge tone={OUTBOX_STATUS_TONES[item.status]}>
                              {OUTBOX_STATUS_LABELS[item.status]}
                            </Badge>
                            {item.status === 'queued' && item.nextAttemptAt && (
                              <span className="table__meta">
                                تلاش بعدی: {formatDateTime(item.nextAttemptAt)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="outbox-attempts">{formatNumber(item.attempts)}</td>
                        <td>
                          <span className="outbox-error" title={item.lastError ?? undefined}>
                            {item.lastError ?? '—'}
                          </span>
                        </td>
                        <td>
                          <div className="table__actions">
                            {retryable ? (
                              <button
                                type="button"
                                className="btn btn--ghost btn--sm"
                                onClick={() => openRetry(item)}
                              >
                                ارسال دوباره
                              </button>
                            ) : (
                              <span className="table__meta">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <Pagination
          offset={offset}
          size={limit}
          total={total}
          onOffsetChange={setOffset}
          onSizeChange={setSize}
        />
      </div>

      <Modal
        open={Boolean(retrying)}
        title="ارسال دوبارهٔ اعلان"
        onClose={() => (retry.isPending ? null : setRetrying(null))}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setRetrying(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={submitRetry}
              disabled={retry.isPending}
            >
              {retry.isPending ? 'در حال ارسال…' : 'ارسال دوباره'}
            </button>
          </>
        }
      >
        {retrying && (
          <div className="stack">
            <FormAlert>{retry.error?.message}</FormAlert>
            <p>
              «{outboxTemplateLabel(retrying.template)}» دوباره برای{' '}
              <span dir="ltr">{retrying.recipient}</span> فرستاده می‌شود و بودجهٔ تلاش از نو
              شروع می‌شود. این اقدام در تاریخچهٔ تغییرات ثبت می‌شود.
            </p>
            {retrying.lastError && (
              <p className="muted">آخرین خطا: {retrying.lastError}</p>
            )}
            {delivery && delivery.transport !== 'resend' && (
              <FormAlert tone="info">
                transport فعلی «{delivery.transport}» است؛ ردیف «ارسال‌شده» می‌شود ولی ایمیل واقعی
                به کاربر نمی‌رود.
              </FormAlert>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

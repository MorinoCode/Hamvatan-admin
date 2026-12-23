import './PushPage.css'
import { useMemo, useState, type FormEvent } from 'react'
import Badge from '@/components/Badge/Badge'
import DataTable from '@/components/DataTable/DataTable'
import EmptyState from '@/components/EmptyState/EmptyState'
import FilterBar from '@/components/FilterBar/FilterBar'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import SelectField from '@/components/SelectField/SelectField'
import StepUpPrompt from '@/components/StepUpPrompt/StepUpPrompt'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import { usePushEvents, usePushOverview, useSendPushBroadcast } from '@/hooks/useAdminPush'
import type { BadgeTone } from '@/constants/ads'
import type { ApiError } from '@/services/apiClient'
import type { PushChannel, PushEvent } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'

const CHANNEL_LABELS: Record<PushChannel, string> = {
  all: 'همه بخش‌ها',
  news: 'اخبار',
  job: 'آگهی‌های کاری',
  classified: 'آگهی‌های متفرقه',
}

const STATUS_LABELS: Record<PushEvent['status'], string> = {
  queued: 'در صف',
  processing: 'در حال ارسال',
  completed: 'ارسال‌شده',
  failed: 'ناموفق',
  skipped: 'ردشده',
}

const STATUS_TONE: Record<PushEvent['status'], BadgeTone> = {
  queued: 'info',
  processing: 'warning',
  completed: 'success',
  failed: 'danger',
  skipped: 'muted',
}

const CHANNEL_OPTIONS: Array<{ value: PushChannel; label: string }> = [
  { value: 'news', label: 'اخبار' },
  { value: 'job', label: 'آگهی‌های کاری' },
  { value: 'classified', label: 'آگهی‌های متفرقه' },
  { value: 'all', label: 'همه مشترکان' },
]

const TABLE_COLUMNS = [
  { key: 'title', label: 'عنوان و مسیر' },
  { key: 'channel', label: 'بخش' },
  { key: 'status', label: 'وضعیت' },
  { key: 'counts', label: 'موفق / خطا' },
  { key: 'time', label: 'زمان ثبت' },
]

export default function PushPage() {
  useDocumentTitle('پوش نوتیفیکیشن')

  const { offset, size, setOffset, setSize } = useListUrlState()
  const [channelFilter, setChannelFilter] = useState<PushChannel | ''>('')

  const [modalOpen, setModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [channel, setChannel] = useState<PushChannel>('news')
  const [targetUrl, setTargetUrl] = useState('/news')
  const [formError, setFormError] = useState<string | null>(null)
  const [stepUpNeeded, setStepUpNeeded] = useState(false)
  const [successNote, setSuccessNote] = useState<string | null>(null)

  const filters = useMemo(
    () => ({
      channel: channelFilter || undefined,
      limit: size,
      offset,
    }),
    [channelFilter, size, offset],
  )

  const overview = usePushOverview()
  const events = usePushEvents(filters)
  const broadcast = useSendPushBroadcast()

  const items = events.data?.items ?? []
  const total = events.data?.total ?? 0
  const stats = overview.data

  const submitBroadcast = () => {
    const cleanTitle = title.trim()
    const cleanBody = body.trim()
    const cleanUrl = targetUrl.trim()

    if (cleanTitle.length < 2) {
      setFormError('عنوان اعلان را وارد کنید (حداقل ۲ نویسه).')
      return
    }
    if (cleanBody.length < 2) {
      setFormError('متن اعلان را وارد کنید.')
      return
    }
    if (!/^\/([^/][A-Za-z0-9_./?&=%-]*)?$/.test(cleanUrl)) {
      setFormError('نشانی مقصد باید مسیر داخلی سایت باشد و با / شروع شود.')
      return
    }

    setFormError(null)
    setStepUpNeeded(false)
    broadcast.mutate(
      {
        title: cleanTitle,
        body: cleanBody,
        channel,
        targetUrl: cleanUrl,
      },
      {
        onSuccess: (res) => {
          setModalOpen(false)
          setStepUpNeeded(false)
          setTitle('')
          setBody('')
          setSuccessNote(
            `اعلان ثبت شد (ارسال موفق در این لحظه: ${formatNumber(res.dispatch.totalSent)} دستگاه).`,
          )
        },
        onError: (err) => {
          if ((err as ApiError)?.code === 'step_up_required') {
            setStepUpNeeded(true)
            setFormError(null)
            return
          }
          setFormError((err as Error).message || 'ارسال اعلان انجام نشد.')
        },
      },
    )
  }

  const handleBroadcastSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    submitBroadcast()
  }

  return (
    <div className="stack">
      <PageHeader
        title="پوش نوتیفیکیشن"
        description="آمار مشترکان موبایل (iOS/Android) و مرورگر، وضعیت پیکربندی و تاریخچهٔ ارسال‌های فوری."
        action={
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              setFormError(null)
              setModalOpen(true)
            }}
          >
            ارسال اعلان دستی
          </button>
        }
      />

      {successNote && (
        <div className="panel panel__body push-notice" role="status">
          <span>{successNote}</span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSuccessNote(null)}>
            بستن
          </button>
        </div>
      )}

      {stats && (
        <div className="push-summary">
          <div className="panel panel__body push-stat">
            <span className="push-stat__label">کل دستگاه‌های فعال</span>
            <strong className="push-stat__value">{formatNumber(stats.subscribers.totalActive)}</strong>
            <span className="muted">
              وب: {formatNumber(stats.subscribers.byPlatform.web)} · اندروید:{' '}
              {formatNumber(stats.subscribers.byPlatform.android)} · iOS:{' '}
              {formatNumber(stats.subscribers.byPlatform.ios)}
            </span>
          </div>
          <div className="panel panel__body push-stat">
            <span className="push-stat__label">مشترکان بر اساس بخش</span>
            <strong className="push-stat__value">
              اخبار: {formatNumber(stats.subscribers.byChannel.news)}
            </strong>
            <span className="muted">
              کاریابی: {formatNumber(stats.subscribers.byChannel.job)} · متفرقه:{' '}
              {formatNumber(stats.subscribers.byChannel.classified)}
            </span>
          </div>
          <div className="panel panel__body push-stat">
            <span className="push-stat__label">وضعیت ارسال زنده</span>
            <div className="push-stat__badges">
              <Badge tone={stats.config.webEnabled ? 'success' : 'muted'}>
                {stats.config.webEnabled ? 'Web Push فعال' : 'Web Push (حالت آزمایشی)'}
              </Badge>
              <Badge tone={stats.config.mobileEnabled ? 'success' : 'muted'}>
                {stats.config.mobileEnabled ? 'FCM موبایل فعال' : 'FCM موبایل (حالت آزمایشی)'}
              </Badge>
            </div>
          </div>
        </div>
      )}

      <FilterBar>
        <SelectField
          id="push-channel-filter"
          label="بخش"
          value={channelFilter}
          onChange={(event) => {
            setChannelFilter(event.target.value as PushChannel | '')
            setOffset(0)
          }}
          options={CHANNEL_OPTIONS}
          placeholder="همه بخش‌ها"
        />
      </FilterBar>

      {events.isError && (
        <FormAlert>دریافت تاریخچهٔ پوش ممکن نشد: {(events.error as Error).message}</FormAlert>
      )}
      {events.isPending && <PageLoader label="در حال بارگذاری رویدادها…" />}

      {!events.isPending && !events.isError && items.length === 0 && (
        <div className="panel">
          <EmptyState
            title="اعلانی ثبت نشده است"
            description="با انتشار خبر دارای تیک پوش، تأیید آگهی یا ارسال دستی، گزارش ارسال این‌جا دیده می‌شود."
          />
        </div>
      )}

      {items.length > 0 && (
        <DataTable columns={TABLE_COLUMNS}>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <div className="push-row__title">{item.title}</div>
                <div className="muted push-row__url" dir="ltr">
                  {item.targetUrl}
                </div>
              </td>
              <td>{CHANNEL_LABELS[item.channel]}</td>
              <td>
                <Badge tone={STATUS_TONE[item.status]}>{STATUS_LABELS[item.status]}</Badge>
              </td>
              <td>
                <span>
                  {formatNumber(item.sentCount)} / {formatNumber(item.failedCount)}
                </span>
              </td>
              <td>{formatDateTime(item.createdAt)}</td>
            </tr>
          ))}
        </DataTable>
      )}

      <Pagination offset={offset} size={size} total={total} onOffsetChange={setOffset} onSizeChange={setSize} />

      <Modal
        open={modalOpen}
        size="md"
        title="ارسال پوش نوتیفیکیشن دستی"
        description="اعلان فوراً برای دستگاه‌های فعال بخش انتخاب‌شده ارسال می‌شود."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setModalOpen(false)}>
              انصراف
            </button>
            <button type="submit" form="push-broadcast-form" className="btn btn--primary" disabled={broadcast.isPending}>
              {broadcast.isPending ? 'در حال ارسال…' : 'ارسال اعلان'}
            </button>
          </>
        }
      >
        <form id="push-broadcast-form" className="stack" onSubmit={handleBroadcastSubmit} noValidate>
          {stepUpNeeded ? (
            <StepUpPrompt
              description="ارسال اعلان همگانی به دستگاه‌ها حساس است؛ برای ادامه هویت خود را دوباره تأیید کنید."
              onVerified={() => {
                setStepUpNeeded(false)
                submitBroadcast()
              }}
            />
          ) : (
            formError && <FormAlert>{formError}</FormAlert>
          )}
          <SelectField
            id="push-broadcast-channel"
            label="مخاطبان هدف"
            value={channel}
            onChange={(event) => setChannel(event.target.value as PushChannel)}
            options={CHANNEL_OPTIONS}
          />
          <FormField
            id="push-broadcast-title"
            label="عنوان اعلان"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={160}
            required
          />
          <TextareaField
            id="push-broadcast-body"
            label="متن کوتاه اعلان"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            maxLength={400}
            required
          />
          <FormField
            id="push-broadcast-url"
            label="نشانی مقصد در سایت/اپ"
            value={targetUrl}
            onChange={(event) => setTargetUrl(event.target.value)}
            dir="ltr"
            hint="مسیر نسبی مثل /news یا /jobs"
            required
          />
        </form>
      </Modal>
    </div>
  )
}

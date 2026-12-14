import './AdRequestsPage.css'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import Badge from '@/components/Badge/Badge'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import CursorPagination from '@/components/Pagination/CursorPagination'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import {
  AD_REQUEST_STATUS_LABELS,
  AD_REQUEST_STATUS_OPTIONS,
  AD_REQUEST_STATUS_TONE,
  AD_TYPE,
  AD_TYPE_LABELS,
  AD_TYPES,
} from '@/constants/ads'
import {
  useAdminAdRequestsCursor,
  useAdRequestCapacity,
  useAdRequestAssignees,
  useApproveAdRequest,
  useAssignAdRequestFairly,
  useBulkAdRequests,
  useNeedsInfoAdRequest,
  useRejectAdRequest,
  useUpdateAdRequestContent,
  useUpdateAdRequestMeta,
} from '@/hooks/useAdminAdRequests'
import { useAdminAds, useUploadAdImage } from '@/hooks/useAdminAds'
import { useAdRequestConflicts } from '@/hooks/useAdOps'
import { AD_IMAGE_ACCEPT, AdImageError, inspectAdImage } from '@/lib/creativeImage'
import { useListUrlState } from '@/hooks/useListUrlState'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { usePlacements } from '@/hooks/usePlacements'
import { fieldErrorsFrom } from '@/services/adminService'
import { checkCreativeImage } from '@/lib/adImageHealth'
import { visiblePlacementCapacity } from '@/lib/placementCapacity'
import type {
  AdminAdRequest,
  AdminAdRequestFilters,
  AdRequestContentPayload,
  AdRequestStatus,
  AdType,
} from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'

// سقف عملیات گروهی (هم‌راستا با قرارداد API: حداکثر ۵۰ ردیف).
const BULK_MAX_ROWS = 50

const REJECTION_REASONS = [
  { value: 'incomplete', label: 'اطلاعات ناقص' },
  { value: 'incompatible', label: 'ناسازگار با جایگاه' },
  { value: 'prohibited', label: 'محتوای غیرمجاز' },
  { value: 'duplicate', label: 'تکراری' },
  { value: 'other', label: 'سایر' },
]

/**
 * قالب پیشنهادی توضیح برای هر دلیل رد؛ فقط وقتی کادر توضیح خالی است پر می‌شود
 * تا متن تایپ‌شدهٔ اپراتور پاک نشود. متن نهایی قابل ویرایش است.
 */
const REJECTION_NOTE_TEMPLATES: Record<string, string> = {
  incomplete: 'برای بررسی، لطفاً اندازهٔ تصویر و نشانی مقصد آگهی را بفرستید.',
  incompatible: 'قالب انتخابی با این جایگاه سازگار نیست؛ اجازه دهید جایگاه مناسب را پیشنهاد کنیم.',
  prohibited: 'محتوای این آگهی با قواعد انتشار هم‌خوان نیست.',
  duplicate: 'این درخواست تکراری ثبت شده است؛ درخواست اصلی همین فرستنده در حال بررسی است.',
  other: 'برای بررسی دقیق‌تر به اطلاعات بیشتری نیاز داریم.',
}

/** برچسب فارسی فیلدهای پاسخ ۴۲۲ تا کنار پیام کلی، فیلد مشکل‌دار روشن باشد. */
const AD_REQUEST_FIELD_LABELS: Record<string, string> = {
  note: 'توضیح',
  reason: 'دلیل رد',
  startsAt: 'شروع انتشار',
  durationDays: 'مدت کمپین',
  agreedAmount: 'مبلغ توافق‌شده',
  replaceCreativeId: 'آگهی جایگزین',
  version: 'نسخه',
  advertiserName: 'نام برند',
  contactName: 'نام تماس',
  contactEmail: 'ایمیل تماس',
  contactPhone: 'تلفن تماس',
  placementCode: 'جایگاه',
  type: 'قالب',
  title: 'عنوان',
  description: 'توضیح آگهی',
  imageUrl: 'تصویر',
  imageWidth: 'عرض تصویر',
  imageHeight: 'ارتفاع تصویر',
  targetUrl: 'نشانی مقصد',
  ctaLabel: 'متن دکمه',
}

type ContentForm = Omit<AdRequestContentPayload, 'version'>

function contentFrom(item: AdminAdRequest): ContentForm {
  return {
    advertiserName: item.advertiserName,
    contactName: item.contactName,
    contactEmail: item.contactEmail,
    contactPhone: item.contactPhone,
    message: item.message,
    placementCode: item.placement ?? '',
    type: item.type ?? AD_TYPE.BANNER,
    title: item.title,
    description: item.description,
    sponsor: item.sponsor,
    imageUrl: item.imageUrl || null,
    imageWidth: item.imageWidth,
    imageHeight: item.imageHeight,
    targetUrl: item.targetUrl ?? '',
    ctaLabel: item.ctaLabel,
  }
}

function ageLabel(value: string) {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3_600_000))
  if (hours < 24) return `${formatNumber(hours)} ساعت`
  return `${formatNumber(Math.floor(hours / 24))} روز`
}

/**
 * نوار ظرفیت بالای صف: هر جایگاهی که ردیف در انتظار یا آگهی فعال دارد، با
 * «اشغال/ظرفیت»، تعداد در انتظار و نشان پر/آزاد. جای ردیف‌های تکی را می‌گیرد
 * که تا الان فقط داخل خود ردیف دیده می‌شد.
 */
function AdRequestCapacityStrip() {
  const capacity = useAdRequestCapacity()
  const rows = visiblePlacementCapacity(capacity.data?.items ?? [])
  if (!rows.length) return null

  return (
    <section className="ad-capacity" aria-label="ظرفیت جایگاه‌ها" data-testid="capacity-strip">
      <h2 className="ad-capacity__title">ظرفیت جایگاه‌ها</h2>
      <ul className="ad-capacity__list">
        {rows.map((row) => (
          <li key={row.code} className={`ad-capacity__item${row.full ? ' is-full' : ''}`}>
            <span className="ad-capacity__label">{row.label}</span>
            <span className="ad-capacity__meta">
              {formatNumber(row.live)} از {formatNumber(row.maxItems)} اشغال ·{' '}
              {formatNumber(row.pending)} در انتظار
            </span>
            <Badge tone={row.full ? 'danger' : 'success'}>{row.full ? 'پر' : 'آزاد'}</Badge>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function AdRequestsPage() {
  useDocumentTitle('درخواست‌های آگهی')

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

  const [approving, setApproving] = useState<AdminAdRequest | null>(null)
  const [rejecting, setRejecting] = useState<AdminAdRequest | null>(null)
  const [needsInfo, setNeedsInfo] = useState<AdminAdRequest | null>(null)
  const [editing, setEditing] = useState<AdminAdRequest | null>(null)
  const [content, setContent] = useState<ContentForm | null>(null)
  const [meta, setMeta] = useState<AdminAdRequest | null>(null)
  const [preview, setPreview] = useState<AdminAdRequest | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)

  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [approveStartsAt, setApproveStartsAt] = useState('')
  const [approveDays, setApproveDays] = useState(30)
  const [replaceCreativeId, setReplaceCreativeId] = useState('')
  const [agreedAmount, setAgreedAmount] = useState('')
  const [imageUploadError, setImageUploadError] = useState<string | null>(null)
  const imageFileRef = useRef<HTMLInputElement>(null)
  const [bulkAction, setBulkAction] = useState<'approve' | 'reject' | 'needs_info'>('approve')
  // اعلام وضعیت ردیف برای screen reader؛ شمارندهٔ صف فقط تعداد را می‌گوید،
  // ولی کاربر باید بداند کدام درخواست و با چه نتیجه‌ای تغییر کرد.
  const [liveMessage, setLiveMessage] = useState('')
  // ردیفی که بعد از یک اقدام باید فوکوس بگیرد؛ با رسیدن دادهٔ تازه اعمال می‌شود.
  const pendingFocusIndex = useRef<number | null>(null)
  const [internalNote, setInternalNote] = useState('')
  const [assignedTo, setAssignedTo] = useState('')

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
  const placements = usePlacements()
  const assignees = useAdRequestAssignees()
  const approveRequest = useApproveAdRequest()
  const rejectRequest = useRejectAdRequest()
  const needsInfoRequest = useNeedsInfoAdRequest()
  const updateContent = useUpdateAdRequestContent()
  const updateMeta = useUpdateAdRequestMeta()
  const fairAssign = useAssignAdRequestFairly()
  const bulk = useBulkAdRequests()
  const approvalAds = useAdminAds({ placement: approving?.placement ?? undefined, limit: 50 })
  const uploadImage = useUploadAdImage()
  const conflicts = useAdRequestConflicts(approving, {
    days: approveDays,
    startsAt: approveStartsAt ? new Date(approveStartsAt).toISOString() : '',
  })

  const items = requests.data?.items ?? []
  const hasMore = requests.data?.hasMore ?? false
  const openable = items.filter((item) => ['pending', 'needs_info'].includes(item.status))
  const allOpenSelected = openable.length > 0 && openable.every((item) => selected.includes(item.id))
  const activePlacement = placements.data?.find((item) => item.code === approving?.placement)
  const fullPlacement =
    activePlacement && activePlacement.liveAds >= activePlacement.maxItems ? activePlacement : null
  // پیش‌بررسی تصویر از قاعدهٔ همین جایگاه در دیتابیس (API جایگاه‌ها) ساخته می‌شود؛
  // سرور در تأیید دقیقاً همین قاعده را اعمال می‌کند، پس این هشدار دیگر «فقط
  // اطلاع» نیست و پیام رد شدن همان تأیید را نشان می‌دهد.
  const activeImageRule =
    approving?.type && activePlacement ? activePlacement.imageRules?.[approving.type] ?? null : null
  const approveImageHealth = approving ? checkCreativeImage(approving, activeImageRule) : null
  // جایگاه پر است و هنوز آگهی جایگزینی انتخاب نشده؛ تأیید بدون جایگزین ۴۰۹ می‌گیرد.
  const approveNeedsReplacement = Boolean(fullPlacement || conflicts.data?.full) && !replaceCreativeId
  const replacementOptions = (approvalAds.data?.items ?? [])
    .filter((ad) => ad.state !== 'archived')
    .map((ad) => ({ value: ad.id, label: ad.title || ad.id }))

  const resetToFirstPage = () => {
    resetPaging()
    setSelected([])
  }

  /**
   * بعد از اقدام روی یک ردیف، همان جایگاه در صف باید فوکوس بگیرد تا بازبینی
   * پشت‌سرهم با کیبورد ممکن باشد؛ داده که تازه شد ردیف‌ها یکی بالا می‌آیند.
   */
  const markRowForRefocus = (id: string) => {
    const index = items.findIndex((item) => item.id === id)
    pendingFocusIndex.current = index >= 0 ? index : null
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

  const openApprove = (item: AdminAdRequest) => {
    approveRequest.reset()
    setApproveStartsAt('')
    setApproveDays(30)
    setReplaceCreativeId('')
    // اگر مبلغ قبلاً ثبت شده باشد همان، وگرنه قیمت پایه جایگاه پیش‌فرض می‌شود.
    const placement = placements.data?.find((entry) => entry.code === item.placement)
    setAgreedAmount(
      item.agreedAmount !== null
        ? String(item.agreedAmount)
        : placement?.basePrice != null
          ? String(placement.basePrice)
          : '',
    )
    setApproving(item)
  }

  const openReject = (item: AdminAdRequest) => {
    rejectRequest.reset()
    setNote('')
    setReason('')
    setRejecting(item)
  }

  const openNeedsInfo = (item: AdminAdRequest) => {
    needsInfoRequest.reset()
    setNote('')
    setNeedsInfo(item)
  }

  const openEdit = (item: AdminAdRequest) => {
    updateContent.reset()
    setImageUploadError(null)
    setContent(contentFrom(item))
    setEditing(item)
  }

  const openMeta = (item: AdminAdRequest) => {
    updateMeta.reset()
    fairAssign.reset()
    setAssignedTo(item.assignedTo ?? '')
    setInternalNote(item.internalNote)
    setMeta(item)
  }

  // میان‌برهای بازبینی: j/k بین ردیف‌ها، a/e/i/r/m روی ردیف فوکوس‌شده. داخل
  // فیلدهای فرم و وقتی دیالوگی باز است غیرفعال می‌مانند تا تایپ را نخورند.
  useEffect(() => {
    if (approving || rejecting || needsInfo || editing || meta || preview || bulkOpen) return

    const ACTIONS: Record<string, string> = {
      a: 'تأیید',
      e: 'ویرایش',
      i: 'اطلاعات',
      r: 'رد',
      m: 'واگذاری',
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return
      if (event.key !== 'j' && event.key !== 'k' && !(event.key in ACTIONS)) return

      const rows = [...document.querySelectorAll<HTMLElement>('.ad-requests-table tbody tr')]
      if (!rows.length) return
      const activeRow = target?.closest('tr') ?? rows[0]
      const index = rows.indexOf(activeRow)

      if (event.key === 'j' || event.key === 'k') {
        const step = event.key === 'j' ? 1 : -1
        const next = rows[Math.min(Math.max(index + step, 0), rows.length - 1)]
        next.querySelector<HTMLButtonElement>('.table__actions .btn')?.focus()
        event.preventDefault()
        return
      }

      const label = ACTIONS[event.key]
      const button = [...activeRow.querySelectorAll<HTMLButtonElement>('.table__actions .btn')].find(
        (item) => item.textContent?.trim() === label,
      )
      if (button && !button.disabled) {
        button.click()
        event.preventDefault()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [approving, rejecting, needsInfo, editing, meta, preview, bulkOpen])

  const toggleSelected = (id: string) => {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id)
      return current.length >= BULK_MAX_ROWS ? current : [...current, id]
    })
  }

  const submitApprove = () => {
    approveRequest.mutate(
      {
        id: approving!.id,
        payload: {
          startsAt: approveStartsAt ? new Date(approveStartsAt).toISOString() : undefined,
          durationDays: approveDays,
          replaceCreativeId: replaceCreativeId || null,
          agreedAmount: agreedAmount.trim() ? Number(agreedAmount) : null,
        },
      },
      {
        onSuccess: () => {
          markRowForRefocus(approving!.id)
          setLiveMessage(`درخواست «${approving!.advertiserName}» تأیید و منتشر شد.`)
          setApproving(null)
        },
      },
    )
  }

  const submitContent = () => {
    updateContent.mutate(
      { id: editing!.id, payload: { ...content!, version: editing!.version } },
      { onSuccess: () => setEditing(null) },
    )
  }

  const handleRequestImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImageUploadError(null)
    try {
      await inspectAdImage(file)
    } catch (validationError) {
      setImageUploadError(
        validationError instanceof AdImageError ? validationError.message : 'تصویر انتخابی معتبر نیست',
      )
      return
    }
    uploadImage.mutate(file, {
      onSuccess: (uploaded) => {
        // به‌روزرسانی تابعی: کاربر می‌تواند حین آپلود فیلدهای دیگر را عوض کند و
        // نتیجه نباید آن ویرایش‌ها را با نسخهٔ لحظهٔ شروع آپلود بازنویسی کند.
        // `content` بعد از باز شدن مودال هرگز null نمی‌شود (تنها مقدار اولیهٔ
        // صفحه null است و آپلود فقط از داخل مودال ممکن است).
        setContent((current) => ({
          ...current!,
          imageUrl: uploaded.url,
          imageWidth: uploaded.width,
          imageHeight: uploaded.height,
        }))
      },
      onError: (uploadError) => setImageUploadError(uploadError.message),
    })
  }

  const submitBulk = () => {
    bulk.mutate(
      {
        ids: selected,
        action: bulkAction,
        note: note || undefined,
        reason: reason || undefined,
      },
      {
        onSuccess: () => {
          setBulkOpen(false)
          setSelected([])
          setNote('')
          setReason('')
        },
      },
    )
  }

  return (
    <div className="stack">
      <PageHeader
        title="درخواست‌های آگهی"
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
        <div className="toolbar">
          <div className="toolbar__grow">
            <label className="field__label" htmlFor="ad-requests-search">
              جست‌وجو
            </label>
            <input
              id="ad-requests-search"
              className="field__control"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                resetToFirstPage()
              }}
              placeholder="نام برند، عنوان، ایمیل یا نشانی مقصد"
            />
          </div>
          <div className="ad-requests-filter">
            <SelectField
              id="ad-requests-status"
              label="وضعیت"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as AdRequestStatus | '')
                resetToFirstPage()
              }}
              options={AD_REQUEST_STATUS_OPTIONS}
              placeholder="همه وضعیت‌ها"
            />
          </div>
          <div className="ad-requests-filter">
            <SelectField
              id="ad-requests-assigned"
              label="مسئول"
              value={assignedFilter}
              onChange={(event) => {
                setAssignedFilter(event.target.value as 'me' | 'unassigned' | '')
                resetToFirstPage()
              }}
              options={[
                { value: 'me', label: 'به من واگذارشده' },
                { value: 'unassigned', label: 'بدون مسئول' },
              ]}
              placeholder="همه"
            />
          </div>
          <div className="ad-requests-filter">
            <SelectField
              id="ad-requests-duplicates"
              label="تکراری"
              value={duplicatesFilter}
              onChange={(event) => {
                setDuplicatesFilter(event.target.value as '' | 'only' | 'exclude')
                resetToFirstPage()
              }}
              options={[
                { value: 'only', label: 'فقط تکراری‌ها' },
                { value: 'exclude', label: 'بدون تکراری‌ها' },
              ]}
              placeholder="همه"
            />
          </div>
          <label className="checkbox ad-requests-filter">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(event) => {
                setOverdueOnly(event.target.checked)
                resetToFirstPage()
              }}
            />
            <span>فقط عقب‌افتاده‌ها (بیش از ۴۸ ساعت)</span>
          </label>
          <div className="ad-requests-filter">
            <SelectField
              id="ad-requests-sort"
              label="ترتیب"
              value={sort}
              onChange={(event) => setSort(event.target.value as 'oldest' | 'newest')}
              options={[
                { value: 'oldest', label: 'قدیمی‌ترین اول' },
                { value: 'newest', label: 'جدیدترین اول' },
              ]}
            />
          </div>
          <span className="ad-requests-count muted" role="status" aria-live="polite">
            {formatNumber(items.length)} نتیجه در این صفحه · صف: {formatNumber(
              requests.data?.summary.pending ?? 0,
            )} در انتظار
            {requests.data?.summary.duplicates
              ? ` · ${formatNumber(requests.data.summary.duplicates)} تکراری`
              : ''}
            {requests.data?.summary.overdue
              ? ` · ${formatNumber(requests.data.summary.overdue)} عقب‌افتاده`
              : ''}
          </span>
        </div>

        {selected.length > 0 && (
          <div className="ad-requests-bulk">
            <span>
              {formatNumber(selected.length)} مورد انتخاب شده
              {selected.length >= BULK_MAX_ROWS && ` (حداکثر ${formatNumber(BULK_MAX_ROWS)} ردیف)`}
            </span>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSelected([])}>
              پاک کردن
            </button>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => {
                setBulkAction('approve')
                setNote('')
                setReason('')
                bulk.reset()
                setBulkOpen(true)
              }}
            >
              اقدام گروهی
            </button>
          </div>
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
          <div className="table-wrap">
            <table className="table ad-requests-table" role="table" aria-label="درخواست‌های آگهی">
              <thead role="rowgroup">
                <tr role="row">
                  <th>
                    <input
                      type="checkbox"
                      aria-label="انتخاب همه موارد باز"
                      checked={allOpenSelected}
                      onChange={(event) =>
                        setSelected(event.target.checked ? openable.slice(0, BULK_MAX_ROWS).map((item) => item.id) : [])
                      }
                    />
                  </th>
                  <th>آگهی</th>
                  <th>جایگاه / ظرفیت</th>
                  <th>درخواست‌دهنده</th>
                  <th>سن</th>
                  <th>وضعیت</th>
                  <th />
                </tr>
              </thead>
              <tbody role="rowgroup">
                {items.map((item) => {
                  const isOpen = ['pending', 'needs_info'].includes(item.status)
                  return (
                    <tr key={item.id} role="row">
                      <td className="ad-requests-select" role="cell">
                        {isOpen && (
                          <input
                            type="checkbox"
                            aria-label={`انتخاب ${item.title || item.advertiserName}`}
                            checked={selected.includes(item.id)}
                            onChange={() => toggleSelected(item.id)}
                          />
                        )}
                      </td>
                      <td data-label="آگهی" role="cell">
                        <button type="button" className="ad-requests-ad ad-requests-ad--button" onClick={() => setPreview(item)}>
                          {item.imageUrl ? (
                            <img
                              className="ad-requests-thumb"
                              src={item.imageUrl}
                              alt=""
                              width={item.imageWidth ?? undefined}
                              height={item.imageHeight ?? undefined}
                            />
                          ) : (
                            <span className="ad-requests-thumb ad-requests-thumb--empty" aria-hidden="true">
                              بدون تصویر
                            </span>
                          )}
                          <span className="table__cell-main">
                            <span className="table__title">{item.title || item.advertiserName}</span>
                            <span className="table__meta">
                              {item.type ? AD_TYPE_LABELS[item.type] : 'درخواست تماس'}
                              {item.assignedToName ? ` · مسئول: ${item.assignedToName}` : ''}
                            </span>
                            {item.duplicateOf && (
                              <Badge tone="warning">ارسال تکراری این فرستنده</Badge>
                            )}
                          </span>
                        </button>
                      </td>
                      <td data-label="جایگاه / ظرفیت" role="cell">
                        <div className="table__cell-main">
                          <span className="chip">{item.placementLabel ?? 'جایگاه تعیین نشده'}</span>
                          {item.placement && (
                            <span className="table__meta">
                              {formatNumber(item.placementLiveAds)} از {formatNumber(item.placementMaxItems)} ظرفیت
                            </span>
                          )}
                          {item.placement && item.placementMaxItems > 0 && item.placementLiveAds >= item.placementMaxItems && (
                            <Badge tone="danger">ظرفیت پر</Badge>
                          )}
                        </div>
                      </td>
                      <td data-label="درخواست‌دهنده" role="cell">
                        <div className="table__cell-main">
                          <span>{item.advertiserName}</span>
                          <span className="table__meta">{item.contactName}</span>
                          {/* هر دو راه تماس دیده می‌شوند؛ قبلاً یکی جای دیگری را پنهان می‌کرد. */}
                          {item.contactEmail && (
                            <span className="table__meta" dir="ltr">
                              {item.contactEmail}
                            </span>
                          )}
                          {item.contactPhone && (
                            <span className="table__meta" dir="ltr">
                              {item.contactPhone}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="ad-requests-date" data-label="سن" role="cell">{ageLabel(item.createdAt)}</td>
                      <td data-label="وضعیت" role="cell">
                        <div className="table__cell-main">
                          <Badge tone={AD_REQUEST_STATUS_TONE[item.status]}>
                            {AD_REQUEST_STATUS_LABELS[item.status]}
                          </Badge>
                          {item.overdue && <Badge tone="danger">SLA · بیش از ۴۸ ساعت</Badge>}
                          {item.status === 'needs_info' && item.reviewNote && (
                            <span className="table__meta ad-requests-note">{item.reviewNote}</span>
                          )}
                          {item.status === 'rejected' && (
                            <span className="table__meta ad-requests-note">
                              {REJECTION_REASONS.find((entry) => entry.value === item.rejectionReason)?.label ??
                                item.reviewNote}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="ad-requests-actions" role="cell">
                        {isOpen ? (
                          <div className="table__actions">
                            <button
                              type="button"
                              className="btn btn--primary btn--sm"
                              onClick={() => openApprove(item)}
                              disabled={!item.placement || !item.type}
                              title={
                                !item.placement || !item.type
                                  ? 'اول جایگاه و قالب را در «ویرایش» تعیین کنید'
                                  : item.placementLiveAds >= item.placementMaxItems
                                    ? 'ظرفیت این جایگاه پر است؛ در مودال تأیید یکی از آگهی‌های فعال را جایگزین کنید'
                                    : undefined
                              }
                            >
                              تأیید
                            </button>
                            <button type="button" className="btn btn--ghost btn--sm" onClick={() => openEdit(item)}>
                              ویرایش
                            </button>
                            <button type="button" className="btn btn--ghost btn--sm" onClick={() => openNeedsInfo(item)}>
                              اطلاعات
                            </button>
                            <button type="button" className="btn btn--danger btn--sm" onClick={() => openReject(item)}>
                              رد
                            </button>
                            <button type="button" className="btn btn--ghost btn--sm" onClick={() => openMeta(item)}>
                              واگذاری
                            </button>
                          </div>
                        ) : (
                          <span className="table__meta">{formatDateTime(item.reviewedAt)}</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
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

      <Modal
        open={Boolean(approving)}
        title="تأیید و زمان‌بندی انتشار"
        size="lg"
        onClose={() => (approveRequest.isPending ? null : setApproving(null))}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setApproving(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={submitApprove}
              // تا پاسخ «بررسی ظرفیت» نرسیده، دکمه فعال نباشد؛ وگرنه با دادهٔ
              // قدیمی یک لحظه قابل کلیک بود و همان ۴۰۹ی را می‌داد که می‌خواهیم حذف کنیم.
              disabled={approveRequest.isPending || conflicts.isPending || approveNeedsReplacement}
              title={
                approveNeedsReplacement
                  ? 'ابتدا آگهی جایگزین را انتخاب کنید (ظرفیت این جایگاه پر است)'
                  : undefined
              }
            >
              {approveRequest.isPending ? 'در حال تأیید…' : 'تأیید و انتشار'}
            </button>
          </>
        }
      >
        {approving && (
          <div className="stack">
            <FormAlert
              fields={fieldErrorsFrom(approveRequest.error)}
              fieldLabels={AD_REQUEST_FIELD_LABELS}
            >
              {approveRequest.error?.message}
            </FormAlert>
            <p>
              <strong>{approving.title || approving.advertiserName}</strong> در جایگاه{' '}
              <strong>{approving.placementLabel ?? 'جایگاه تعیین‌نشده'}</strong>
            </p>
            {/* پیش‌بررسی صریح: قبل از کلیک معلوم است انتشار فوری است یا جایگزین لازم دارد. */}
            <p className="field__hint" data-testid="approve-preflight">
              {conflicts.isPending
                ? 'در حال بررسی ظرفیت بازه… تا پایان بررسی، دکمهٔ تأیید غیرفعال است.'
                : fullPlacement || conflicts.data?.full
                  ? 'این جایگاه در بازهٔ انتخابی پر است؛ بدون آگهی جایگزین یا بازهٔ دیگر، انتشار انجام نمی‌شود.'
                  : 'با تأیید، آگهی در همین بازه در جایگاه انتخاب‌شده منتشر می‌شود.'}
            </p>
            {fullPlacement && (
              <FormAlert>
                ظرفیت این جایگاه پر است ({formatNumber(fullPlacement.liveAds)} از{' '}
                {formatNumber(fullPlacement.maxItems)}). برای انتشار، یکی از آگهی‌های فعال را جایگزین کنید.
              </FormAlert>
            )}
            {approveNeedsReplacement && (
              <FormAlert tone="info">
                تا وقتی آگهی جایگزین انتخاب نشود، دکمهٔ «تأیید و انتشار» غیرفعال است؛ این‌طوری درخواست
                با خطای ظرفیت (۴۰۹) برنمی‌گردد.
              </FormAlert>
            )}
            <FormField
              id="approve-starts-at"
              label="شروع انتشار (خالی = همین حالا)"
              type="datetime-local"
              value={approveStartsAt}
              onChange={(event) => setApproveStartsAt(event.target.value)}
            />
            <FormField
              id="approve-days"
              label="مدت کمپین (روز)"
              type="number"
              min={1}
              max={365}
              value={String(approveDays)}
              onChange={(event) => setApproveDays(Number(event.target.value))}
            />
            <FormField
              id="approve-amount"
              label="مبلغ توافق‌شده (کرون)"
              type="number"
              min={0}
              dir="ltr"
              value={agreedAmount}
              onChange={(event) => setAgreedAmount(event.target.value)}
              hint={
                conflicts.data?.basePrice != null
                  ? `قیمت پایه این جایگاه ${formatNumber(conflicts.data.basePrice)} است.`
                  : 'اختیاری؛ مبنای گزارش درآمد همین عدد است.'
              }
            />
            {conflicts.data?.full && (
              <div className="ad-requests-conflicts">
                <FormAlert>
                  در بازه انتخاب‌شده، ظرفیت این جایگاه پر است؛ برای انتشار یکی را جایگزین کنید یا بازه را عوض کنید.
                </FormAlert>
                <ul>
                  {conflicts.data.conflicts.map((conflict) => (
                    <li key={conflict.id}>
                      {conflict.title || conflict.campaignName} — تا {formatDateTime(conflict.endsAt)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {approveImageHealth && approveImageHealth.warnings.length > 0 && (
              <FormAlert tone="error">
                این تصویر با قواعد جایگاه نمی‌خواند؛ سرور تأیید را با همین پیام رد می‌کند:
                <ul className="ad-approve-image__reasons">
                  {approveImageHealth.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </FormAlert>
            )}
            {approving?.type === 'banner' && approving.imageUrl && (
              <figure className="ad-approve-preview">
                <img
                  src={approving.imageUrl}
                  alt="پیش‌نمایش بنر در قاب جایگاه"
                  width={1200}
                  height={400}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption className="muted">پیش‌نمایش در قاب ۳:۱ جایگاه</figcaption>
              </figure>
            )}
            {fullPlacement && (
              <SelectField
                id="approve-replace"
                label="آگهی جایگزین‌شونده"
                value={replaceCreativeId}
                onChange={(event) => setReplaceCreativeId(event.target.value)}
                options={replacementOptions}
                placeholder="آگهی فعال را انتخاب کنید"
              />
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(rejecting)}
        title="رد درخواست"
        onClose={() => (rejectRequest.isPending ? null : setRejecting(null))}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setRejecting(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() =>
                rejecting &&
                rejectRequest.mutate(
                  { id: rejecting.id, note: note || null, reason: reason || undefined },
                  {
                    onSuccess: () => {
                      markRowForRefocus(rejecting.id)
                      setLiveMessage(`درخواست «${rejecting.advertiserName}» رد شد.`)
                      setRejecting(null)
                    },
                  },
                )
              }
              disabled={rejectRequest.isPending}
            >
              {rejectRequest.isPending ? 'در حال ثبت…' : 'رد درخواست'}
            </button>
          </>
        }
      >
        <div className="stack">
          <FormAlert
            fields={fieldErrorsFrom(rejectRequest.error)}
            fieldLabels={AD_REQUEST_FIELD_LABELS}
          >
            {rejectRequest.error?.message}
          </FormAlert>
          <SelectField
            id="reject-reason"
            label="دلیل رد"
            value={reason}
            onChange={(event) => {
              const value = event.target.value
              setReason(value)
              setNote((current) => (current.trim() ? current : (REJECTION_NOTE_TEMPLATES[value] ?? '')))
            }}
            options={REJECTION_REASONS}
            placeholder="انتخاب کنید"
          />
          <TextareaField
            id="reject-note"
            label="توضیح برای آگهی‌دهنده"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={4}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(needsInfo)}
        title="درخواست اطلاعات بیشتر"
        onClose={() => (needsInfoRequest.isPending ? null : setNeedsInfo(null))}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setNeedsInfo(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() =>
                needsInfo &&
                needsInfoRequest.mutate(
                  { id: needsInfo.id, note },
                  {
                    onSuccess: () => {
                      markRowForRefocus(needsInfo.id)
                      setLiveMessage(`برای درخواست «${needsInfo.advertiserName}» اطلاعات بیشتری خواسته شد.`)
                      setNeedsInfo(null)
                    },
                  },
                )
              }
              disabled={needsInfoRequest.isPending || !note.trim()}
            >
              ارسال به آگهی‌دهنده
            </button>
          </>
        }
      >
        <div className="stack">
          <FormAlert
            fields={fieldErrorsFrom(needsInfoRequest.error)}
            fieldLabels={AD_REQUEST_FIELD_LABELS}
          >
            {needsInfoRequest.error?.message}
          </FormAlert>
          <p className="muted">این پیام در لینک وضعیت آگهی‌دهنده دیده می‌شود و در صف اعلان ثبت می‌شود.</p>
          <TextareaField
            id="needs-info-note"
            label="چه اطلاعاتی لازم است؟"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={4}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(editing && content)}
        title="ویرایش محتوای درخواست"
        size="lg"
        onClose={() => (updateContent.isPending ? null : setEditing(null))}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setEditing(null)}>
              انصراف
            </button>
            <button type="button" className="btn btn--primary" onClick={submitContent} disabled={updateContent.isPending}>
              {updateContent.isPending ? 'در حال ذخیره…' : 'ذخیره'}
            </button>
          </>
        }
      >
        {content && (
          <div className="stack">
            <FormAlert
              fields={Object.fromEntries(
                Object.entries(fieldErrorsFrom(updateContent.error)).filter(
                  ([field]) => field !== 'version',
                ),
              )}
              fieldLabels={AD_REQUEST_FIELD_LABELS}
            >
              {updateContent.error?.message}
            </FormAlert>
            {"version" in fieldErrorsFrom(updateContent.error) && (
              <FormAlert>این درخواست هم‌زمان تغییر کرده است؛ صفحه را تازه کنید.</FormAlert>
            )}
            <div className="form-grid">
              <FormField
                id="edit-advertiser"
                label="نام برند"
                value={content.advertiserName}
                onChange={(event) => setContent({ ...content, advertiserName: event.target.value })}
                required
              />
              <FormField
                id="edit-contact-name"
                label="نام تماس"
                value={content.contactName}
                onChange={(event) => setContent({ ...content, contactName: event.target.value })}
                required
              />
              <FormField
                id="edit-contact-email"
                label="ایمیل تماس"
                type="email"
                dir="ltr"
                value={content.contactEmail}
                onChange={(event) => setContent({ ...content, contactEmail: event.target.value })}
                hint="اختیاری؛ اگر تلفن وارد شده باشد."
              />
              <FormField
                id="edit-contact-phone"
                label="تلفن تماس"
                type="tel"
                dir="ltr"
                value={content.contactPhone}
                onChange={(event) => setContent({ ...content, contactPhone: event.target.value })}
                hint="حداقل یکی از ایمیل یا تلفن لازم است."
              />
              <div className="form-grid--full">
                <FormField
                  id="edit-message"
                  label="پیام درخواست‌دهنده"
                  value={content.message}
                  onChange={(event) => setContent({ ...content, message: event.target.value })}
                />
              </div>
              <SelectField
                id="edit-placement"
                label="جایگاه"
                value={content.placementCode}
                onChange={(event) => setContent({ ...content, placementCode: event.target.value })}
                options={(placements.data ?? []).map((item) => ({ value: item.code, label: item.label }))}
              />
              <SelectField
                id="edit-type"
                label="قالب"
                value={content.type}
                onChange={(event) => setContent({ ...content, type: event.target.value as AdType })}
                options={AD_TYPES.map((value) => ({ value, label: AD_TYPE_LABELS[value] }))}
              />
              <FormField
                id="edit-title"
                label="عنوان"
                value={content.title}
                onChange={(event) => setContent({ ...content, title: event.target.value })}
              />
              <FormField
                id="edit-target"
                label="نشانی مقصد"
                dir="ltr"
                value={content.targetUrl}
                onChange={(event) => setContent({ ...content, targetUrl: event.target.value })}
              />
              <FormField
                id="edit-cta"
                label="متن دکمه"
                value={content.ctaLabel}
                onChange={(event) => setContent({ ...content, ctaLabel: event.target.value })}
              />
            <div className="form-grid--full">
              <div className="ad-image-picker">
                <div className="ad-image-picker__preview">
                  {content.imageUrl ? (
                    <img src={content.imageUrl} alt="پیش‌نمایش تصویر آگهی" />
                  ) : (
                    <span className="ad-image-picker__empty">پیش‌نمایش تصویر</span>
                  )}
                </div>
                <div className="ad-image-picker__body">
                  <span className="field__label">فایل تصویر</span>
                  <p className="field__hint">
                    PNG، JPEG یا WebP — حداکثر ۲ مگابایت. ابعاد واقعی خودکار پر می‌شود.
                  </p>
                  <input
                    ref={imageFileRef}
                    className="sr-only"
                    type="file"
                    accept={AD_IMAGE_ACCEPT}
                    onChange={(event) => void handleRequestImage(event)}
                    disabled={uploadImage.isPending}
                  />
                  <div className="ad-image-picker__actions">
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => imageFileRef.current?.click()}
                      disabled={uploadImage.isPending}
                    >
                      {uploadImage.isPending ? 'در حال آپلود…' : content.imageUrl ? 'جایگزینی فایل' : 'انتخاب فایل'}
                    </button>
                    {content.imageUrl && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() =>
                          setContent({ ...content, imageUrl: null, imageWidth: null, imageHeight: null })
                        }
                        disabled={uploadImage.isPending}
                      >
                        حذف تصویر
                      </button>
                    )}
                  </div>
                  {imageUploadError && (
                    <p className="field__error" role="alert">
                      {imageUploadError}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <FormField
              id="edit-image"
              label="یا نشانی تصویر"
              dir="ltr"
              value={content.imageUrl ?? ''}
              onChange={(event) => setContent({ ...content, imageUrl: event.target.value.trim() || null })}
            />
            <FormField
              id="edit-image-width"
              label="عرض تصویر"
              type="number"
              min={1}
              value={content.imageWidth ? String(content.imageWidth) : ''}
              onChange={(event) =>
                setContent({ ...content, imageWidth: event.target.value ? Number(event.target.value) : null })
              }
            />
            <FormField
              id="edit-image-height"
              label="ارتفاع تصویر"
              type="number"
              min={1}
              value={content.imageHeight ? String(content.imageHeight) : ''}
              onChange={(event) =>
                setContent({ ...content, imageHeight: event.target.value ? Number(event.target.value) : null })
              }
            />
            </div>
            <TextareaField
              id="edit-description"
              label="توضیح"
              value={content.description}
              onChange={(event) => setContent({ ...content, description: event.target.value })}
              rows={3}
            />
            {content.imageUrl && (
              <img className="ad-requests-summary__image" src={content.imageUrl} alt="" />
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(meta)}
        title="واگذاری و یادداشت داخلی"
        onClose={() => (updateMeta.isPending || fairAssign.isPending ? null : setMeta(null))}
        footer={
          <>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() =>
                meta &&
                fairAssign.mutate(
                  { id: meta.id, payload: { version: meta.version } },
                  { onSuccess: () => setMeta(null) },
                )
              }
              disabled={updateMeta.isPending || fairAssign.isPending}
            >
              {fairAssign.isPending ? 'در حال انتخاب مسئول…' : 'واگذاری عادلانه'}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setMeta(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() =>
                meta &&
                updateMeta.mutate(
                  {
                    id: meta.id,
                    payload: { assignedTo: assignedTo || null, internalNote, version: meta.version },
                  },
                  { onSuccess: () => setMeta(null) },
                )
              }
              disabled={updateMeta.isPending || fairAssign.isPending}
            >
              ذخیره
            </button>
          </>
        }
      >
        <div className="stack">
          <FormAlert
            fields={fieldErrorsFrom(updateMeta.error)}
            fieldLabels={AD_REQUEST_FIELD_LABELS}
          >
            {updateMeta.error?.message}
          </FormAlert>
          <FormAlert
            fields={fieldErrorsFrom(fairAssign.error)}
            fieldLabels={AD_REQUEST_FIELD_LABELS}
          >
            {fairAssign.error?.message}
          </FormAlert>
          <SelectField
            id="meta-assignee"
            label="مسئول بررسی"
            value={assignedTo}
            onChange={(event) => setAssignedTo(event.target.value)}
            options={(assignees.data?.items ?? []).map((member) => ({
              value: member.id,
              label: `${member.displayName} — ${formatNumber(member.openAssigned)}/${formatNumber(member.capacity)}${
                member.atCapacity ? ' (ظرفیت پر)' : ''
              }`,
            }))}
            placeholder="بدون مسئول"
            hint={
              assignees.data
                ? `ظرفیت هر عضو ${formatNumber(assignees.data.capacity)} درخواست باز است؛ «واگذاری عادلانه» کم‌بارترین عضو با ظرفیت خالی را انتخاب می‌کند.`
                : undefined
            }
          />
          <TextareaField
            id="meta-internal-note"
            label="یادداشت داخلی (برای آگهی‌دهنده دیده نمی‌شود)"
            value={internalNote}
            onChange={(event) => setInternalNote(event.target.value)}
            rows={3}
          />
        </div>
      </Modal>

      <Modal
        open={bulkOpen}
        title="اقدام گروهی"
        onClose={() => (bulk.isPending ? null : setBulkOpen(false))}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setBulkOpen(false)}>
              انصراف
            </button>
            <button type="button" className="btn btn--primary" onClick={submitBulk} disabled={bulk.isPending}>
              {bulk.isPending ? 'در حال اجرا…' : 'اجرا'}
            </button>
          </>
        }
      >
        <div className="stack">
          <FormAlert fields={fieldErrorsFrom(bulk.error)} fieldLabels={AD_REQUEST_FIELD_LABELS}>
            {bulk.error?.message}
          </FormAlert>
          <SelectField
            id="bulk-action"
            label="اقدام"
            value={bulkAction}
            onChange={(event) => setBulkAction(event.target.value as typeof bulkAction)}
            options={[
              { value: 'approve', label: 'تأیید و انتشار' },
              { value: 'needs_info', label: 'درخواست اطلاعات' },
              { value: 'reject', label: 'رد' },
            ]}
          />
          {bulkAction === 'reject' && (
            <SelectField
              id="bulk-reason"
              label="دلیل رد"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              options={REJECTION_REASONS}
              placeholder="انتخاب کنید"
            />
          )}
          {bulkAction !== 'approve' && (
            <TextareaField
              id="bulk-note"
              label="توضیح"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
            />
          )}
          {bulkAction === 'approve' && (
            <p className="muted">
              مواردی که جایگاهشان پر است یا قالبشان سازگار نیست رد می‌شوند و در نتیجه گزارش می‌شوند.
            </p>
          )}
        </div>
      </Modal>

      <Modal open={Boolean(preview)} title="پیش‌نمایش آگهی" size="lg" onClose={() => setPreview(null)}>
        {preview && (
          <div className="ad-requests-summary">
            {preview.imageUrl && (
              <div className="ad-preview__frames">
                <div className="ad-preview__device ad-preview__device--desktop" dir="rtl">
                  <span className="ad-preview__label">دسکتاپ · ۱۲۸۰px</span>
                  <img className="ad-requests-summary__image" src={preview.imageUrl} alt="" />
                </div>
                <div className="ad-preview__device ad-preview__device--mobile" dir="rtl">
                  <span className="ad-preview__label">موبایل · ۳۹۰px</span>
                  <img className="ad-requests-summary__image" src={preview.imageUrl} alt="" />
                </div>
              </div>
            )}
            <div className="ad-requests-summary__grid">
              <dt>عنوان</dt>
              <dd>{preview.title || '—'}</dd>
              <dt>برند</dt>
              <dd>{preview.advertiserName}</dd>
              <dt>جایگاه</dt>
              <dd>{preview.placementLabel ?? 'بعد از تماس تعیین می‌شود'}</dd>
              <dt>قالب</dt>
              <dd>{preview.type ? AD_TYPE_LABELS[preview.type] : '—'}</dd>
              <dt>مقصد</dt>
              <dd dir="ltr">{preview.targetUrl || '—'}</dd>
              <dt>نام تماس</dt>
              <dd>{preview.contactName || '—'}</dd>
              <dt>تلفن</dt>
              <dd dir="ltr">{preview.contactPhone || '—'}</dd>
              <dt>ایمیل</dt>
              <dd dir="ltr">{preview.contactEmail || '—'}</dd>
              {preview.message && (
                <>
                  <dt>پیام</dt>
                  <dd>{preview.message}</dd>
                </>
              )}
              <dt>ثبت</dt>
              <dd>{formatDateTime(preview.createdAt)}</dd>
            </div>
            {preview.description && <p>{preview.description}</p>}
            {preview.duplicateOf && (
              <FormAlert tone="info">
                این درخواست، ارسال تکراری همین فرستنده است.{' '}
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    setSearch(preview.advertiserName)
                    setPreview(null)
                    resetToFirstPage()
                  }}
                >
                  نمایش همهٔ درخواست‌های این فرستنده
                </button>
              </FormAlert>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

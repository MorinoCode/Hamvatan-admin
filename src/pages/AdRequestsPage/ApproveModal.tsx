import { useState } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import { useApproveAdRequest } from '@/hooks/useAdminAdRequests'
import { useAdminAds } from '@/hooks/useAdminAds'
import { useAdRequestConflicts } from '@/hooks/useAdOps'
import { usePlacements } from '@/hooks/usePlacements'
import { checkCreativeImage } from '@/lib/adImageHealth'
import { fieldErrorsFrom } from '@/services/adminService'
import type { AdminAdRequest } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'
import { AD_REQUEST_FIELD_LABELS } from './adRequestShared'

interface ApproveModalProps {
  item: AdminAdRequest
  onClose: () => void
  /** بعد از تأیید موفق: پیام اعلام وضعیت برای screen reader */
  onResolved: (id: string, message: string) => void
}

/** مودال تأیید و زمان‌بندی انتشار: پیش‌بررسی ظرفیت، آگهی جایگزین، مبلغ و پیش‌نمایش بنر. */
export default function ApproveModal({ item: approving, onClose, onResolved }: ApproveModalProps) {
  const placements = usePlacements()
  const approveRequest = useApproveAdRequest()
  const approvalAds = useAdminAds({ placement: approving.placement ?? undefined, limit: 50 })

  const [approveStartsAt, setApproveStartsAt] = useState('')
  const [approveDays, setApproveDays] = useState(30)
  const [replaceCreativeId, setReplaceCreativeId] = useState('')
  // اگر مبلغ قبلاً ثبت شده باشد همان، وگرنه قیمت پایه جایگاه پیش‌فرض می‌شود.
  const [agreedAmount, setAgreedAmount] = useState(() => {
    const placement = placements.data?.find((entry) => entry.code === approving.placement)
    return approving.agreedAmount !== null
      ? String(approving.agreedAmount)
      : placement?.basePrice != null
        ? String(placement.basePrice)
        : ''
  })

  const conflicts = useAdRequestConflicts(approving, {
    days: approveDays,
    startsAt: approveStartsAt ? new Date(approveStartsAt).toISOString() : '',
  })

  const activePlacement = placements.data?.find((entry) => entry.code === approving.placement)
  const fullPlacement =
    activePlacement && activePlacement.liveAds >= activePlacement.maxItems ? activePlacement : null
  // پیش‌بررسی تصویر از قاعدهٔ همین جایگاه در دیتابیس (API جایگاه‌ها) ساخته می‌شود؛
  // سرور در تأیید دقیقاً همین قاعده را اعمال می‌کند، پس این هشدار دیگر «فقط
  // اطلاع» نیست و پیام رد شدن همان تأیید را نشان می‌دهد.
  const activeImageRule =
    approving.type && activePlacement ? activePlacement.imageRules?.[approving.type] ?? null : null
  const approveImageHealth = checkCreativeImage(approving, activeImageRule)
  // جایگاه پر است و هنوز آگهی جایگزینی انتخاب نشده؛ تأیید بدون جایگزین ۴۰۹ می‌گیرد.
  const approveNeedsReplacement = Boolean(fullPlacement || conflicts.data?.full) && !replaceCreativeId
  const replacementOptions = (approvalAds.data?.items ?? [])
    .filter((ad) => ad.state !== 'archived')
    .map((ad) => ({ value: ad.id, label: ad.title || ad.id }))

  const submitApprove = () => {
    approveRequest.mutate(
      {
        id: approving.id,
        payload: {
          startsAt: approveStartsAt ? new Date(approveStartsAt).toISOString() : undefined,
          durationDays: approveDays,
          replaceCreativeId: replaceCreativeId || null,
          agreedAmount: agreedAmount.trim() ? Number(agreedAmount) : null,
        },
      },
      {
        onSuccess: () => {
          onResolved(approving.id, `درخواست «${approving.advertiserName}» تأیید و منتشر شد.`)
          onClose()
        },
      },
    )
  }

  return (
    <Modal
      open
      title="تأیید و زمان‌بندی انتشار"
      size="lg"
      onClose={() => (approveRequest.isPending ? null : onClose())}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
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
        {approveImageHealth.warnings.length > 0 && (
          <FormAlert tone="error">
            این تصویر با قواعد جایگاه نمی‌خواند؛ سرور تأیید را با همین پیام رد می‌کند:
            <ul className="ad-approve-image__reasons">
              {approveImageHealth.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </FormAlert>
        )}
        {approving.type === 'banner' && approving.imageUrl && (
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
    </Modal>
  )
}

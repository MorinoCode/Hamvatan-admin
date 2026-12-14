import './AdsPage.css'
import { useMemo, useState } from 'react'
import AdFormModal from '@/components/AdFormModal/AdFormModal'
import Badge from '@/components/Badge/Badge'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import { safeHttpUrl } from '@/utils/safeUrl'
import SelectField from '@/components/SelectField/SelectField'
import {
  AD_STATE_LABELS,
  AD_STATE_OPTIONS,
  AD_STATE_TONE,
  AD_TYPE_LABELS,
  CAMPAIGN_STATUS_LABELS,
  CAMPAIGN_STATUS_TONE,
  placementAccepts,
} from '@/constants/ads'
import { useAdminAds, useDeleteAd, useRestoreAd, useUpdateAd } from '@/hooks/useAdminAds'
import { useAdvertisers } from '@/hooks/useAdvertisers'
import { useExtendCampaign, useCampaigns } from '@/hooks/useCampaigns'
import { useExpiringCampaigns } from '@/hooks/useAdOps'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import { usePlacements } from '@/hooks/usePlacements'
import type { AdminAd, AdminAdFilters, AdState } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'

function AdPreviewCard({ ad }: { ad: AdminAd }) {
  return (
    <div className="ad-preview__card">
      {ad.imageUrl && (
        <img
          className="ad-preview__image"
          src={ad.imageUrl}
          alt=""
          width={ad.imageWidth ?? undefined}
          height={ad.imageHeight ?? undefined}
        />
      )}
      {ad.title && <strong>{ad.title}</strong>}
      {ad.description && <p>{ad.description}</p>}
      <span className="chip">{ad.sponsor || ad.advertiser.name}</span>
      {safeHttpUrl(ad.targetUrl) ? (
        <a href={safeHttpUrl(ad.targetUrl) ?? undefined} target="_blank" rel="noopener noreferrer" dir="ltr">
          {ad.ctaLabel || ad.targetUrl}
        </a>
      ) : (
        <span className="muted">بدون لینک (فقط نمایش)</span>
      )}
    </div>
  )
}

export default function AdsPage() {
  useDocumentTitle('تبلیغات')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [placementFilter, setPlacementFilter] = useState('')
  const [stateFilter, setStateFilter] = useState('')
  const { offset, size, setOffset, setSize } = useListUrlState()

  const [formOpen, setFormOpen] = useState(false)
  const [editingAd, setEditingAd] = useState<AdminAd | null>(null)
  const [deletingAd, setDeletingAd] = useState<AdminAd | null>(null)
  const [previewAd, setPreviewAd] = useState<AdminAd | null>(null)

  const filters = useMemo<AdminAdFilters>(
    () => ({
      q: debouncedSearch.trim() || undefined,
      placement: placementFilter || undefined,
      state: (stateFilter || undefined) as AdState | undefined,
      limit: size,
      offset,
    }),
    [debouncedSearch, placementFilter, stateFilter, offset, size],
  )

  const ads = useAdminAds(filters)
  const placements = usePlacements()
  const advertisers = useAdvertisers()
  const campaigns = useCampaigns()
  const updateAd = useUpdateAd()
  const deleteAd = useDeleteAd()
  const restoreAd = useRestoreAd()
  const extendCampaign = useExtendCampaign()
  const expiring = useExpiringCampaigns(7)

  const placementList = placements.data ?? []
  const total = ads.data?.total ?? 0
  const items = ads.data?.items ?? []
  const advertiserItems = advertisers.data?.items ?? []
  const campaignItems = campaigns.data?.items ?? []

  const openCreate = () => {
    setEditingAd(null)
    setFormOpen(true)
  }

  const openEdit = (ad: AdminAd) => {
    setEditingAd(ad)
    setFormOpen(true)
  }

  const placementLabel = (code: string) =>
    placementList.find((placement) => placement.code === code)?.label ?? code

  const resetToFirstPage = () => setOffset(0)

  return (
    <div className="stack">
      <PageHeader
        title="تبلیغات"
        description="همه آگهی‌هایی که در جایگاه‌های سایت نمایش داده می‌شوند. ویرایش اینجا مستقیماً روی سایت اثر می‌گذارد؛ نیازی به استقرار دوباره نیست."
        action={
          <button
            type="button"
            className="btn btn--primary"
            onClick={openCreate}
            disabled={!advertiserItems.length || !campaignItems.length}
          >
            تبلیغ جدید
          </button>
        }
      />

      {Boolean(expiring.data?.items.length) && (
        <section className="panel ads-expiring">
          <div className="panel__head">
            <div>
              <h2 className="panel__title">کمپین‌های در حال اتمام</h2>
              <p className="panel__hint">
                با پایان «تا تاریخ»، آگهی خودکار از سایت خاموش می‌شود؛ تمدید را همین‌جا انجام دهید.
              </p>
            </div>
          </div>
          {extendCampaign.error && <FormAlert>{extendCampaign.error.message}</FormAlert>}
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>کمپین</th>
                  <th>آگهی‌دهنده</th>
                  <th>پایان</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {expiring.data?.items.map((campaign) => {
                  const ends = campaign.endsInDays ?? 0
                  return (
                    <tr key={campaign.id}>
                      <td className="table__title">{campaign.name}</td>
                      <td>{campaign.advertiserName}</td>
                      <td>
                        {ends < 0 ? (
                          <Badge tone="danger">{formatNumber(Math.abs(ends))} روز پیش تمام شد</Badge>
                        ) : (
                          <Badge tone={ends <= 3 ? 'warning' : 'info'}>{formatNumber(ends)} روز مانده</Badge>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          disabled={extendCampaign.isPending}
                          onClick={() =>
                            extendCampaign.mutate({
                              id: campaign.id,
                              days: 7,
                              version: campaign.version,
                            })
                          }
                        >
                          تمدید ۷ روز
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {advertisers.data?.total === 0 && (
        <FormAlert tone="info">
          برای ساخت تبلیغ، اول یک آگهی‌دهنده و یک کمپین در تب «آگهی‌دهندگان» بسازید.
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
            <label className="field__label" htmlFor="ads-search">
              جست‌وجو
            </label>
            <input
              id="ads-search"
              className="field__control"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                resetToFirstPage()
              }}
              placeholder="عنوان، اسپانسر یا نام کمپین"
            />
          </div>

          <div className="ads-filter">
            <SelectField
              id="ads-filter-placement"
              label="جایگاه"
              value={placementFilter}
              onChange={(event) => {
                setPlacementFilter(event.target.value)
                resetToFirstPage()
              }}
              options={placementList.map((placement) => ({
                value: placement.code,
                label: placement.label,
              }))}
              placeholder="همه جایگاه‌ها"
            />
          </div>

          <div className="ads-filter">
            <SelectField
              id="ads-filter-state"
              label="وضعیت"
              value={stateFilter}
              onChange={(event) => {
                setStateFilter(event.target.value)
                resetToFirstPage()
              }}
              options={AD_STATE_OPTIONS}
              placeholder="همه وضعیت‌ها"
            />
          </div>

          <button
            type="button"
            className="btn btn--ghost btn--sm"
            aria-pressed={stateFilter === 'archived'}
            onClick={() => {
              setStateFilter(stateFilter === 'archived' ? '' : 'archived')
              resetToFirstPage()
            }}
          >
            {stateFilter === 'archived' ? 'بازگشت به فعال' : 'آرشیوها'}
          </button>

          <span className="ads-count muted">{formatNumber(total)} آگهی</span>
        </div>

        {ads.isPending && <PageLoader label="در حال دریافت آگهی‌ها…" />}

        {ads.isError && (
          <div className="ads-alert">
            <FormAlert>دریافت فهرست ممکن نشد: {(ads.error as Error).message}</FormAlert>
          </div>
        )}

        {updateAd.error && (
          <div className="ads-alert">
            <FormAlert>ذخیره تغییر وضعیت ممکن نشد: {updateAd.error.message}</FormAlert>
          </div>
        )}

        {!ads.isPending && items.length === 0 && (
          <EmptyState
            title="آگهی‌ای با این فیلترها نیست"
            description="فیلترها را پاک کنید یا اولین تبلیغ را بسازید."
            action={
              <button
                type="button"
                className="btn btn--primary"
                onClick={openCreate}
                disabled={!advertiserItems.length || !campaignItems.length}
              >
                تبلیغ جدید
              </button>
            }
          />
        )}

        {items.length > 0 && (
          <div className="table-wrap">
            <table className="table ads-table">
              <thead>
                <tr>
                  <th>آگهی</th>
                  <th>جایگاه‌ها</th>
                  <th>کمپین</th>
                  <th>بازه نمایش</th>
                  <th>وضعیت</th>
                  <th>اولویت</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((ad) => (
                  <tr key={ad.id}>
                    <td>
                      <div className="table__cell-main">
                        <span className="table__title">{ad.title || '(بدون عنوان)'}</span>
                        <span className="table__meta">
                          {ad.sponsor || ad.advertiser.name} · {AD_TYPE_LABELS[ad.type]}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="chip-list">
                        {ad.placements.length === 0 && ad.waitlistedPlacements.length === 0 && (
                          <span className="table__meta">بدون جایگاه</span>
                        )}
                        {ad.placements.map((code) => (
                          <span
                            key={code}
                            className={`chip ${
                              placementAccepts(code, ad.type) === false ? 'chip--warn' : ''
                            }`}
                            title={
                              placementAccepts(code, ad.type) === false
                                ? 'قالب این آگهی در این جایگاه نمایش داده نمی‌شود'
                                : placementLabel(code)
                            }
                          >
                            {placementLabel(code)}
                          </span>
                        ))}
                        {ad.waitlistedPlacements.map((code) => (
                          <span
                            key={`wait-${code}`}
                            className="chip chip--warn"
                            title="در صف انتظار؛ با آزاد شدن ظرفیت خودکار فعال می‌شود"
                          >
                            {placementLabel(code)} · صف انتظار
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="table__cell-main">
                        <span>{ad.campaign.name}</span>
                        <Badge tone={CAMPAIGN_STATUS_TONE[ad.campaign.status]}>
                          {CAMPAIGN_STATUS_LABELS[ad.campaign.status]}
                        </Badge>
                      </div>
                    </td>
                    <td className="ads-dates">
                      <span>{formatDateTime(ad.campaign.startsAt)}</span>
                      <span className="table__meta">تا {formatDateTime(ad.campaign.endsAt)}</span>
                    </td>
                    <td>
                      <Badge tone={AD_STATE_TONE[ad.state]}>{AD_STATE_LABELS[ad.state]}</Badge>
                    </td>
                    <td className="mono">{formatNumber(ad.priority)}</td>
                    <td>
                      <div className="table__actions">
                        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPreviewAd(ad)}>
                          پیش‌نمایش
                        </button>
                        {ad.state === 'archived' ? (
                          <button
                            type="button"
                            className="btn btn--primary btn--sm"
                            onClick={() => restoreAd.mutate(ad.id)}
                            disabled={restoreAd.isPending}
                          >
                            بازیابی
                          </button>
                        ) : (
                          <>
                            <button type="button" className="btn btn--ghost btn--sm" onClick={() => openEdit(ad)}>
                              ویرایش
                            </button>
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              onClick={() =>
                                updateAd.mutate({
                                  id: ad.id,
                                  payload: { isActive: !ad.isActive, version: ad.version },
                                })
                              }
                              disabled={updateAd.isPending}
                            >
                              {ad.isActive ? 'خاموش' : 'فعال'}
                            </button>
                            <button
                              type="button"
                              className="btn btn--danger btn--sm"
                              onClick={() => setDeletingAd(ad)}
                            >
                              آرشیو
                            </button>
                          </>
                        )}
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

      <AdFormModal
        open={formOpen}
        ad={editingAd}
        advertisers={advertiserItems}
        campaigns={campaignItems}
        placements={placementList}
        onClose={() => setFormOpen(false)}
      />

      <Modal
        open={Boolean(deletingAd)}
        title="آرشیو آگهی"
        onClose={() => setDeletingAd(null)}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setDeletingAd(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="btn btn--danger"
              disabled={deleteAd.isPending}
              onClick={() => deleteAd.mutate(deletingAd!.id, { onSuccess: () => setDeletingAd(null) })}
            >
              {deleteAd.isPending ? 'در حال آرشیو…' : 'آرشیو آگهی'}
            </button>
          </>
        }
      >
        <p>
          آگهی «{deletingAd?.title || '(بدون عنوان)'}» بایگانی می‌شود و بلافاصله از همه جایگاه‌های
          سایت برداشته می‌شود؛ داده و گزارش‌های قبلی حفظ می‌شوند و بعداً قابل بازیابی است.
        </p>
        <p className="muted">گزارش نمایش و کلیک‌های قبلی حفظ می‌شود.</p>
        <FormAlert>{deleteAd.error?.message}</FormAlert>
      </Modal>

      <Modal open={Boolean(previewAd)} title="پیش‌نمایش آگهی" size="lg" onClose={() => setPreviewAd(null)}>
        {previewAd && (
          <div className="ad-preview">
            <div className="ad-preview__frames">
              <div className="ad-preview__device ad-preview__device--desktop" dir="rtl">
                <span className="ad-preview__label">دسکتاپ · ۱۲۸۰px</span>
                <AdPreviewCard ad={previewAd} />
              </div>
              <div className="ad-preview__device ad-preview__device--mobile" dir="rtl">
                <span className="ad-preview__label">موبایل · ۳۹۰px</span>
                <AdPreviewCard ad={previewAd} />
              </div>
            </div>
            <p className="muted">
              این پیش‌نمایش عرض جایگاه را شبیه‌سازی می‌کند؛ متن و تصویر نهایی با چیدمان سایت رندر می‌شود.
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}

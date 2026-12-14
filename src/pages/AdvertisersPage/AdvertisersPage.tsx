import './AdvertisersPage.css'
import { useState } from 'react'
import AdvertiserFormModal from '@/components/AdvertiserFormModal/AdvertiserFormModal'
import Badge from '@/components/Badge/Badge'
import CampaignFormModal from '@/components/CampaignFormModal/CampaignFormModal'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import SelectField from '@/components/SelectField/SelectField'
import { CAMPAIGN_STATUS_LABELS, CAMPAIGN_STATUS_TONE } from '@/constants/ads'
import { useAdvertisers } from '@/hooks/useAdvertisers'
import { safeHttpUrl } from '@/utils/safeUrl'
import { useCampaigns, useDuplicateCampaign, useExtendCampaign } from '@/hooks/useCampaigns'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import type { AdminAdvertiser, AdminCampaign } from '@/types'
import { formatDate, formatDateTime, formatNumber } from '@/utils/format'

export default function AdvertisersPage() {
  useDocumentTitle('آگهی‌دهندگان و کمپین‌ها')

  const advertiserPage = useListUrlState('advertiser')
  const campaignPage = useListUrlState('campaign')
  const advertisers = useAdvertisers({
    limit: advertiserPage.size,
    offset: advertiserPage.offset,
  })
  const [advertiserFilter, setAdvertiserFilter] = useState('')
  const campaigns = useCampaigns({
    ...(advertiserFilter ? { advertiserId: advertiserFilter } : {}),
    limit: campaignPage.size,
    offset: campaignPage.offset,
  })
  const advertiserItems = advertisers.data?.items ?? []
  const campaignItems = campaigns.data?.items ?? []
  const duplicateCampaign = useDuplicateCampaign()
  const extendCampaign = useExtendCampaign()

  const [advertiserModalOpen, setAdvertiserModalOpen] = useState(false)
  const [editingAdvertiser, setEditingAdvertiser] = useState<AdminAdvertiser | null>(null)
  const [campaignModalOpen, setCampaignModalOpen] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<AdminCampaign | null>(null)

  const openAdvertiserModal = (advertiser: AdminAdvertiser | null) => {
    setEditingAdvertiser(advertiser)
    setAdvertiserModalOpen(true)
  }

  const openCampaignModal = (campaign: AdminCampaign | null) => {
    setEditingCampaign(campaign)
    setCampaignModalOpen(true)
  }

  return (
    <div className="stack">
      <PageHeader
        title="آگهی‌دهندگان و کمپین‌ها"
        description="هر آگهی زیر یک کمپین و هر کمپین زیر یک آگهی‌دهنده تعریف می‌شود. بازه و وضعیت کمپین، شرط نمایش آگهی در سایت است."
        action={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => openAdvertiserModal(null)}>
              آگهی‌دهنده جدید
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => openCampaignModal(null)}
              disabled={!advertiserItems.length}
            >
              کمپین جدید
            </button>
          </>
        }
      />

      {/* --- آگهی‌دهندگان ------------------------------------------------- */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">آگهی‌دهندگان</h2>
            <p className="panel__hint">نام نمایشی، راه تماس و سایت مشتری.</p>
          </div>
          <span className="muted">{formatNumber(advertisers.data?.total ?? 0)} مورد</span>
        </div>

        {advertisers.isPending && <PageLoader label="در حال دریافت آگهی‌دهندگان…" />}

        {advertisers.isError && (
          <div className="page-inline-alert">
            <FormAlert>دریافت فهرست ممکن نشد: {(advertisers.error as Error).message}</FormAlert>
          </div>
        )}

        {advertisers.data?.total === 0 && (
          <EmptyState
            title="هنوز آگهی‌دهنده‌ای ثبت نشده"
            description="برای ساخت اولین آگهی، ابتدا یک آگهی‌دهنده و بعد یک کمپین بسازید."
            action={
              <button type="button" className="btn btn--primary" onClick={() => openAdvertiserModal(null)}>
                افزودن آگهی‌دهنده
              </button>
            }
          />
        )}

        {Boolean(advertiserItems.length) && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>نام</th>
                  <th>تماس</th>
                  <th>کمپین</th>
                  <th>آگهی</th>
                  <th>ساخته‌شده</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {advertiserItems.map((advertiser) => (
                  <tr key={advertiser.id}>
                    <td className="table__title">{advertiser.name}</td>
                    <td>
                      <div className="table__cell-main">
                        <span className="mono table__meta">{advertiser.contactEmail || '—'}</span>
                        {safeHttpUrl(advertiser.websiteUrl) && (
                          <a
                            className="advertisers__link mono"
                            href={safeHttpUrl(advertiser.websiteUrl) ?? undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {advertiser.websiteUrl}
                          </a>
                        )}
                      </div>
                    </td>
                    <td>{formatNumber(advertiser.campaignCount)}</td>
                    <td>{formatNumber(advertiser.creativeCount)}</td>
                    <td className="nowrap table__meta">{formatDate(advertiser.createdAt)}</td>
                    <td>
                      <div className="table__actions">
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => openAdvertiserModal(advertiser)}
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => {
                            setAdvertiserFilter(advertiser.id)
                            openCampaignModal(null)
                          }}
                        >
                          کمپین جدید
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
          offset={advertiserPage.offset}
          size={advertiserPage.size}
          total={advertisers.data?.total ?? 0}
          onOffsetChange={advertiserPage.setOffset}
          onSizeChange={advertiserPage.setSize}
        />
      </section>

      {/* --- کمپین‌ها ---------------------------------------------------- */}
      <section className="panel">
        <div className="panel__head">
          <div>
            <h2 className="panel__title">کمپین‌ها</h2>
            <p className="panel__hint">وضعیت «فعال» + بازه زمانی = آگهی روی سایت دیده می‌شود.</p>
          </div>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => openCampaignModal(null)}
            disabled={!advertiserItems.length}
          >
            کمپین جدید
          </button>
        </div>

        <div className="toolbar">
          <div className="toolbar__grow">
            <SelectField
              id="campaign-filter-advertiser"
              label="فیلتر آگهی‌دهنده"
              value={advertiserFilter}
              onChange={(event) => {
                setAdvertiserFilter(event.target.value)
                campaignPage.setOffset(0)
              }}
              options={advertiserItems.map((item) => ({ value: item.id, label: item.name }))}
              placeholder="همه آگهی‌دهندگان"
            />
          </div>
        </div>

        {campaigns.isPending && <PageLoader label="در حال دریافت کمپین‌ها…" />}

        {campaigns.isError && (
          <div className="page-inline-alert">
            <FormAlert>دریافت کمپین‌ها ممکن نشد: {(campaigns.error as Error).message}</FormAlert>
          </div>
        )}

        {campaigns.data?.total === 0 && !campaigns.isPending && (
          <EmptyState
            title="کمپینی ثبت نشده"
            description="آگهی‌ها همیشه زیر یک کمپین ساخته می‌شوند؛ اول کمپین بسازید."
          />
        )}

        {Boolean(campaignItems.length) && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>کمپین</th>
                  <th>آگهی‌دهنده</th>
                  <th>وضعیت</th>
                  <th>بازه</th>
                  <th>آگهی</th>
                  <th>بودجه</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {campaignItems.map((campaign) => (
                  <tr key={campaign.id}>
                    <td className="table__title">{campaign.name}</td>
                    <td>{campaign.advertiserName}</td>
                    <td>
                      <Badge tone={CAMPAIGN_STATUS_TONE[campaign.status]}>
                        {CAMPAIGN_STATUS_LABELS[campaign.status]}
                      </Badge>
                    </td>
                    <td className="campaign-dates">
                      <span>{formatDateTime(campaign.startsAt)}</span>
                      <span className="table__meta">تا {formatDateTime(campaign.endsAt)}</span>
                    </td>
                    <td className="nowrap">
                      {formatNumber(campaign.activeCreativeCount)} / {formatNumber(campaign.creativeCount)}
                    </td>
                    <td className="nowrap">
                      {campaign.budgetTotal === null ? '—' : formatNumber(campaign.budgetTotal)}
                    </td>
                    <td>
                      <div className="table__actions">
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => openCampaignModal(campaign)}
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => duplicateCampaign.mutate(campaign.id)}
                          disabled={duplicateCampaign.isPending}
                        >
                          کپی
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() =>
                            extendCampaign.mutate({ id: campaign.id, days: 30, version: campaign.version })
                          }
                          disabled={extendCampaign.isPending}
                        >
                          +۳۰ روز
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
          offset={campaignPage.offset}
          size={campaignPage.size}
          total={campaigns.data?.total ?? 0}
          onOffsetChange={campaignPage.setOffset}
          onSizeChange={campaignPage.setSize}
        />
      </section>

      <AdvertiserFormModal
        open={advertiserModalOpen}
        advertiser={editingAdvertiser}
        onClose={() => setAdvertiserModalOpen(false)}
      />

      <CampaignFormModal
        open={campaignModalOpen}
        campaign={editingCampaign}
        advertisers={advertiserItems}
        defaultAdvertiserId={advertiserFilter || undefined}
        onClose={() => setCampaignModalOpen(false)}
      />
    </div>
  )
}

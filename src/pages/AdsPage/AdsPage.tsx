import './AdsPage.css'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AdFormModal from '@/components/AdFormModal/AdFormModal'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import DataTable from '@/components/DataTable/DataTable'
import EmptyState from '@/components/EmptyState/EmptyState'
import FilterBar from '@/components/FilterBar/FilterBar'
import FormAlert from '@/components/FormAlert/FormAlert'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import SelectField from '@/components/SelectField/SelectField'
import AdPreviewModal from './AdPreviewModal'
import AdTableRow from './AdTableRow'
import ExpiringCampaignsPanel from './ExpiringCampaignsPanel'
import { AD_STATE_OPTIONS, sortPlacementsByPage } from '@/constants/ads'
import { ROUTES } from '@/config/routes'
import { useAdminAds, useDeleteAd, useRestoreAd, useUpdateAd } from '@/hooks/useAdminAds'
import { useAdvertisers } from '@/hooks/useAdvertisers'
import { useExpiringCampaigns, useExtendCampaign } from '@/hooks/useAdOps'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import { usePlacements } from '@/hooks/usePlacements'
import type { AdminAd, AdminAdFilters, AdState } from '@/types'
import { formatNumber } from '@/utils/format'

// ستون‌های جدول؛ بیرون از کامپوننت تا در هر رندر ساخته نشود.
const TABLE_COLUMNS_2 = [
  { key: 'آگهی', label: 'تبلیغ' },
  { key: 'جایگاه‌ها', label: 'جایگاه‌ها' },
  { key: 'بازه نمایش', label: 'بازه نمایش' },
  { key: 'وضعیت', label: 'وضعیت' },
  { key: 'actions', label: '' },
]

export default function AdsPage() {
  useDocumentTitle('بنرها')

  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(() => searchParams.get('q') ?? '')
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
  const updateAd = useUpdateAd()
  const deleteAd = useDeleteAd()
  const restoreAd = useRestoreAd()
  const extendCampaign = useExtendCampaign()
  const expiring = useExpiringCampaigns(7)

  const placementList = useMemo(
    () => sortPlacementsByPage(placements.data ?? []),
    [placements.data],
  )
  const total = ads.data?.total ?? 0
  const items = ads.data?.items ?? []
  const advertiserItems = advertisers.data?.items ?? []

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
        title="بنرها"
        action={
          <>
            <Link className="btn btn--ghost" to={ROUTES.placements}>
              تنظیم جایگاه‌ها
            </Link>
            <button
              type="button"
              className="btn btn--primary"
              onClick={openCreate}
            >
              تبلیغ جدید
            </button>
          </>
        }
      />

      <ExpiringCampaignsPanel
        items={expiring.data?.items ?? []}
        errorMessage={extendCampaign.error?.message}
        pending={extendCampaign.isPending}
        onExtend={(campaign) =>
          extendCampaign.mutate({
            id: campaign.id,
            days: 7,
            version: campaign.version,
          })
        }
      />

      {/* div نه form: Pagination داخل این پنل یک <form> برای «پرش به صفحه» دارد. */}
      <div className="panel">
        <div className="panel__head">
          <h2 className="panel__title">
            {stateFilter === 'archived' ? 'تبلیغ‌های آرشیوشده' : 'همهٔ تبلیغ‌ها'}
          </h2>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            resetToFirstPage()
          }}
        >
        <FilterBar
          filters={
            <>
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
            </>
          }
          trailing={
            <>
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
            </>
          }
        >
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
              placeholder="عنوان، مشتری یا اسپانسر"
            />
        </FilterBar>
        </form>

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

        {restoreAd.error && (
          <div className="ads-alert">
            <FormAlert>بازیابی آگهی ممکن نشد: {restoreAd.error.message}</FormAlert>
          </div>
        )}

        {!ads.isPending && items.length === 0 && (
          <EmptyState
            title="تبلیغی با این فیلترها نیست"
            action={
              <button
                type="button"
                className="btn btn--primary"
                onClick={openCreate}
              >
                تبلیغ جدید
              </button>
            }
          />
        )}

        {items.length > 0 && (
          <DataTable columns={TABLE_COLUMNS_2} className="ads-table">
            {items.map((ad) => (
              <AdTableRow
                key={ad.id}
                ad={ad}
                placementLabel={placementLabel}
                updatePending={updateAd.isPending}
                restorePending={restoreAd.isPending}
                onPreview={setPreviewAd}
                onEdit={openEdit}
                onToggleActive={(target) =>
                  updateAd.mutate({
                    id: target.id,
                    payload: { isActive: !target.isActive, version: target.version },
                  })
                }
                onRestore={(id) => restoreAd.mutate(id)}
                onArchive={setDeletingAd}
              />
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
      </div>

      <AdFormModal
        open={formOpen}
        ad={editingAd}
        advertisers={advertiserItems}
        placements={placementList}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingAd)}
        title="آرشیو آگهی"
        confirmLabel="آرشیو آگهی"
        pendingLabel="در حال آرشیو…"
        isPending={deleteAd.isPending}
        error={deleteAd.error?.message}
        onConfirm={() => deleteAd.mutate(deletingAd!.id, { onSuccess: () => setDeletingAd(null) })}
        onClose={() => setDeletingAd(null)}
      >
        <p>
          آگهی «{deletingAd?.title || '(بدون عنوان)'}» بایگانی می‌شود و بلافاصله از همه جایگاه‌های
          سایت برداشته می‌شود؛ داده و گزارش‌های قبلی حفظ می‌شوند و بعداً قابل بازیابی است.
        </p>
        <p className="muted">گزارش نمایش و کلیک‌های قبلی حفظ می‌شود.</p>
      </ConfirmDialog>

      <AdPreviewModal ad={previewAd} onClose={() => setPreviewAd(null)} />
    </div>
  )
}

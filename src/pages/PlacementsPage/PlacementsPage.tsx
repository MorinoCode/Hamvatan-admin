import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import DataTable from '@/components/DataTable/DataTable'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import PlacementRow from '@/components/PlacementRow/PlacementRow'
import { ROUTES } from '@/config/routes'
import { groupPlacementsByPage } from '@/constants/ads'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { usePlacements, useUpdatePlacement } from '@/hooks/usePlacements'
import { formatNumber } from '@/utils/format'

const TABLE_COLUMNS = [
  { key: 'جایگاه', label: 'جایگاه' },
  { key: 'وضعیت فعلی', label: 'وضعیت فعلی' },
  { key: 'حداکثر هم‌زمان', label: 'حداکثر هم‌زمان' },
  { key: 'قیمت هفتگی', label: 'قیمت هفتگی (کرون)' },
  { key: 'قیمت ماهانه', label: 'قیمت ماهانه (کرون)' },
  { key: 'actions', label: 'نمایش در سایت' },
]

export default function PlacementsPage() {
  useDocumentTitle('جایگاه‌های تبلیغ')

  const placements = usePlacements()
  const updatePlacement = useUpdatePlacement()
  const grouped = useMemo(
    () => groupPlacementsByPage(placements.data ?? []),
    [placements.data],
  )

  return (
    <div className="stack">
      <PageHeader
        title="جایگاه‌های تبلیغ"
        action={
          <Link className="btn btn--ghost" to={ROUTES.ads}>
            بازگشت به بنرها
          </Link>
        }
      />

      <FormAlert>{updatePlacement.error?.message}</FormAlert>

      {placements.isPending && <PageLoader label="در حال دریافت جایگاه‌ها…" />}

      {placements.isError && (
        <FormAlert>دریافت جایگاه‌ها ممکن نشد: {(placements.error as Error).message}</FormAlert>
      )}

      {placements.data?.length === 0 && (
        <EmptyState
          title="هنوز جایگاهی ثبت نشده"
          description="جایگاه‌ها هنگام راه‌اندازی سایت ساخته می‌شوند."
        />
      )}

      {grouped.map((group) => (
        <section key={group.id} className="panel">
          <div className="panel__head">
            <h2 className="panel__title">{group.label}</h2>
            <span className="muted">{formatNumber(group.items.length)} جایگاه</span>
          </div>
          <DataTable columns={TABLE_COLUMNS}>
            {group.items.map((placement) => (
              <PlacementRow
                key={`${placement.code}:${placement.maxItems}:${placement.isActive}:${placement.basePrice ?? ''}:${placement.monthlyPrice ?? ''}`}
                placement={placement}
                saving={
                  updatePlacement.isPending && updatePlacement.variables?.code === placement.code
                }
                error={
                  updatePlacement.variables?.code === placement.code
                    ? updatePlacement.error?.message
                    : undefined
                }
                onSave={(patch) => updatePlacement.mutate({ code: placement.code, patch })}
              />
            ))}
          </DataTable>
        </section>
      ))}
    </div>
  )
}

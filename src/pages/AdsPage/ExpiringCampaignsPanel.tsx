import Badge from '@/components/Badge/Badge'
import DataTable from '@/components/DataTable/DataTable'
import FormAlert from '@/components/FormAlert/FormAlert'
import type { AdminCampaign } from '@/types'
import { formatNumber } from '@/utils/format'

const EXPIRING_COLUMNS = [
  { key: 'عنوان', label: 'عنوان' },
  { key: 'مشتری', label: 'مشتری' },
  { key: 'پایان', label: 'پایان' },
  { key: 'actions', label: '' },
]

interface ExpiringCampaignsPanelProps {
  items: AdminCampaign[]
  errorMessage?: string
  pending: boolean
  onExtend: (campaign: AdminCampaign) => void
}

export default function ExpiringCampaignsPanel({
  items,
  errorMessage,
  pending,
  onExtend,
}: ExpiringCampaignsPanelProps) {
  if (!items.length) return null

  return (
    <section className="panel ads-expiring">
      <div className="panel__head">
        <h2 className="panel__title">تبلیغ‌های در حال اتمام</h2>
      </div>
      {errorMessage && <FormAlert>{errorMessage}</FormAlert>}
      <DataTable columns={EXPIRING_COLUMNS}>
        {items.map((campaign) => {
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
                  disabled={pending}
                  onClick={() => onExtend(campaign)}
                >
                  تمدید ۷ روز
                </button>
              </td>
            </tr>
          )
        })}
      </DataTable>
    </section>
  )
}

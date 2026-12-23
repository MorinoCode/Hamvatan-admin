import { useState } from 'react'
import Badge from '@/components/Badge/Badge'
import FormAlert from '@/components/FormAlert/FormAlert'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import StepUpPrompt from '@/components/StepUpPrompt/StepUpPrompt'
import { useAuth } from '@/hooks/useAuth'
import { useAdReport } from '@/hooks/useAdminOps'
import { useCampaignReportLink } from '@/hooks/useAdOps'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { ApiError } from '@/services/apiClient'
import { absoluteApiUrl, downloadAdReportCsv } from '@/services/adminService'
import { formatNumber, formatPercent } from '@/utils/format'

function isoDay(offsetDays: number) {
  return new Date(Date.now() - offsetDays * 86_400_000).toISOString().slice(0, 10)
}

export default function ReportsPage() {
  useDocumentTitle('آمار تبلیغات')
  const [from, setFrom] = useState(isoDay(29))
  const [to, setTo] = useState(isoDay(0))
  const report = useAdReport({ from, to })
  const { user } = useAuth()
  const canShare = user?.role === 'admin'
  const data = report.data
  const [csvError, setCsvError] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [stepUpAction, setStepUpAction] = useState<{ type: 'csv' } | { type: 'share'; campaignId: string } | null>(
    null,
  )
  const reportLink = useCampaignReportLink()
  const [shareUrl, setShareUrl] = useState('')

  async function shareReport(campaignId: string) {
    setShareUrl('')
    setCsvError('')
    try {
      const link = await reportLink.mutateAsync({ id: campaignId, days: 30 })
      setShareUrl(absoluteApiUrl(link.path))
      setStepUpAction(null)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'step_up_required') {
        setStepUpAction({ type: 'share', campaignId })
      } else {
        setCsvError(error instanceof Error ? error.message : 'ساخت لینک گزارش ممکن نشد')
      }
    }
  }

  async function exportCsv() {
    setCsvError('')
    setDownloading(true)
    try {
      const blob = await downloadAdReportCsv({ from, to })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `ad-report-${from}-${to}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setStepUpAction(null)
    } catch (error) {
      // خروجی انبوه تأیید مجدد می‌خواهد؛ فرم را نشان بده و بعد دوباره تلاش کن.
      if (error instanceof ApiError && error.code === 'step_up_required') setStepUpAction({ type: 'csv' })
      else setCsvError(error instanceof Error ? error.message : 'دریافت CSV ممکن نشد')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="stack">
      <PageHeader
        title="آمار تبلیغات"
        description="هر تبلیغ چند بار دیده شده و چند بار رویش کلیک شده. این گزارش را می‌توانید برای مشتری بفرستید. آمار هر روز یک بار به‌روز می‌شود."
      />

      <div className="panel toolbar">
        <div>
          <label className="field__label" htmlFor="report-from">از تاریخ</label>
          <input id="report-from" className="field__control" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </div>
        <div>
          <label className="field__label" htmlFor="report-to">تا تاریخ</label>
          <input id="report-to" className="field__control" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </div>
        <button className="btn btn--ghost" type="button" onClick={() => void exportCsv()} disabled={downloading}>
          {downloading ? 'در حال آماده‌سازی…' : 'دریافت CSV'}
        </button>
      </div>

      {stepUpAction && (
        <StepUpPrompt
          description={
            stepUpAction.type === 'csv'
              ? 'دریافت خروجی CSV داده‌ی تجاری را یک‌جا بیرون می‌برد؛ برای ادامه هویت خود را دوباره تأیید کنید.'
              : 'ساخت لینک عمومی گزارش کمپین تأیید مجدد می‌خواهد؛ برای ادامه هویت خود را دوباره تأیید کنید.'
          }
          onVerified={() => {
            const action = stepUpAction
            setStepUpAction(null)
            if (action.type === 'csv') void exportCsv()
            else void shareReport(action.campaignId)
          }}
        />
      )}
      {csvError && <FormAlert>{csvError}</FormAlert>}

      {report.isPending && <PageLoader label="در حال محاسبه گزارش…" />}
      {report.isError && <FormAlert>دریافت گزارش ممکن نشد: {(report.error as Error).message}</FormAlert>}

      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><span>نمایش</span><strong>{formatNumber(data.totals.impressions)}</strong></div>
            <div className="stat-card"><span>کلیک</span><strong>{formatNumber(data.totals.clicks)}</strong></div>
            <div className="stat-card"><span>نرخ کلیک</span><strong>{formatPercent(data.totals.ctr / 100)}</strong></div>
            <div className="stat-card">
              <span>درآمد توافق‌شده</span>
              <strong>{formatNumber(data.revenue.total)}</strong>
            </div>
          </div>

          {shareUrl && (
            <div className="panel stack">
              <p className="muted">
                لینک گزارش ساخته شد (۳۰ روز، ۳۰ روز اعتبار). این نشانی را برای آگهی‌دهنده بفرستید؛
                فقط آمار همان کمپین را نشان می‌دهد.
              </p>
              <input className="field__control" dir="ltr" readOnly value={shareUrl} onFocus={(event) => event.currentTarget.select()} />
              <div>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setShareUrl('')}>
                  بستن
                </button>
              </div>
            </div>
          )}

          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">کمپین‌ها</h2>
            </div>
            {data.campaigns.length === 0 ? (
              <p className="muted">در این بازه آماری ثبت نشده است.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>کمپین</th><th>آگهی‌دهنده</th><th>نمایش</th><th>کلیک</th><th>CTR</th><th>وضعیت داده</th>{canShare && <th />}</tr></thead>
                  <tbody>
                    {data.campaigns.map((row) => (
                      <tr key={row.id}>
                        <td>{row.name}</td>
                        <td>{row.advertiserName}</td>
                        <td>{formatNumber(row.impressions)}</td>
                        <td>{formatNumber(row.clicks)}</td>
                        <td>{formatPercent(row.ctr / 100)}</td>
                        <td>
                          {row.suspicious ? (
                            <Badge tone="warning" >
                              CTR مشکوک · {formatNumber(row.rejectedEvents)} رویداد ردشده
                            </Badge>
                          ) : (
                            <Badge tone="success">عادی</Badge>
                          )}
                        </td>
                        {canShare && (
                          <td>
                            {/* همون الگوی بقیهٔ جدول‌ها: دکمه در `table__actions` تا
                                در عرض‌های باریک به لبهٔ دید بچسبد و با اسکرول افقی
                                از دست نرود. */}
                            <div className="table__actions">
                              <button
                                type="button"
                                className="btn btn--ghost btn--sm"
                                disabled={reportLink.isPending}
                                onClick={() => void shareReport(row.id)}
                              >
                                لینک گزارش
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">جایگاه‌ها</h2>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>جایگاه</th><th>نمایش</th><th>کلیک</th><th>CTR</th></tr></thead>
                <tbody>
                  {data.placements.map((row) => (
                    <tr key={row.code}>
                      <td>{row.label}</td>
                      <td>{formatNumber(row.impressions)}</td>
                      <td>{formatNumber(row.clicks)}</td>
                      <td>{formatPercent(row.ctr / 100)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">کریتیوها</h2>
            </div>
            {data.creatives.length === 0 ? (
              <p className="muted">آماری برای کریتیوها ثبت نشده است.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>آگهی</th><th>کمپین</th><th>قالب</th><th>نمایش</th><th>کلیک</th><th>CTR</th></tr></thead>
                  <tbody>
                    {data.creatives.map((row) => (
                      <tr key={row.id}>
                        <td>{row.title || '(بدون عنوان)'}</td>
                        <td>{row.campaignName}</td>
                        <td>{row.type}</td>
                        <td>{formatNumber(row.impressions)}</td>
                        <td>{formatNumber(row.clicks)}</td>
                        <td>{formatPercent(row.ctr / 100)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">درآمد هر جایگاه</h2>
            </div>
            {data.revenue.byPlacement.length === 0 ? (
              <p className="muted">در این بازه درآمد تأییدشده‌ای ثبت نشده است.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>جایگاه</th><th>تعداد قرارداد</th><th>مبلغ (کرون)</th></tr></thead>
                  <tbody>
                    {data.revenue.byPlacement.map((row) => (
                      <tr key={row.code}>
                        <td>{row.label}</td>
                        <td>{formatNumber(row.deals)}</td>
                        <td>{formatNumber(row.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">روند روزانه</h2>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>روز</th><th>نمایش</th><th>کلیک</th></tr></thead>
                <tbody>
                  {data.series.map((row) => (
                    <tr key={row.day}>
                      <td dir="ltr">{row.day}</td>
                      <td>{formatNumber(row.impressions)}</td>
                      <td>{formatNumber(row.clicks)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}

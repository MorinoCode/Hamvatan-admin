import './DashboardPage.css'
import { Link } from 'react-router-dom'
import AttentionPanel from '@/components/AttentionPanel/AttentionPanel'
import Badge from '@/components/Badge/Badge'
import DataTable from '@/components/DataTable/DataTable'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import GettingStarted from '@/components/GettingStarted/GettingStarted'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import StatCard from '@/components/StatCard/StatCard'
import { canOpenRoute } from '@/config/access'
import { ROUTES } from '@/config/routes'
import { useAuth } from '@/hooks/useAuth'
import { useDashboard } from '@/hooks/useDashboard'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { formatNumber, formatPercent } from '@/utils/format'

// ستون‌های جدول؛ بیرون از کامپوننت تا در هر رندر ساخته نشود.
const TABLE_COLUMNS = [
  { key: 'جایگاه', label: 'جایگاه' },
  { key: 'کد', label: 'کد' },
  { key: 'در حال نمایش', label: 'در حال نمایش' },
  { key: 'سقف', label: 'سقف' },
  { key: 'وضعیت', label: 'وضعیت' },
]

export default function DashboardPage() {
  useDocumentTitle('داشبورد')

  const { user } = useAuth()
  const dashboard = useDashboard()
  const stats = dashboard.data
  // نسبت پوشش ترجمه؛ با صفر خبر، تقسیم بر صفر نمی‌کنیم.
  const coverage =
    stats && stats.counts.news > 0 ? stats.counts.newsSwedish / stats.counts.news : 0

  return (
    <div className="stack">
      <PageHeader
        title="داشبورد"
        description="اول ببینید چه کاری منتظر شماست، بعد وضعیت کلی سایت را."
      />

      {dashboard.isPending && <PageLoader label="در حال دریافت آمار…" />}

      {dashboard.isError && (
        <FormAlert>دریافت آمار ممکن نشد: {(dashboard.error as Error).message}</FormAlert>
      )}

      {stats && (
        <>
          {stats.attention && (
            <AttentionPanel
              counts={stats.attention}
              canOpen={(to) => canOpenRoute(user?.role, to)}
            />
          )}

          <GettingStarted canOpen={(to) => canOpenRoute(user?.role, to)} />

          <section className="stat-grid" aria-label="آمار کلی">
            <StatCard
              label="خبر منتشرشده"
              value={formatNumber(stats.counts.news)}
              hint={`${formatNumber(stats.counts.newsSwedish)} نسخهٔ سوئدی`}
              tone="accent"
            />
            <StatCard label="آگهی کاری فعال" value={formatNumber(stats.counts.jobs)} />
            <StatCard label="آگهی متفرقه فعال" value={formatNumber(stats.counts.classifieds)} />
            <StatCard
              label="تبلیغ در حال نمایش"
              value={formatNumber(stats.counts.liveAds)}
              hint={`${formatNumber(stats.counts.activeCampaigns)} کمپین فعال`}
              tone="accent"
            />
            <StatCard label="نمایش (۳۰ روز)" value={formatNumber(stats.events.impressions30d)} />
            <StatCard
              label="کلیک (۳۰ روز)"
              value={formatNumber(stats.events.clicks30d)}
              hint={`نرخ کلیک ${formatPercent(stats.events.ctr)}`}
              tone="success"
            />
          </section>

          {/* پوشش ترجمه: ارزش سئوی سوئدی از تعداد خبرهای ترجمه‌شده می‌آید، نه
              یک نمونه؛ پس عدد و راه رفتن به فهرست خبرهای ترجمه‌نشده همین‌جا است. */}
          <section className="panel">
            <div className="panel__head">
              <div>
                <h2 className="panel__title">پوشش نسخهٔ سوئدی خبر</h2>
                <p className="panel__hint">
                  {formatNumber(stats.counts.newsSwedish)} از{' '}
                  {formatNumber(stats.counts.news)} خبر ترجمهٔ سوئدی کامل (تیتر و خلاصه) دارد —{' '}
                  {formatPercent(coverage)}. هر خبر ترجمه‌شده در گوگل سوئد هم دیده می‌شود.
                </p>
              </div>
              <Link className="btn btn--ghost btn--sm" to={`${ROUTES.news}?swedish=no`}>
                خبرهای بدون ترجمه
              </Link>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <div>
                <h2 className="panel__title">جایگاه‌های تبلیغ</h2>
                <p className="panel__hint">
                  جاهایی از سایت که تبلیغ نشان می‌دهند و چند تبلیغ در هر کدام فعال است.
                </p>
              </div>
              <Link className="btn btn--ghost btn--sm" to={ROUTES.placements}>
                تنظیم جایگاه‌ها
              </Link>
            </div>

            <DataTable columns={TABLE_COLUMNS}>
                  {stats.placements.map((placement) => (
              <tr key={placement.code}>
                <td className="table__title">{placement.label}</td>
                <td className="mono table__meta">{placement.code}</td>
                <td>{formatNumber(placement.liveAds)}</td>
                <td>{formatNumber(placement.maxItems)}</td>
                <td>
                  {placement.isActive ? (
                    <Badge tone="success">فعال</Badge>
                  ) : (
                    <Badge tone="muted">غیرفعال</Badge>
                  )}
                </td>
              </tr>
                  ))}
            </DataTable>
          </section>

          <section className="dashboard-note">
            <h2>تغییرات کی در سایت دیده می‌شود؟</h2>
            <p>
              هر چیزی که در این پنل ذخیره کنید حداکثر حدود یک دقیقه بعد در سایت دیده می‌شود؛
              کار دیگری لازم نیست.
            </p>
          </section>
        </>
      )}

      {stats && stats.placements.length === 0 && (
        <EmptyState
          title="هنوز جایگاه تبلیغی تعریف نشده"
          description="جایگاه‌ها جاهایی از سایت‌اند که تبلیغ نشان می‌دهند و هنگام راه‌اندازی سایت ساخته می‌شوند. اگر این پیام را می‌بینید، به پشتیبان فنی خبر دهید."
        />
      )}
    </div>
  )
}

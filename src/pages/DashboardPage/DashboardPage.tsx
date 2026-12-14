import './DashboardPage.css'
import { Link } from 'react-router-dom'
import Badge from '@/components/Badge/Badge'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import StatCard from '@/components/StatCard/StatCard'
import { ROUTES } from '@/config/routes'
import { useDashboard } from '@/hooks/useDashboard'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { formatNumber, formatPercent } from '@/utils/format'

export default function DashboardPage() {
  useDocumentTitle('داشبورد')

  const dashboard = useDashboard()
  const stats = dashboard.data
  // نسبت پوشش ترجمه؛ با صفر خبر، تقسیم بر صفر نمی‌کنیم.
  const coverage =
    stats && stats.counts.news > 0 ? stats.counts.newsSwedish / stats.counts.news : 0

  return (
    <div className="stack">
      <PageHeader
        title="داشبورد"
        description="نمای کلی محتوا، کمپین‌ها و عملکرد تبلیغات. همه اعداد مستقیم از دیتابیس سایت می‌آیند."
        action={
          <Link className="btn btn--primary" to={ROUTES.ads}>
            مدیریت تبلیغات
          </Link>
        }
      />

      {dashboard.isPending && <PageLoader label="در حال دریافت آمار…" />}

      {dashboard.isError && (
        <FormAlert>دریافت آمار ممکن نشد: {(dashboard.error as Error).message}</FormAlert>
      )}

      {stats && (
        <>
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
                  {formatNumber(stats.counts.news)} خبر منتشرشده هر دو فیلد سوئدی (تیتر و
                  خلاصه) را دارد — {formatPercent(coverage)}. خبر بدون ترجمهٔ کامل هیچ نشانی
                  /sv، هیچ hreflang=sv و هیچ ورودی دوم در نقشهٔ سایت ندارد؛ پس هر خبر ترجمه‌شده
                  یک صفحهٔ ایندکس‌شدنی تازه برای کاربران سوئد است.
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
                  هر جایگاه مشخص می‌کند در کدام بخش سایت چند تبلیغ دیده شود.
                </p>
              </div>
              <Link className="btn btn--ghost btn--sm" to={ROUTES.placements}>
                تنظیم جایگاه‌ها
              </Link>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>جایگاه</th>
                    <th>کد</th>
                    <th>در حال نمایش</th>
                    <th>سقف</th>
                    <th>وضعیت</th>
                  </tr>
                </thead>
                <tbody>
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
                </tbody>
              </table>
            </div>
          </section>

          <section className="dashboard-note">
            <h2>تغییرات چطور به سایت می‌رسد؟</h2>
            <p>
              همه جایگاه‌های سایت (مثل <span className="mono">home-hero</span> و{' '}
              <span className="mono">news-bottom</span>) آگهی خود را از{' '}
              <span className="mono">GET /api/ads</span> می‌گیرند؛ هیچ آگهی‌ای در کد سایت
              هاردکد نیست. با ذخیره در این پنل، پاسخ API حداکثر ۱۵ ثانیه بعد تازه می‌شود و
              سایت هم هر ۶۰ ثانیه دوباره دریافت می‌کند؛ نیازی به استقرار دوباره نیست.
            </p>
          </section>
        </>
      )}

      {stats && stats.placements.length === 0 && (
        <EmptyState title="جایگاهی ثبت نشده" description="db/seed.sql را اجرا کنید." />
      )}
    </div>
  )
}

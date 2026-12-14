import { useState } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import SelectField from '@/components/SelectField/SelectField'
import { SEARCH_GAP_DAYS, SEARCH_SCOPE_OPTIONS, searchScopeLabel } from '@/constants/searchScopes'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useSearchGaps } from '@/hooks/useSearchGaps'
import type { SearchScope } from '@/types'
import { formatDateTime, formatNumber, formatPercent } from '@/utils/format'

// هیچ کنترلی برای حذف/ویرایش این‌جا نیست: آمار فقط خواندنی است و از مسیر
// عمومی ثبت می‌شود. ارزش صفحه این است که نشان دهد کاربر چه چیزی را جست‌وجو
// کرده و پیدا نکرده تا محتوا/دسته/مترادف اضافه شود.
export default function SearchGapsPage() {
  useDocumentTitle('کیفیت جست‌وجو')
  const [scope, setScope] = useState<SearchScope | ''>('')
  const [days, setDays] = useState<number>(7)
  const report = useSearchGaps({ scope, days })
  const data = report.data

  return (
    <div className="stack">
      <PageHeader
        title="کیفیت جست‌وجو"
        description="عبارت‌هایی که در اخبار، آگهی‌های کاری، آگهی‌های متفرقه و کسب‌وکارها جست‌وجو شده‌اند و نتیجه‌ای نداشته‌اند. فقط صفحهٔ اول هر جست‌وجو شمرده می‌شود؛ نه IP و نه شناسهٔ کاربری ذخیره نمی‌شود."
      />

      <div className="panel toolbar">
        <div>
          <SelectField
            id="search-gap-scope"
            label="دامنه"
            value={scope}
            onChange={(event) => setScope(event.target.value as SearchScope | '')}
            options={SEARCH_SCOPE_OPTIONS}
            placeholder="همه"
          />
        </div>
        <div>
          <SelectField
            id="search-gap-days"
            label="بازه"
            value={String(days)}
            onChange={(event) => setDays(Number(event.target.value))}
            options={SEARCH_GAP_DAYS.map((value) => ({ value: String(value), label: `${value} روز` }))}
          />
        </div>
      </div>

      {report.isPending && <PageLoader label="در حال خواندن آمار جست‌وجو…" />}
      {report.isError && (
        <FormAlert>دریافت آمار جست‌وجو ممکن نشد: {(report.error as Error).message}</FormAlert>
      )}

      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span>کل جست‌وجو</span>
              <strong>{formatNumber(data.totals.searches)}</strong>
            </div>
            <div className="stat-card">
              <span>جست‌وجوی بینتیجه</span>
              <strong>{formatNumber(data.totals.zeroResults)}</strong>
            </div>
            <div className="stat-card">
              <span>نرخ بینتیجه</span>
              <strong>{formatPercent(data.totals.zeroRate)}</strong>
            </div>
            <div className="stat-card">
              <span>عبارت‌های یکتا</span>
              <strong>{formatNumber(data.totals.terms)}</strong>
            </div>
          </div>

          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">تفکیک دامنه‌ها</h2>
              <p className="panel__hint">
                {data.days} روز گذشته · {searchScopeLabel(data.scope)}
              </p>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>دامنه</th>
                    <th>جست‌وجو</th>
                    <th>بینتیجه</th>
                    <th>نرخ</th>
                    <th>عبارت یکتا</th>
                  </tr>
                </thead>
                <tbody>
                  {data.scopes.map((row) => (
                    <tr key={row.scope}>
                      <td>{searchScopeLabel(row.scope)}</td>
                      <td>{formatNumber(row.searches)}</td>
                      <td>{formatNumber(row.zeroResults)}</td>
                      <td>{formatPercent(row.zeroRate)}</td>
                      <td>{formatNumber(row.terms)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">عبارت‌های بینتیجه</h2>
              <p className="panel__hint">
                بیشترین تکرار اول؛ دستهٔ خالی یعنی جست‌وجو بدون فیلتر دسته انجام شده است.
              </p>
            </div>
            {data.items.length === 0 ? (
              <p className="muted">
                در این بازه جست‌وجوی بینتیجه‌ای ثبت نشده است؛ یعنی هر جست‌وجو دست‌کم یک
                نتیجه داشته.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>عبارت</th>
                      <th>دامنه</th>
                      <th>دسته</th>
                      <th>جست‌وجو</th>
                      <th>بینتیجه</th>
                      <th>نرخ</th>
                      <th>آخرین بار</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((row) => (
                      <tr key={`${row.scope}:${row.category ?? ''}:${row.term}`}>
                        <td dir="auto">{row.term}</td>
                        <td>{searchScopeLabel(row.scope)}</td>
                        <td>{row.category ?? 'همهٔ دسته‌ها'}</td>
                        <td>{formatNumber(row.searches)}</td>
                        <td>{formatNumber(row.zeroResults)}</td>
                        <td>{formatPercent(row.zeroRate)}</td>
                        <td>{formatDateTime(row.lastSeenAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

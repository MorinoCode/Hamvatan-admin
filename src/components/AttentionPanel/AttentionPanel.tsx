import './AttentionPanel.css'
import { Link } from 'react-router-dom'
import { ATTENTION_ITEMS } from '@/config/attention'
import type { AttentionCounts } from '@/types'
import { formatNumber } from '@/utils/format'

interface AttentionPanelProps {
  counts: AttentionCounts
  /** فقط بخش‌هایی که نقش فعلی اجازهٔ باز کردنشان را دارد. */
  canOpen: (to: string) => boolean
}

export default function AttentionPanel({ counts, canOpen }: AttentionPanelProps) {
  const items = ATTENTION_ITEMS.filter((item) => canOpen(item.to))
  if (items.length === 0) return null

  const total = items.reduce((sum, item) => sum + (counts[item.key] ?? 0), 0)

  return (
    <section className="panel attention" aria-labelledby="attention-title">
      <div className="panel__head">
        <h2 id="attention-title" className="panel__title">
          {total > 0 ? 'منتظر رسیدگی' : 'موردی در انتظار نیست'}
        </h2>
      </div>

      <div className="panel__body">
        <ul className="attention__grid">
          {items.map((item) => {
            const count = counts[item.key] ?? 0
            return (
              <li key={item.key}>
                <Link
                  to={item.to}
                  className={`attention__card${count > 0 ? ' attention__card--pending' : ''}`}
                >
                  <span className="attention__count">{formatNumber(count)}</span>
                  <span className="attention__label">{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

import './EmptyState.css'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  title?: string
  description?: string
  action?: ReactNode
}

export default function EmptyState({
  title = 'فعلاً چیزی اینجا نیست',
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="empty-state empty-state--boxed">
      <h3 className="empty-state__title">{title}</h3>
      {description && <p className="empty-state__description">{description}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  )
}

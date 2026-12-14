import { Link } from 'react-router-dom'
import EmptyState from '@/components/EmptyState/EmptyState'
import { ROUTES } from '@/config/routes'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import './NotFoundPage.css'

export default function NotFoundPage() {
  useDocumentTitle('صفحه پیدا نشد')

  return (
    <div className="not-found-page">
      <EmptyState
        title="این صفحه پیدا نشد"
        description="نشانی را بررسی کنید یا به داشبورد برگردید."
        action={
          <Link className="btn btn--primary" to={ROUTES.dashboard}>
            بازگشت به داشبورد
          </Link>
        }
      />
    </div>
  )
}

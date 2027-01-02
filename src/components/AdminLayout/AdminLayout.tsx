import './AdminLayout.css'
import { Outlet } from 'react-router-dom'
import Sidebar from '@/components/Sidebar/Sidebar'
import Topbar from '@/components/Topbar/Topbar'

/** پوسته پنل: منوی دسته‌بندی‌شده کنار + نوار بالا + محتوای صفحه. */
export default function AdminLayout() {
  return (
    <div className="admin-layout">
      <Sidebar />
      <div className="admin-layout__main">
        <Topbar />
        <main className="admin-layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

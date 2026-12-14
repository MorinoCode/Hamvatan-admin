import { useEffect } from 'react'
import { env } from '@/config/env'

/** عنوان تب مرورگر را تنظیم می‌کند؛ نام پنل همیشه در انتها می‌آید. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${env.appName}` : `${env.appName} | پنل مدیریت`
  }, [title])
}

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import App from '@/App'
import { env } from '@/config/env'
import { authKeys } from '@/hooks/useAuth'
import { queryClient } from '@/lib/queryClient'
import { setUnauthorizedHandler } from '@/services/apiClient'
import '@/style.css'

// با ۴۰۱ روی مسیرهای کاری، کش نشست و داده‌های مدیریتی بلافاصله پاک می‌شود.
setUnauthorizedHandler(() => {
  queryClient.setQueryData(authKeys.me, { user: null })
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'auth' })
})

// عنوان پیش‌فرض تب از همان منبع نام پلتفرم؛ صفحه‌ها بعداً با useDocumentTitle عوضش می‌کنند.
document.title = `${env.appName} | پنل مدیریت`

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('عنصر #root در index.html پیدا نشد')

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)

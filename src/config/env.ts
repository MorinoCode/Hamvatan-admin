// دسترسی به متغیرهای محیطی فقط از این فایل.
function read(key: string, fallback: string): string {
  const value: unknown = import.meta.env[key]
  return typeof value === 'string' ? value : fallback
}

export const env = {
  apiBaseUrl: read('VITE_API_BASE_URL', '/api'),
  // آدرس سایت عمومی، فقط برای لینک «مشاهده سایت» در منو.
  siteUrl: read('VITE_SITE_URL', 'http://localhost:5180'),
  isDev: import.meta.env.DEV,
  // تنها منبع نام پلتفرم در پنل؛ هیچ کامپوننتی نباید نام را هاردکد کند.
  appName: 'Hamvatan.se',
}

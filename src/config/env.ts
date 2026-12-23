// دسترسی به متغیرهای محیطی فقط از این فایل (خواندن ایستا تا Vite در بیلد جایگزینی امن انجام دهد).
export const env = {
  apiBaseUrl:
    typeof import.meta.env.VITE_API_BASE_URL === 'string' ? import.meta.env.VITE_API_BASE_URL : '/api',
  // آدرس سایت عمومی، فقط برای لینک «مشاهده سایت» در منو.
  siteUrl:
    typeof import.meta.env.VITE_SITE_URL === 'string'
      ? import.meta.env.VITE_SITE_URL
      : 'http://localhost:5180',
  isDev: import.meta.env.DEV,
  // تنها منبع نام پلتفرم در پنل؛ هیچ کامپوننتی نباید نام را هاردکد کند.
  appName: 'Hamvatan.se',
}

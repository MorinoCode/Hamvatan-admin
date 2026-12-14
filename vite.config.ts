import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// پنل مدیریت اپ مستقل با همان استک فرانت‌اند است و روی پورت جدا اجرا می‌شود.
// درخواست‌های /api از همان مسیر پروکسی می‌شوند تا کوکی نشست same-origin بماند.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5174,
    host: true,
    fs: {
      allow: [
        fileURLToPath(new URL('.', import.meta.url)),
      ],
    },
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://127.0.0.1:3000',
        changeOrigin: false,
      },
    },
  },
  // پیش‌نمایش باندل ساخته‌شده هم مثل dev باید /api را به همان سرور پروکسی کند.
  preview: {
    port: 5174,
    host: true,
    strictPort: true,
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://127.0.0.1:3000',
        changeOrigin: false,
      },
    },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return
          if (/node_modules[\\/](react|react-dom|react-router|react-router-dom)[\\/]/.test(id)) {
            return 'react'
          }
          if (/node_modules[\\/](@tanstack|axios)[\\/]/.test(id)) {
            return 'data'
          }
        },
      },
    },
  },
})

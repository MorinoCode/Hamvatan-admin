import { realpathSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'

const PROJECT_ROOT = realpathSync.native(fileURLToPath(new URL('.', import.meta.url)))
const SRC_DIR = realpathSync.native(fileURLToPath(new URL('./src', import.meta.url)))

const DEFAULT_API_PROXY_TARGET = 'http://127.0.0.1:3000'
const DEV_HOST = process.env.VITE_HOST || '127.0.0.1'
const SECURITY_HEADERS = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "frame-ancestors 'none'",
}

function createApiProxy(target: string): ProxyOptions {
  let lastLoggedAt = 0
  return {
    target,
    changeOrigin: false,
    configure(proxy) {
      proxy.on('error', (error, req, res) => {
        const now = Date.now()
        if (now - lastLoggedAt > 5000) {
          lastLoggedAt = now
          console.warn(
            `[vite-proxy] Backend at ${target} is unreachable (${req.url ?? '/api'}): ${error.message}. Start backend with "npm --prefix backend run dev".`,
          )
        }
        if ('writeHead' in res && !res.headersSent) {
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' })
          res.end(
            JSON.stringify({
              message: 'سرور API در دسترس نیست؛ لطفاً سرور backend را اجرا کنید.',
              code: 'backend_unavailable',
            }),
          )
        }
      })
    },
  }
}

// پنل مدیریت اپ مستقل با همان استک فرانت‌اند است و روی پورت جدا اجرا می‌شود.
// درخواست‌های /api از همان مسیر پروکسی می‌شوند تا کوکی نشست same-origin بماند.
export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, PROJECT_ROOT, '')
  const apiProxyTarget =
    process.env.VITE_API_PROXY_TARGET || fileEnv.VITE_API_PROXY_TARGET || DEFAULT_API_PROXY_TARGET

  return {
  root: PROJECT_ROOT,
  plugins: [react()],
  resolve: {
    alias: {
      '@': SRC_DIR,
    },
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: 5174,
    host: DEV_HOST,
    headers: SECURITY_HEADERS,
    fs: {
      allow: [PROJECT_ROOT],
    },
    proxy: {
      '/api': createApiProxy(apiProxyTarget),
    },
  },
  // پیش‌نمایش باندل ساخته‌شده هم مثل dev باید /api را به همان سرور پروکسی کند.
  preview: {
    port: 5174,
    host: DEV_HOST,
    strictPort: true,
    headers: SECURITY_HEADERS,
    proxy: {
      '/api': createApiProxy(apiProxyTarget),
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
  }
})

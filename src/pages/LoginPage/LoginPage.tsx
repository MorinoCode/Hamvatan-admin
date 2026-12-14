import './LoginPage.css'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import { env } from '@/config/env'
import { isStaffRole } from '@/config/access'
import { ROUTES } from '@/config/routes'
import { useAuth, useLogin, useVerifyTwoFactor } from '@/hooks/useAuth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

interface LocationState {
  from?: string
}

/** فقط مسیر داخلی پذیرفته می‌شود؛ `//evil.example` یک مقصد خارجی است. */
function readRedirectTarget(value: unknown): string | null {
  // `/\host` را مرورگر `//host` می‌خواند.
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null
  return value
}

export default function LoginPage() {
  useDocumentTitle('ورود')

  const { user, isLoading } = useAuth()
  const login = useLogin()
  const verify = useVerifyTwoFactor()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = readRedirectTarget((location.state as LocationState | null)?.from) ?? ROUTES.dashboard

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [challengeToken, setChallengeToken] = useState<string | null>(null)
  const [code, setCode] = useState('')

  if (!isLoading && isStaffRole(user?.role)) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: Record<string, string> = {}
    if (!email.trim()) nextErrors.email = 'ایمیل را وارد کنید'
    if (!password) nextErrors.password = 'رمز عبور را وارد کنید'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    login.mutate(
      { email: email.trim(), password },
      {
        onSuccess: (data) => {
          if ('requires2fa' in data) {
            setChallengeToken(data.challengeToken)
            return
          }
          navigate(redirectTo, { replace: true })
        },
      },
    )
  }

  const handleVerify = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!/^\d{6}$/.test(code.trim()) && code.trim().length < 6) {
      setErrors({ code: 'کد ۶ رقمی یا کد بازیابی را وارد کنید' })
      return
    }
    setErrors({})
    verify.mutate(
      { challengeToken: challengeToken!, code: code.trim() },
      { onSuccess: () => navigate(redirectTo, { replace: true }) },
    )
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__brand">
          <span className="login-card__logo" aria-hidden="true">
            T
          </span>
          <div>
            <strong>{env.appName}</strong>
            <span>پنل مدیریت</span>
          </div>
        </div>

        <div className="login-card__intro">
          <h1>ورود مدیران</h1>
          <p>برای مدیریت تبلیغات و جایگاه‌های سایت وارد شوید.</p>
        </div>

        {challengeToken ? (
          <form className="login-card__form" onSubmit={handleVerify} noValidate>
            <FormAlert>{verify.error?.message}</FormAlert>
            <p className="muted">
              رمز عبور درست بود. کد ۶ رقمی برنامه احراز هویت را وارد کنید یا یکی از کدهای بازیابی
              یک‌بارمصرف را بزنید.
            </p>
            <FormField
              id="admin-2fa-code"
              label="کد تأیید دو مرحله‌ای"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              error={errors.code}
              autoComplete="one-time-code"
              dir="ltr"
              required
            />
            <button type="submit" className="btn btn--primary btn--block" disabled={verify.isPending}>
              {verify.isPending && <span className="btn__spinner" aria-hidden="true" />}
              {verify.isPending ? 'در حال بررسی…' : 'تأیید و ورود'}
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--block"
              onClick={() => {
                setChallengeToken(null)
                setCode('')
                verify.reset()
              }}
            >
              بازگشت
            </button>
          </form>
        ) : (
        <form className="login-card__form" onSubmit={handleSubmit} noValidate>
          <FormAlert>{login.error?.message}</FormAlert>

          <FormField
            id="admin-email"
            label="ایمیل"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
            autoComplete="username"
            dir="ltr"
            required
          />

          <FormField
            id="admin-password"
            label="رمز عبور"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
            autoComplete="current-password"
            required
          />

          <button type="submit" className="btn btn--primary btn--block" disabled={login.isPending}>
            {login.isPending && <span className="btn__spinner" aria-hidden="true" />}
            {login.isPending ? 'در حال ورود…' : 'ورود به پنل'}
          </button>
        </form>
        )}

        <p className="login-card__note">
          ورود فقط برای حساب‌هایی با نقش «مدیر» مجاز است. نشست همان نشست امن سایت است
          (کوکی HttpOnly) و هیچ توکنی در مرورگر ذخیره نمی‌شود.
        </p>
      </div>
    </div>
  )
}

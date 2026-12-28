import { useState } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import PageLoader from '@/components/PageLoader/PageLoader'
import {
  useDisableTwoFactor,
  useEnableTwoFactor,
  useSetupTwoFactor,
  useTwoFactorStatus,
} from '@/hooks/useTwoFactor'

/**
 * پنل فعال‌سازی و مدیریت ورود دومرحله‌ای (TOTP) برای حساب جاری.
 * همهٔ نقش‌های کارکنان (admin، moderator، finance) باید بتوانند بدون نیاز به
 * دسترسی به /team از این کامپوننت برای فعال‌کردن 2FA استفاده کنند.
 */
export default function TwoFactorPanel() {
  const twoFactor = useTwoFactorStatus()
  const setup = useSetupTwoFactor()
  const enable = useEnableTwoFactor()
  const disable = useDisableTwoFactor()

  const [enableCode, setEnableCode] = useState('')
  const [password, setPassword] = useState('')
  const [disableCode, setDisableCode] = useState('')

  return (
    <section className="panel">
      <div className="panel__head">
        <h2 className="panel__title">ورود دومرحله‌ای حساب من</h2>
      </div>
      <div className="stack panel__body">
        {twoFactor.isPending && <PageLoader label="در حال بررسی وضعیت…" />}
        {twoFactor.data?.enabled ? (
          <>
            <FormAlert tone="info">
              ورود دومرحله‌ای فعال است. برای غیرفعال‌کردن، رمز عبور و کد فعلی را وارد کنید.
            </FormAlert>
            <FormAlert>{disable.error?.message}</FormAlert>
            <FormField
              id="disable-password"
              label="رمز عبور"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
            <FormField
              id="disable-code"
              label="کد ۶ رقمی یا کد بازیابی"
              value={disableCode}
              onChange={(event) => setDisableCode(event.target.value)}
              dir="ltr"
            />
            <button
              type="button"
              className="btn btn--danger"
              disabled={disable.isPending || !password || !disableCode}
              onClick={() =>
                disable.mutate(
                  { password, code: disableCode },
                  {
                    onSuccess: () => {
                      setPassword('')
                      setDisableCode('')
                    },
                  },
                )
              }
            >
              {disable.isPending ? 'در حال غیرفعال‌سازی…' : 'غیرفعال‌کردن 2FA'}
            </button>
          </>
        ) : (
          <>
            <p className="muted">
              با یک برنامه TOTP (مثل Google Authenticator) کد ۶ رقمی بسازید. کدهای بازیابی را در جای
              امن نگه دارید؛ هر کد فقط یک بار قابل استفاده است.
            </p>
            <FormAlert>{setup.error?.message}</FormAlert>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setup.mutate()}
              disabled={setup.isPending}
            >
              {setup.isPending ? 'در حال ساخت…' : 'شروع تنظیم 2FA'}
            </button>

            {setup.data && (
              <div className="stack">
                <img src={setup.data.qrDataUrl} alt="QR ورود دومرحله‌ای" width={240} height={240} />
                <p>
                  کلید دستی: <code dir="ltr">{setup.data.secret}</code>
                </p>
                <div>
                  <strong>کدهای بازیابی</strong>
                  <ul>
                    {setup.data.recoveryCodes.map((code) => (
                      <li key={code}><code dir="ltr">{code}</code></li>
                    ))}
                  </ul>
                </div>
                <FormAlert>{enable.error?.message}</FormAlert>
                <FormField
                  id="enable-code"
                  label="کد ۶ رقمی برنامه"
                  value={enableCode}
                  onChange={(event) => setEnableCode(event.target.value)}
                  dir="ltr"
                  autoComplete="one-time-code"
                />
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={enable.isPending || !/^\d{6}$/.test(enableCode)}
                  onClick={() => enable.mutate(enableCode)}
                >
                  {enable.isPending ? 'در حال فعال‌سازی…' : 'فعال‌کردن 2FA'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

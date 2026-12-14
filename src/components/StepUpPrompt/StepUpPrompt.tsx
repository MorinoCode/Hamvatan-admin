import { useState } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import { useStepUp } from '@/hooks/useTwoFactor'

interface StepUpPromptProps {
  /** بعد از تأیید موفق اجرا می‌شود (معمولاً تکرار همان عملیات). */
  onVerified: () => void
  description?: string
}

/**
 * تأیید مجدد هویت برای عملیات حساس. نشست پنل طولانی‌عمر است؛ اگر کوکی دزدیده
 * شود، تغییر نقش یا خروجی انبوه بدون این تأیید ممکن نیست. پنجره‌ی تأیید کوتاه
 * است و بعد از آن دوباره همین فرم می‌آید.
 */
export default function StepUpPrompt({ onVerified, description }: StepUpPromptProps) {
  const stepUp = useStepUp()
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')

  return (
    <form
      className="panel stack"
      onSubmit={(event) => {
        event.preventDefault()
        stepUp.mutate(
          { password, code },
          {
            onSuccess: () => {
              setPassword('')
              setCode('')
              onVerified()
            },
          },
        )
      }}
    >
      <p className="muted">
        {description ?? 'برای این عملیات هویت خود را دوباره تأیید کنید: رمز عبور و کد ورود دومرحله‌ای.'}
      </p>

      <FormField
        id="step-up-password"
        label="رمز عبور"
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="current-password"
        required
      />
      <FormField
        id="step-up-code"
        label="کد ورود دومرحله‌ای یا کد بازیابی"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        autoComplete="one-time-code"
        dir="ltr"
        required
      />

      {stepUp.error && <FormAlert>{stepUp.error.message}</FormAlert>}

      <div>
        <button className="btn btn--primary" type="submit" disabled={stepUp.isPending || !password || !code}>
          {stepUp.isPending ? 'در حال تأیید…' : 'تأیید و ادامه'}
        </button>
      </div>
    </form>
  )
}

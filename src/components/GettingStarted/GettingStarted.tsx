import './GettingStarted.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/config/routes'

const STORAGE_KEY = 'hamvatan-admin:getting-started-hidden'

interface GuideStep {
  to: string
  title: string
  text: string
}

// راهنمای «روز اول» برای مدیر تازه‌کار: هر قدم یک بخش منو را با یک جمله معرفی می‌کند.
const STEPS: GuideStep[] = [
  {
    to: ROUTES.adRequests,
    title: 'بررسی و تأیید',
    text: 'هر روز اول این‌جا سر بزنید: تبلیغ‌ها، آگهی‌های تازهٔ کاربران و گزارش‌های تخلف منتظر تصمیم شما هستند.',
  },
  {
    to: ROUTES.news,
    title: 'محتوای سایت',
    text: 'خبر بنویسید و آگهی‌های کاری، متفرقه و کسب‌وکارها را ویرایش کنید. فقط فیلدهای ستاره‌دار لازم‌اند.',
  },
  {
    to: ROUTES.advertisers,
    title: 'تبلیغات',
    text: 'ترتیب کار: اول مشتری، بعد کمپین (بازهٔ قرارداد)، بعد بنر. آمار دیده‌شدن و کلیک هم همین‌جاست.',
  },
  {
    to: ROUTES.team,
    title: 'تنظیمات پیشرفته',
    text: 'همکاران و نقش‌ها، تاریخچهٔ تغییرات و ایمیل‌های سیستم. معمولاً کم لازم می‌شود.',
  },
]

function readHidden(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

interface GettingStartedProps {
  /** فقط قدم‌هایی که نقش فعلی اجازهٔ باز کردنشان را دارد. */
  canOpen: (to: string) => boolean
}

export default function GettingStarted({ canOpen }: GettingStartedProps) {
  const [hidden, setHidden] = useState(readHidden)
  const steps = STEPS.filter((step) => canOpen(step.to))

  function toggle(next: boolean) {
    setHidden(next)
    try {
      if (next) window.localStorage.setItem(STORAGE_KEY, '1')
      else window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // حالت خصوصی مرورگر: فقط تا بستن صفحه پنهان می‌ماند.
    }
  }

  if (steps.length === 0) return null

  if (hidden) {
    return (
      <button type="button" className="btn btn--ghost btn--sm getting-started__reopen" onClick={() => toggle(false)}>
        نمایش راهنمای شروع
      </button>
    )
  }

  return (
    <section className="panel getting-started" aria-labelledby="getting-started-title">
      <div className="panel__head">
        <div>
          <h2 id="getting-started-title" className="panel__title">
            راهنمای شروع
          </h2>
          <p className="panel__hint">روی هر قدم بزنید تا به همان بخش بروید. صفحه‌های هر بخش بالای صفحه به‌صورت تب می‌آیند.</p>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => toggle(true)}>
          متوجه شدم، پنهان کن
        </button>
      </div>

      <ol className="getting-started__steps">
        {steps.map((step) => (
          <li key={step.to}>
            <Link to={step.to} className="getting-started__step">
              <strong>{step.title}</strong>
              <span>{step.text}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

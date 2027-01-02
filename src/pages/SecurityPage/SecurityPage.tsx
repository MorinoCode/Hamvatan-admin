import FormAlert from '@/components/FormAlert/FormAlert'
import PageHeader from '@/components/PageHeader/PageHeader'
import TwoFactorPanel from '@/components/TwoFactorPanel/TwoFactorPanel'
import { useCurrentUser, useTwoFactorRequired } from '@/hooks/useAuth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

/**
 * صفحهٔ امنیت حساب شخصی برای تمام نقش‌های پنل (admin، moderator، finance).
 * در محیط تولید که 2FA برای نقش‌های ممتاز اجباری است، ناظر یا مدیر بدون 2FA
 * به این صفحه هدایت می‌شود و از طریق `/api/auth/2fa/*` می‌تواند ورود دومرحله‌ای را
 * فعال کند بدون این‌که پشت گارد `/api/admin/*` در بن‌بست بماند.
 */
export default function SecurityPage() {
  useDocumentTitle('امنیت حساب و ورود دومرحله‌ای')
  const user = useCurrentUser().data
  const twoFactorRequired = useTwoFactorRequired()
  const isPrivileged = user?.role === 'admin' || user?.role === 'moderator'
  const needsEnrollment = Boolean(
    isPrivileged && user?.twoFactorEnabled === false && twoFactorRequired === true,
  )

  return (
    <div className="stack">
      <PageHeader title="امنیت حساب" />

      {needsEnrollment && (
        <FormAlert>
          برای دسترسی به بخش‌های پنل مدیریت در این محیط، ابتدا باید ورود دومرحله‌ای (2FA) حساب خود
          را فعال کنید.
        </FormAlert>
      )}

      <TwoFactorPanel />
    </div>
  )
}

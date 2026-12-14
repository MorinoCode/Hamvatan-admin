import { useState } from 'react'
import Badge from '@/components/Badge/Badge'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import Pagination from '@/components/Pagination/Pagination'
import SelectField from '@/components/SelectField/SelectField'
import StepUpPrompt from '@/components/StepUpPrompt/StepUpPrompt'
import { useCurrentUser, useTwoFactorRequired } from '@/hooks/useAuth'
import { useTeam, useUpdateTeamMember } from '@/hooks/useAdminOps'
import {
  useDisableTwoFactor,
  useEnableTwoFactor,
  useSetupTwoFactor,
  useTwoFactorStatus,
} from '@/hooks/useTwoFactor'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useListUrlState } from '@/hooks/useListUrlState'
import { ApiError } from '@/services/apiClient'
import { formatDateTime, formatNumber } from '@/utils/format'

const ROLE_LABELS = {
  admin: 'مدیر',
  moderator: 'ناظر (بازبین)',
  finance: 'مالی (فقط گزارش)',
  member: 'عضو',
}
const STATUS_LABELS = { active: 'فعال', suspended: 'تعلیق‌شده' }

export default function TeamPage() {
  useDocumentTitle('تیم و امنیت')

  const currentUser = useCurrentUser()
  const teamPage = useListUrlState()
  const team = useTeam({ limit: teamPage.size, offset: teamPage.offset })
  const updateMember = useUpdateTeamMember()
  const twoFactor = useTwoFactorStatus()
  const setup = useSetupTwoFactor()
  const enable = useEnableTwoFactor()
  const disable = useDisableTwoFactor()

  const [enableCode, setEnableCode] = useState('')
  const [password, setPassword] = useState('')
  const [disableCode, setDisableCode] = useState('')

  // تغییر نقش/وضعیت با تأیید مجدد هویت انجام می‌شود؛ اگر پنجره منقضی باشد
  // همان تغییر نگه داشته می‌شود تا بعد از تأیید دوباره اجرا شود.
  type MemberChange = { id: string; payload: { role?: string; status?: string; version: number } }
  const [pendingChange, setPendingChange] = useState<MemberChange | null>(null)
  const updateError = updateMember.error as ApiError | null
  const user = currentUser.data
  const twoFactorRequired = useTwoFactorRequired()
  const isStaffWithoutTwoFactor = Boolean(
    user && user.role !== 'member' && user.twoFactorEnabled === false,
  )
  // فقط وقتی هشدار «باید فعال کنید» درست است که سرور هم واقعاً اجبار کند.
  const needsEnrollment = isStaffWithoutTwoFactor && twoFactorRequired === true
  const twoFactorOptional = isStaffWithoutTwoFactor && twoFactorRequired === false

  function applyChange(change: MemberChange) {
    setPendingChange(change)
    updateMember.mutate(change, { onSuccess: () => setPendingChange(null) })
  }

  return (
    <div className="stack">
      <PageHeader
        title="تیم و امنیت"
        description="نقش، وضعیت و بار کاری اعضای تیم را ببینید و برای حساب خود ورود دومرحله‌ای را فعال کنید."
      />

      {team.isPending && <PageLoader label="در حال دریافت اعضای تیم…" />}
      {team.isError && <FormAlert>دریافت تیم ممکن نشد: {(team.error as Error).message}</FormAlert>}
      {needsEnrollment && (
        <FormAlert>
          برای دسترسی به بخش مدیریت باید ورود دومرحله‌ای را فعال کنید؛ فرم فعال‌سازی در پایین همین صفحه است.
        </FormAlert>
      )}
      {twoFactorOptional && (
        <FormAlert tone="info">
          در این محیط ورود دومرحله‌ای برای نقش‌های مدیریتی اجباری نیست؛ برای امنیت بیشتر حساب
          فعال‌کردنش توصیه می‌شود.
        </FormAlert>
      )}

      {updateError?.code === 'step_up_required' && pendingChange ? (
        <StepUpPrompt
          description="تغییر نقش یا وضعیت عضو، عملیات حساسی است؛ برای ادامه هویت خود را دوباره تأیید کنید."
          onVerified={() => applyChange(pendingChange)}
        />
      ) : (
        <FormAlert>{updateError?.message}</FormAlert>
      )}

      {team.data && (
        <div className="panel">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>عضو</th>
                  <th>نقش</th>
                  <th>وضعیت</th>
                  <th>بار کاری</th>
                  <th>ورود دومرحله‌ای</th>
                  <th>آخرین ورود</th>
                </tr>
              </thead>
              <tbody>
                {team.data.items.map((member) => {
                  const isSelf = member.id === currentUser.data?.id
                  return (
                    <tr key={member.id}>
                      <td>
                        <div className="table__cell-main">
                          <span className="table__title">{member.displayName}</span>
                          <span className="table__meta" dir="ltr">{member.email}</span>
                        </div>
                      </td>
                      <td>
                        <SelectField
                          id={`team-role-${member.id}`}
                          label=""
                          ariaLabel={`نقش ${member.displayName || member.email}`}
                          value={member.role}
                          disabled={isSelf}
                          onChange={(event) =>
                            applyChange({
                              id: member.id,
                              payload: { role: event.target.value, version: member.version },
                            })
                          }
                          options={[
                            { value: 'admin', label: ROLE_LABELS.admin },
                            { value: 'moderator', label: ROLE_LABELS.moderator },
                            { value: 'finance', label: ROLE_LABELS.finance },
                            { value: 'member', label: ROLE_LABELS.member },
                          ]}
                        />
                      </td>
                      <td>
                        <SelectField
                          id={`team-status-${member.id}`}
                          label=""
                          ariaLabel={`وضعیت ${member.displayName || member.email}`}
                          value={member.status}
                          disabled={isSelf}
                          onChange={(event) =>
                            applyChange({
                              id: member.id,
                              payload: { status: event.target.value, version: member.version },
                            })
                          }
                          options={[
                            { value: 'active', label: STATUS_LABELS.active },
                            { value: 'suspended', label: STATUS_LABELS.suspended },
                          ]}
                        />
                      </td>
                      <td>
                        <div className="table__cell-main">
                          <span>
                            {formatNumber(member.openAssigned)} از {formatNumber(member.assignmentCapacity)}
                          </span>
                          {member.atCapacity && <Badge tone="warning">ظرفیت پر</Badge>}
                        </div>
                      </td>
                      <td>
                        <Badge tone={member.twoFactorEnabled ? 'success' : 'warning'}>
                          {member.twoFactorEnabled ? 'فعال' : 'غیرفعال'}
                        </Badge>
                      </td>
                      <td className="muted">{formatDateTime(member.lastLoginAt)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            offset={teamPage.offset}
            size={teamPage.size}
            total={team.data.total}
            onOffsetChange={teamPage.setOffset}
            onSizeChange={teamPage.setSize}
          />
        </div>
      )}

      <section className="panel">
        {/* هدر پنل، مثل بقیهٔ بخش‌ها؛ بدنه فاصله‌گذاری خودش را دارد. */}
        <div className="panel__head">
          <h2 className="panel__title">ورود دومرحله‌ای حساب من</h2>
        </div>
        <div className="stack panel__body">
        {twoFactor.isPending && <PageLoader label="در حال بررسی وضعیت…" />}
        {twoFactor.data?.enabled ? (
          <>
            <FormAlert tone="info">ورود دومرحله‌ای فعال است. برای غیرفعال‌کردن، رمز عبور و کد فعلی را وارد کنید.</FormAlert>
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
    </div>
  )
}

import './AppConfigPage.css'
import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Badge from '@/components/Badge/Badge'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import StepUpPrompt from '@/components/StepUpPrompt/StepUpPrompt'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { ApiError } from '@/services/apiClient'
import {
  fetchAdminAppConfigs,
  updateAdminAppConfig,
  type AppConfigRecord,
  type MobilePlatform,
} from '@/services/appConfigService'
import { formatDateTime } from '@/utils/format'

const PLATFORM_LABELS: Record<MobilePlatform, string> = {
  ios: 'اپلیکیشن iOS (App Store)',
  android: 'اپلیکیشن Android (Google Play)',
}

interface DraftState {
  minSupportedVersion: string
  latestVersion: string
  storeUrl: string
  updateMessage: string
  maintenance: boolean
  maintenanceMessage: string
}

function toDraft(record: AppConfigRecord): DraftState {
  return {
    minSupportedVersion: record.minSupportedVersion,
    latestVersion: record.latestVersion,
    storeUrl: record.storeUrl ?? '',
    updateMessage: record.updateMessage ?? '',
    maintenance: record.maintenance,
    maintenanceMessage: record.maintenanceMessage ?? '',
  }
}

function PlatformConfigCard({ record }: { record: AppConfigRecord }) {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState<DraftState>(() => toDraft(record))
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [needsStepUp, setNeedsStepUp] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const mutation = useMutation({
    mutationFn: () =>
      updateAdminAppConfig(record.platform, {
        minSupportedVersion: draft.minSupportedVersion.trim(),
        latestVersion: draft.latestVersion.trim(),
        storeUrl: draft.storeUrl.trim() || null,
        updateMessage: draft.updateMessage.trim() || null,
        maintenance: draft.maintenance,
        maintenanceMessage: draft.maintenanceMessage.trim() || null,
      }),
    onSuccess: (updated) => {
      setNeedsStepUp(false)
      setErrorMsg(null)
      setFieldErrors({})
      setDraft(toDraft(updated))
      setSavedAt(updated.updatedAt ?? new Date().toISOString())
      queryClient.setQueryData<AppConfigRecord[]>(['admin', 'app-config'], (current) =>
        (current ?? []).map((item) => (item.platform === updated.platform ? updated : item)),
      )
    },
    onError: (err: ApiError) => {
      if (err?.code === 'step_up_required') {
        setNeedsStepUp(true)
        setErrorMsg(null)
        setFieldErrors({})
        return
      }
      setNeedsStepUp(false)
      setErrorMsg(err.message || 'ذخیرهٔ تنظیمات ناموفق بود')
      setFieldErrors(err.fields ?? {})
    },
  })

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    setNeedsStepUp(false)
    setErrorMsg(null)
    setFieldErrors({})
    mutation.mutate()
  }

  return (
    <div className="app-config-card">
      <div className="app-config-card__head">
        <div>
          <h2 className="app-config-card__title">{PLATFORM_LABELS[record.platform]}</h2>
          {record.updatedAt && (
            <p className="app-config-card__meta">
              آخرین تغییر: {formatDateTime(record.updatedAt)}
            </p>
          )}
        </div>
        <Badge tone={draft.maintenance ? 'danger' : 'success'}>
          {draft.maintenance ? 'حالت نگهداری فعال' : 'در حال سرویس'}
        </Badge>
      </div>

      {needsStepUp && (
        <StepUpPrompt
          description="تغییر تنظیمات Force Update یا حالت نگهداری اپلیکیشن روی همهٔ کاربران موبایل اثر می‌گذارد؛ لطفاً هویت خود را دوباره تأیید کنید."
          onVerified={() => {
            setNeedsStepUp(false)
            mutation.mutate()
          }}
        />
      )}
      {!needsStepUp && errorMsg && <FormAlert>{errorMsg}</FormAlert>}
      {savedAt && !errorMsg && (
        <FormAlert tone="success">تنظیمات {record.platform.toUpperCase()} ذخیره و فوراً اعمال شد.</FormAlert>
      )}

      <form onSubmit={handleSubmit} noValidate>

      <div className="app-config-card__row">
        <FormField
          id={`${record.platform}-min`}
          label="حداقل نسخهٔ مجاز (Force Update)"
          dir="ltr"
          value={draft.minSupportedVersion}
          onChange={(e) => setDraft((s) => ({ ...s, minSupportedVersion: e.target.value }))}
          error={fieldErrors.minSupportedVersion}
          hint="نسخه‌های پایین‌تر قفل می‌شوند."
          required
        />
        <FormField
          id={`${record.platform}-latest`}
          label="آخرین نسخه (Soft Update)"
          dir="ltr"
          value={draft.latestVersion}
          onChange={(e) => setDraft((s) => ({ ...s, latestVersion: e.target.value }))}
          error={fieldErrors.latestVersion}
          hint="بنر قابل بستن نمایش داده می‌شود."
          required
        />
      </div>

      <FormField
        id={`${record.platform}-store`}
        label="نشانی فروشگاه (HTTPS)"
        dir="ltr"
        type="url"
        placeholder={
          record.platform === 'ios'
            ? 'https://apps.apple.com/app/...'
            : 'https://play.google.com/store/apps/details?id=se.hamvatan.app'
        }
        value={draft.storeUrl}
        onChange={(e) => setDraft((s) => ({ ...s, storeUrl: e.target.value }))}
        error={fieldErrors.storeUrl}
      />

      <TextareaField
        id={`${record.platform}-update-msg`}
        label="پیام به‌روزرسانی"
        rows={2}
        maxLength={300}
        value={draft.updateMessage}
        onChange={(e) => setDraft((s) => ({ ...s, updateMessage: e.target.value }))}
        error={fieldErrors.updateMessage}
      />

      <label className="app-config-card__toggle">
        <input
          type="checkbox"
          checked={draft.maintenance}
          onChange={(e) => setDraft((s) => ({ ...s, maintenance: e.target.checked }))}
        />
        <span>فعال‌کردن حالت تعمیر و نگهداری (پاسخ 503 برای این پلتفرم)</span>
      </label>

      {draft.maintenance && (
        <TextareaField
          id={`${record.platform}-maint-msg`}
          label="پیام حالت نگهداری"
          rows={2}
          maxLength={300}
          value={draft.maintenanceMessage}
          onChange={(e) => setDraft((s) => ({ ...s, maintenanceMessage: e.target.value }))}
          error={fieldErrors.maintenanceMessage}
        />
      )}

      <div className="app-config-card__actions">
        <button type="submit" className="btn btn--primary" disabled={mutation.isPending}>
          {mutation.isPending ? 'در حال ذخیره…' : `ذخیرهٔ تنظیمات ${record.platform.toUpperCase()}`}
        </button>
      </div>
      </form>
    </div>
  )
}

export default function AppConfigPage() {
  useDocumentTitle('نسخهٔ اپلیکیشن')
  const query = useQuery({
    queryKey: ['admin', 'app-config'],
    queryFn: fetchAdminAppConfigs,
  })

  return (
    <div className="app-config-page">
      <PageHeader title="نسخهٔ اپلیکیشن" />

      {query.isLoading && <PageLoader label="در حال دریافت تنظیمات نسخه‌ها…" />}
      {query.isError && <FormAlert>دریافت تنظیمات اپلیکیشن ممکن نشد.</FormAlert>}

      {query.data && (
        <div className="app-config-grid">
          {query.data.map((record) => (
            <PlatformConfigCard key={record.platform} record={record} />
          ))}
        </div>
      )}
    </div>
  )
}

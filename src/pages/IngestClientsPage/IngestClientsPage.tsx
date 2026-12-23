import './IngestClientsPage.css'
import { useState } from 'react'
import Badge from '@/components/Badge/Badge'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import DataTable from '@/components/DataTable/DataTable'
import EmptyState from '@/components/EmptyState/EmptyState'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import PageHeader from '@/components/PageHeader/PageHeader'
import PageLoader from '@/components/PageLoader/PageLoader'
import StepUpPrompt from '@/components/StepUpPrompt/StepUpPrompt'
import { useCreateIngestClient, useIngestClients, useUpdateIngestClient } from '@/hooks/useIngestClients'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import type { ApiError } from '@/services/apiClient'
import type { CreatedIngestClient, IngestClient } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'

const TABLE_COLUMNS = [
  { key: 'name', label: 'ابزار' },
  { key: 'key', label: 'کلید' },
  { key: 'status', label: 'وضعیت' },
  { key: 'publish', label: 'انتشار' },
  { key: 'count', label: 'خبرها' },
  { key: 'used', label: 'آخرین استفاده' },
  { key: 'actions', label: '' },
]

/**
 * کلید API ابزارهایی که خبر می‌فرستند. هر ابزار کلید جدا دارد تا بشود تنها همان
 * را باطل کرد. کلید فقط یک بار، همین‌جا بعد از ساخت، نشان داده می‌شود.
 */
export default function IngestClientsPage() {
  useDocumentTitle('ابزارهای دریافت خبر')

  const clients = useIngestClients()
  const create = useCreateIngestClient()
  const update = useUpdateIngestClient()

  const [name, setName] = useState('')
  const [autoPublish, setAutoPublish] = useState(false)
  const [created, setCreated] = useState<CreatedIngestClient | null>(null)
  const [copied, setCopied] = useState(false)
  const [revoking, setRevoking] = useState<IngestClient | null>(null)
  const [pendingUpdate, setPendingUpdate] = useState<{
    id: string
    patch: { autoPublish?: boolean; isActive?: boolean }
    closeRevoke?: boolean
  } | null>(null)

  const createError = create.error as ApiError | null
  const updateError = update.error as ApiError | null
  const items = clients.data?.items ?? []

  const runUpdate = (args: {
    id: string
    patch: { autoPublish?: boolean; isActive?: boolean }
    closeRevoke?: boolean
  }) => {
    setPendingUpdate(args)
    const call = { id: args.id, patch: args.patch }
    if (args.closeRevoke) {
      update.mutate(call, {
        onSuccess: () => {
          setPendingUpdate(null)
          setRevoking(null)
        },
        onError: (err) => {
          if ((err as ApiError)?.code === 'step_up_required') setRevoking(null)
        },
      })
      return
    }
    update.mutate(call)
  }

  const submit = () =>
    create.mutate(
      { name: name.trim(), autoPublish },
      {
        onSuccess: (result) => {
          setCreated(result)
          setCopied(false)
          setName('')
          setAutoPublish(false)
        },
      },
    )

  const copyKey = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="stack">
      <PageHeader
        title="ابزارهای دریافت خبر"
        description="هر ابزاری که خبر ترجمه‌شده به سایت می‌فرستد، یک کلید API جدا دارد. کلید را فقط به سازندهٔ همان ابزار بدهید."
      />

      {created && (
        <section className="panel ingest-key" aria-live="polite">
          <div className="panel__head">
            <h2 className="panel__title">کلید «{created.client.name}» ساخته شد</h2>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setCreated(null)}>
              بستن
            </button>
          </div>
          <div className="panel__body stack">
            <FormAlert tone="info">
              این کلید فقط همین یک بار نشان داده می‌شود. همین حالا کپی کنید و امن به سازندهٔ ابزار بدهید.
            </FormAlert>
            <code className="ingest-key__value" dir="ltr">
              {created.key}
            </code>
            <div>
              <button type="button" className="btn btn--primary btn--sm" onClick={() => copyKey(created.key)}>
                {copied ? 'کپی شد' : 'کپی کلید'}
              </button>
            </div>
          </div>
        </section>
      )}

      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <div className="panel__head">
          <h2 className="panel__title">ابزار جدید</h2>
        </div>
        <div className="panel__body stack">
          <FormField
            id="ingest-client-name"
            label="نام ابزار"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="مثلاً: ربات خبر سوئد"
            maxLength={80}
            required
            error={createError?.fields?.name}
          />
          <label className="ingest-check">
            <input type="checkbox" checked={autoPublish} onChange={(event) => setAutoPublish(event.target.checked)} />
            <span>
              انتشار خودکار، بدون بازبینی
              <span className="muted"> (فقط برای ابزاری که کاملاً به آن اعتماد دارید)</span>
            </span>
          </label>
          {createError?.code === 'step_up_required' ? (
            <StepUpPrompt
              description="ساختن کلید یعنی اجازهٔ فرستادن خبر به سایت؛ برای ادامه هویت خود را دوباره تأیید کنید."
              onVerified={submit}
            />
          ) : (
            !createError?.fields && <FormAlert>{createError?.message}</FormAlert>
          )}
          <div>
            <button type="submit" className="btn btn--primary" disabled={create.isPending || name.trim().length < 2}>
              {create.isPending ? 'در حال ساخت…' : 'ساخت کلید'}
            </button>
          </div>
        </div>
      </form>

      {updateError?.code === 'step_up_required' && pendingUpdate ? (
        <StepUpPrompt
          description="تغییر وضعیت یا باطل کردن کلید ابزار خبر حساس است؛ برای ادامه هویت خود را دوباره تأیید کنید."
          onVerified={() => runUpdate(pendingUpdate)}
        />
      ) : (
        <FormAlert>{update.error?.message}</FormAlert>
      )}

      <div className="panel">
        {clients.isPending && <PageLoader label="در حال دریافت ابزارها…" />}
        {clients.isError && <FormAlert>دریافت فهرست ممکن نشد: {(clients.error as Error).message}</FormAlert>}
        {!clients.isPending && !clients.isError && items.length === 0 && (
          <EmptyState title="هنوز ابزاری ثبت نشده" description="برای اولین ابزار یک کلید بسازید." />
        )}
        {items.length > 0 && (
          <DataTable columns={TABLE_COLUMNS}>
            {items.map((client) => (
              <tr key={client.id}>
                <td>
                  <span className="table__title">{client.name}</span>
                  <span className="table__meta">ساخت: {formatDateTime(client.createdAt)}</span>
                </td>
                <td className="mono" dir="ltr">
                  {client.keyPrefix}…
                </td>
                <td>
                  {client.isActive ? <Badge tone="success">فعال</Badge> : <Badge tone="muted">باطل‌شده</Badge>}
                </td>
                <td>
                  {client.autoPublish ? <Badge tone="warning">خودکار</Badge> : <Badge tone="info">با بازبینی</Badge>}
                </td>
                <td className="nowrap">
                  {formatNumber(client.totalCount)}
                  {client.pendingCount > 0 && (
                    <span className="table__meta">{formatNumber(client.pendingCount)} منتظر</span>
                  )}
                </td>
                <td className="nowrap table__meta">
                  {client.lastUsedAt ? formatDateTime(client.lastUsedAt) : 'هنوز استفاده نشده'}
                </td>
                <td>
                  {client.isActive && (
                    <div className="table__actions">
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        disabled={update.isPending}
                        onClick={() => runUpdate({ id: client.id, patch: { autoPublish: !client.autoPublish } })}
                      >
                        {client.autoPublish ? 'خاموش کردن انتشار خودکار' : 'روشن کردن انتشار خودکار'}
                      </button>
                      <button type="button" className="btn btn--danger btn--sm" onClick={() => setRevoking(client)}>
                        باطل کردن
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </DataTable>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(revoking)}
        title="باطل کردن کلید"
        confirmLabel="باطل کن"
        pendingLabel="در حال باطل کردن…"
        isPending={update.isPending}
        error={updateError?.code === 'step_up_required' ? undefined : update.error?.message}
        onConfirm={() => runUpdate({ id: revoking!.id, patch: { isActive: false }, closeRevoke: true })}
        onClose={() => setRevoking(null)}
      >
        <p>کلید «{revoking?.name}» دیگر کار نمی‌کند و این کار برگشت ندارد.</p>
        <p className="muted">اگر ابزار هنوز لازم است، بعداً یک کلید تازه بسازید.</p>
      </ConfirmDialog>
    </div>
  )
}

import { apiClient } from '@/services/apiClient'

export type MobilePlatform = 'ios' | 'android'

export interface AppConfigRecord {
  platform: MobilePlatform
  minSupportedVersion: string
  latestVersion: string
  storeUrl: string | null
  updateMessage: string | null
  maintenance: boolean
  maintenanceMessage: string | null
  updatedAt: string | null
}

export interface UpdateAppConfigPatch {
  minSupportedVersion: string
  latestVersion: string
  storeUrl: string | null
  updateMessage: string | null
  maintenance: boolean
  maintenanceMessage: string | null
}

export async function fetchAdminAppConfigs(): Promise<AppConfigRecord[]> {
  const data = await apiClient.get<{ items: AppConfigRecord[] }>('/admin/app-config')
  return data.items
}

export async function updateAdminAppConfig(
  platform: MobilePlatform,
  patch: UpdateAppConfigPatch,
): Promise<AppConfigRecord> {
  return apiClient.patch<AppConfigRecord>(`/admin/app-config/${platform}`, patch)
}

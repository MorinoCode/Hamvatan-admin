/** تایپ‌های fixture مشترک payload پنل ↔ بک‌اند برای همهٔ دامنه‌ها. */

export interface QueuePayloadCase {
  name: string
  method: 'POST' | 'PATCH'
  path: string
  needsVersion?: boolean
  approves?: boolean
  body: Record<string, unknown>
  panel: { service: string; args: readonly unknown[] }
}

export interface DomainPayloadCase {
  name: string
  method: 'POST' | 'PATCH'
  path: string
  expect: number
  create?: boolean
  useCreated?: boolean
  expectStatus?: string
  expectPublished?: boolean
  form: Record<string, unknown>
  body: Record<string, unknown>
}

export interface PayloadDomain {
  key: string
  label: string
  labels: Record<string, string> | null
  builder: string | null
  table: string | null
  cases: (DomainPayloadCase | QueuePayloadCase)[]
}

export declare const COMMON_FIELD_LABELS: Record<string, string>
export declare const FIXTURE_TOKENS: {
  newsCategory: string
  jobCategory: string
  classifiedCategory: string
  businessCategoryId: string
}
export declare const NEWS_FIELD_LABELS: Record<string, string>
export declare const JOB_FIELD_LABELS: Record<string, string>
export declare const BUSINESS_FIELD_LABELS: Record<string, string>
export declare const CLASSIFIED_FIELD_LABELS: Record<string, string>
export declare const payloadDomains: PayloadDomain[]
export default payloadDomains

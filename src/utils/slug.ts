/**
 * نام → slug لاتین. برای نام فارسی خالی برمی‌گردد تا سرور شناسه یکتا بسازد
 * (ترنسلیتره کردن حروف فارسی در کلاینت کار مطمئنی نیست).
 */
export function slugifyBusinessName(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
}

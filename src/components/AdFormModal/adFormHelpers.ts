export const DURATION_OPTIONS = [
  { value: '7', label: '۷ روز' },
  { value: '14', label: '۱۴ روز' },
  { value: '30', label: '۳۰ روز' },
  { value: '60', label: '۶۰ روز' },
  { value: '90', label: '۹۰ روز' },
  { value: 'custom', label: 'تاریخ دلخواه' },
]

export function dateInputFromOffset(offsetDays = 0): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10)
}

export function toIsoRange(
  startDay: string,
  endDay: string,
): { startsAt: string; endsAt: string } | null {
  if (!startDay || !endDay) return null
  const start = new Date(`${startDay}T00:00:00.000Z`)
  const end = new Date(`${endDay}T23:59:59.000Z`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return null
  return { startsAt: start.toISOString(), endsAt: end.toISOString() }
}

import type { ReactNode } from 'react'

export interface DataTableColumn {
  key: string
  /** عنوان ستون؛ رشتهٔ خالی یعنی ستون بدون عنوان (مثل ستون عملیات) */
  label: string
  className?: string
}

interface DataTableProps {
  columns: DataTableColumn[]
  /** کلاس اضافهٔ جدول، مثل jobs-table */
  className?: string
  /** ردیف‌های tbody */
  children: ReactNode
}

/** پوستهٔ مشترک جدول پنل: table-wrap، سرستون‌ها و tbody؛ ردیف‌ها را صفحه می‌دهد. */
export default function DataTable({ columns, className, children }: DataTableProps) {
  return (
    <div className="table-wrap">
      <table className={className ? `table ${className}` : 'table'}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.className}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

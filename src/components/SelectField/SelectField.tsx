import './SelectField.css'
import type { ChangeEventHandler, ReactNode } from 'react'

export interface SelectOption {
  value: string
  label: string
}

interface SelectFieldProps {
  id: string
  label: string
  /**
   * نام قابل‌دسترس وقتی برچسب دیداری لازم نیست (مثل سلول جدول که ستونش عنوان
   * دارد). برچسب خالی به‌تنهایی نام نمی‌سازد و axe آن را violation می‌بیند.
   */
  ariaLabel?: string
  value: string
  onChange: ChangeEventHandler<HTMLSelectElement>
  options: SelectOption[]
  placeholder?: string
  error?: string
  hint?: ReactNode
  required?: boolean
  disabled?: boolean
}

export default function SelectField({
  id,
  label,
  ariaLabel,
  value,
  onChange,
  options,
  placeholder,
  error,
  hint,
  required = false,
  disabled = false,
}: SelectFieldProps) {
  const hintId = hint && !error ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className="field">
      {/* برچسب خالی رندر نمی‌شود؛ نام از `ariaLabel` می‌آید. */}
      {label && (
        <label className="field__label" htmlFor={id}>
          {label}
          {required && (
            <span className="field__required" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <select
        id={id}
        aria-label={ariaLabel}
        value={value}
        onChange={onChange}
        className={`field__control ${error ? 'field__control--invalid' : ''}`}
        required={required}
        disabled={disabled}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {hintId && (
        <p className="field__hint" id={hintId}>
          {hint}
        </p>
      )}
      {errorId && (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  )
}

import './FormField.css'
import type { ChangeEventHandler, HTMLInputTypeAttribute, ReactNode } from 'react'

interface FormFieldProps {
  id: string
  label: string
  type?: HTMLInputTypeAttribute
  value: string
  onChange: ChangeEventHandler<HTMLInputElement>
  error?: string
  hint?: ReactNode
  required?: boolean
  disabled?: boolean
  placeholder?: string
  autoComplete?: string
  dir?: 'ltr' | 'rtl' | 'auto'
  min?: number
  max?: number
  maxLength?: number
}

/** ورودی متنی مشترک: برچسب + ورودی + راهنما/خطا با اتصال aria. */
export default function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  required = false,
  disabled = false,
  placeholder,
  autoComplete,
  dir,
  min,
  max,
  maxLength,
}: FormFieldProps) {
  const hintId = hint && !error ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
        {required && (
          <span className="field__required" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        className={`field__control ${error ? 'field__control--invalid' : ''}`}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete={autoComplete}
        dir={dir}
        min={min}
        max={max}
        maxLength={maxLength}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
      />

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

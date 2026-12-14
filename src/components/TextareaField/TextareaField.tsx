import './TextareaField.css'
import type { ChangeEventHandler, ReactNode } from 'react'

interface TextareaFieldProps {
  id: string
  label: string
  value: string
  onChange: ChangeEventHandler<HTMLTextAreaElement>
  rows?: number
  error?: string
  hint?: ReactNode
  required?: boolean
  disabled?: boolean
  maxLength?: number
  /** جهت متن؛ برای فیلدهای لاتین (مثل نسخهٔ سوئدی خبر) لازم است. */
  dir?: 'rtl' | 'ltr'
}

export default function TextareaField({
  id,
  label,
  value,
  onChange,
  rows = 3,
  error,
  hint,
  required = false,
  disabled = false,
  maxLength,
  dir,
}: TextareaFieldProps) {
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

      <textarea
        id={id}
        value={value}
        onChange={onChange}
        rows={rows}
        className={`field__control ${error ? 'field__control--invalid' : ''}`}
        required={required}
        disabled={disabled}
        maxLength={maxLength}
        dir={dir}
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

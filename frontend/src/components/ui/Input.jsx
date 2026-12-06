import React from 'react';

export function Input({
  label,
  error,
  helperText,
  icon: Icon,
  className = '',
  id,
  ...props
}) {
  const inputId = id || (label ? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined);
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-txt-main">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-txt-secondary" />
        )}
        <input
          id={inputId}
          className={`w-full rounded-xl border bg-bg-secondary px-3.5 py-2.5 text-sm text-txt-main placeholder:text-txt-secondary/70 transition-colors focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30 disabled:opacity-60 ${
            Icon ? 'pl-10' : ''
          } ${error ? 'border-status-error' : 'border-border-subtle'} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-status-error">{error}</p>}
      {!error && helperText && <p className="text-xs text-txt-secondary">{helperText}</p>}
    </div>
  );
}

export function Textarea({ label, error, helperText, className = '', id, ...props }) {
  const inputId = id || (label ? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined);
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-txt-main">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={`w-full rounded-xl border bg-bg-secondary px-3.5 py-2.5 text-sm text-txt-main placeholder:text-txt-secondary/70 transition-colors focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30 disabled:opacity-60 ${
          error ? 'border-status-error' : 'border-border-subtle'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-status-error">{error}</p>}
      {!error && helperText && <p className="text-xs text-txt-secondary">{helperText}</p>}
    </div>
  );
}

export function Select({ label, error, helperText, children, className = '', id, ...props }) {
  const inputId = id || (label ? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined);
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-txt-main">
          {label}
        </label>
      )}
      <select
        id={inputId}
        className={`w-full rounded-xl border bg-bg-secondary px-3.5 py-2.5 text-sm text-txt-main transition-colors focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30 disabled:opacity-60 ${
          error ? 'border-status-error' : 'border-border-subtle'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-status-error">{error}</p>}
      {!error && helperText && <p className="text-xs text-txt-secondary">{helperText}</p>}
    </div>
  );
}

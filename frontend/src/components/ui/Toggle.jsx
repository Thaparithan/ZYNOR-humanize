import React from 'react';

export function Toggle({ checked, onChange, label, description, disabled = false, id }) {
  const toggleId = id || (label ? `toggle-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : undefined);
  return (
    <div className="flex items-start justify-between gap-4">
      {(label || description) && (
        <div className="space-y-0.5">
          {label && (
            <label htmlFor={toggleId} className="block text-sm font-medium text-txt-main cursor-pointer">
              {label}
            </label>
          )}
          {description && <p className="text-xs text-txt-secondary">{description}</p>}
        </div>
      )}
      <button
        id={toggleId}
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        disabled={disabled}
        onClick={() => !disabled && onChange?.(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-brand-primary/60 disabled:opacity-50 ${
          checked
            ? 'border-brand-primary bg-brand-primary'
            : 'border-border-subtle bg-bg-elevated'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

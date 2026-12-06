import React from 'react';

const STYLES = {
  default: 'bg-bg-elevated text-txt-secondary border-border-subtle',
  purple: 'bg-brand-primary/15 text-brand-accent border-brand-primary/35',
  success: 'bg-status-success/15 text-status-success border-status-success/35',
  warning: 'bg-status-warning/15 text-status-warning border-status-warning/35',
  error: 'bg-status-error/15 text-status-error border-status-error/35',
  free: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35 font-semibold',
  paid: 'bg-amber-500/15 text-amber-400 border-amber-500/35 font-semibold',
};

export function Badge({ children, variant = 'default', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${STYLES[variant] || STYLES.default} ${className}`}
    >
      {children}
    </span>
  );
}

import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-brand-primary hover:bg-brand-primary/90 text-white shadow-glow-sm border border-brand-secondary/30',
  secondary:
    'bg-bg-elevated hover:bg-bg-elevated/80 text-txt-main border border-border-subtle',
  outline:
    'bg-transparent hover:bg-bg-elevated text-txt-main border border-border-subtle',
  ghost:
    'bg-transparent hover:bg-bg-elevated/70 text-txt-secondary hover:text-txt-main border border-transparent',
  danger:
    'bg-status-error/15 hover:bg-status-error/25 text-status-error border border-status-error/30',
  success:
    'bg-status-success/15 hover:bg-status-success/25 text-status-success border border-status-success/30',
};

const SIZES = {
  xs: 'px-2.5 py-1.5 text-xs rounded-lg gap-1.5',
  sm: 'px-3.5 py-2 text-sm rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3 text-base rounded-xl gap-2.5',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-brand-primary/60 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}

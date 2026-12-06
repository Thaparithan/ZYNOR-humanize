import React from 'react';

export function BrandLogo({ size = 'md', showTagline = false, showSubBrand = false }) {
  const iconSize = size === 'sm' ? 'h-8 w-8 text-sm' : size === 'lg' ? 'h-11 w-11 text-lg' : 'h-9 w-9 text-base';
  const titleSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-brand-primary via-purple-600 to-indigo-700 font-extrabold text-white shadow-glow-sm ring-1 ring-white/15`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4">
          <path d="M5 7h14L5 17h14" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="flex flex-col leading-tight">
        <div className="flex items-center gap-1.5">
          <span className={`${titleSize} font-bold tracking-tight text-txt-main`}>
            ZYNOR <span className="text-brand-secondary">HUMANIZE</span>
          </span>
        </div>
        {showSubBrand && (
          <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-txt-secondary">
            Powered by ZYNOR TECH
          </span>
        )}
        {showTagline && (
          <span className="text-xs text-txt-secondary">Your Platform. Your API. Your Intelligence.</span>
        )}
      </div>
    </div>
  );
}

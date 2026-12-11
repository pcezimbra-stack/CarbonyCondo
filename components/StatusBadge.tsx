import React from 'react';

export type BadgeTone = 'green' | 'amber' | 'red' | 'navy' | 'slate';

const TONE_CLASSES: Record<BadgeTone, string> = {
  green: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  amber: 'bg-amber-50 text-amber-800 border border-amber-200/80',
  red: 'bg-rose-50 text-rose-700 border border-rose-200/80',
  navy: 'bg-[#0F233A]/10 text-[#0F233A] border border-[#0F233A]/20',
  slate: 'bg-slate-100 text-slate-700 border border-slate-200/80',
};

interface StatusBadgeProps {
  tone: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

export function StatusBadge({
  tone,
  children,
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

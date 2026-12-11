'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthYear, shiftMonthKey } from '../lib/condoLogic';

interface MonthNavigatorProps {
  month: string;
  onChange: (nextMonth: string) => void;
}

export function MonthNavigator({ month, onChange }: MonthNavigatorProps) {
  return (
    <div className="inline-flex items-center gap-1 bg-white border border-[#E5E7EB] rounded-xl p-1">
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(month, -1))}
        aria-label="Mês anterior"
        className="p-2 rounded-lg text-slate-600 hover:text-[#0F233A] hover:bg-slate-100 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="px-3 text-sm font-semibold text-[#0F233A] min-w-[156px] text-center whitespace-nowrap">
        {formatMonthYear(month)}
      </span>
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(month, 1))}
        aria-label="Próximo mês"
        className="p-2 rounded-lg text-slate-600 hover:text-[#0F233A] hover:bg-slate-100 transition-colors"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

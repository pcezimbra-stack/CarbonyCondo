'use client';

import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import type { CondoState } from '../types/condo';
import {
  calculateAnnualBudgetComparison,
  formatCurrency,
  type BudgetRowComparison,
} from '../lib/condoLogic';

interface AnnualBudgetSectionProps {
  state: CondoState;
  editable: boolean;
  onUpdateBudgetItem?: (
    year: number,
    itemId: string,
    monthlyPlanned: number
  ) => void;
}

export function AnnualBudgetSection({
  state,
  editable,
  onUpdateBudgetItem,
}: AnnualBudgetSectionProps) {
  const availableYears = useMemo(
    () =>
      [...state.annualBudgets]
        .map((b) => b.year)
        .sort((a, b) => a - b),
    [state.annualBudgets]
  );

  const [selectedYear, setSelectedYear] = useState<number>(
    availableYears.includes(2026) ? 2026 : availableYears[0] || 2026
  );

  const activeBudget = useMemo(
    () =>
      state.annualBudgets.find((b) => b.year === selectedYear) ||
      state.annualBudgets[0] || {
        year: selectedYear,
        items: [],
      },
    [state.annualBudgets, selectedYear]
  );

  const comparison = useMemo(
    () =>
      calculateAnnualBudgetComparison(
        activeBudget,
        state.monthlyFees,
        state.transactions
      ),
    [activeBudget, state.monthlyFees, state.transactions]
  );

  const overallBarColor =
    comparison.expenseExecutionPct > 100
      ? 'bg-rose-600'
      : comparison.expenseExecutionPct > 85
        ? 'bg-amber-500'
        : 'bg-emerald-600';

  const overallPctColor =
    comparison.expenseExecutionPct > 100
      ? 'text-rose-700'
      : comparison.expenseExecutionPct > 85
        ? 'text-amber-700'
        : 'text-emerald-700';

  const renderSectionTable = (
    title: string,
    subtitle: string,
    rows: BudgetRowComparison[],
    totalMonthly: number,
    totalAnnual: number,
    totalActual: number,
    totalPct: number,
    kind: 'receita' | 'despesa'
  ) => (
    <section className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden print-container">
      <div className="px-6 py-4 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-xl font-semibold text-[#0F233A]">
            {title}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <span className="text-xs font-semibold text-slate-500 tabular-nums">
          Executado:{' '}
          <strong className="text-[#0F233A]">{totalPct.toFixed(1)}%</strong>
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs font-semibold text-slate-500">
              <th className="py-3 px-6">Categoria</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">
                Previsto Mensal
              </th>
              <th className="py-3 px-4 text-right whitespace-nowrap">
                Previsto Anual (×12)
              </th>
              <th className="py-3 px-4 text-right whitespace-nowrap">
                Realizado ({activeBudget.year})
              </th>
              <th className="py-3 px-4 text-right whitespace-nowrap">
                Saldo / Dif.
              </th>
              <th className="py-3 px-6 min-w-[170px]">Execução</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] text-sm">
            {rows.map((row) => {
              const barColor =
                kind === 'despesa'
                  ? row.tone === 'red'
                    ? 'bg-rose-600'
                    : row.tone === 'amber'
                      ? 'bg-amber-500'
                      : 'bg-emerald-600'
                  : row.percentExecuted >= 85
                    ? 'bg-emerald-600'
                    : 'bg-[#0F233A]';

              const pctTextColor =
                kind === 'despesa'
                  ? row.tone === 'red'
                    ? 'text-rose-700'
                    : row.tone === 'amber'
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  : row.percentExecuted >= 85
                    ? 'text-emerald-700'
                    : 'text-[#0F233A]';

              const statusHint =
                kind === 'despesa'
                  ? row.tone === 'red'
                    ? 'Acima do previsto'
                    : row.tone === 'amber'
                      ? 'Atenção (>85%)'
                      : 'Dentro do previsto'
                  : row.percentExecuted >= 100
                    ? 'Meta atingida'
                    : 'Em arrecadação';

              return (
                <tr key={row.id} className="hover:bg-[#F8F9FA]/60">
                  <td className="py-3.5 px-6 font-medium text-[#111827] whitespace-nowrap">
                    {row.category}
                  </td>

                  <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    {editable && onUpdateBudgetItem ? (
                      <BudgetNumericInput
                        ariaLabel={`Previsto mensal de ${row.category}`}
                        value={row.monthlyPlanned}
                        onCommit={(val) =>
                          onUpdateBudgetItem(activeBudget.year, row.id, val)
                        }
                      />
                    ) : (
                      <span className="text-slate-700">
                        {formatCurrency(row.monthlyPlanned)}
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    {editable && onUpdateBudgetItem ? (
                      <BudgetNumericInput
                        ariaLabel={`Previsto anual de ${row.category}`}
                        value={row.annualPlanned}
                        onCommit={(annualVal) =>
                          onUpdateBudgetItem(
                            activeBudget.year,
                            row.id,
                            Math.round((annualVal / 12) * 100) / 100
                          )
                        }
                      />
                    ) : (
                      <span className="font-medium text-[#0F233A]">
                        {formatCurrency(row.annualPlanned)}
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right font-semibold tabular-nums whitespace-nowrap text-[#111827]">
                    {formatCurrency(row.actual)}
                  </td>

                  <td
                    className={`py-3.5 px-4 text-right font-medium tabular-nums whitespace-nowrap ${
                      kind === 'despesa'
                        ? row.difference >= 0
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                        : row.actual >= row.annualPlanned
                          ? 'text-emerald-700'
                          : 'text-slate-600'
                    }`}
                  >
                    {kind === 'despesa'
                      ? formatCurrency(row.difference)
                      : formatCurrency(row.actual - row.annualPlanned)}
                  </td>

                  <td className="py-3.5 px-6">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={`font-semibold tabular-nums ${pctTextColor}`}>
                          {row.percentExecuted.toFixed(1)}%
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {statusHint}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{
                            width: `${Math.min(Math.max(row.percentExecuted, row.actual > 0 ? 3 : 0), 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-[#E5E7EB] bg-[#F8F9FA] font-semibold text-sm text-[#0F233A]">
              <td className="py-3.5 px-6">Total {kind === 'despesa' ? 'Despesas' : 'Receitas'}</td>
              <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                {formatCurrency(totalMonthly)}
              </td>
              <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                {formatCurrency(totalAnnual)}
              </td>
              <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                {formatCurrency(totalActual)}
              </td>
              <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                {kind === 'despesa'
                  ? formatCurrency(totalAnnual - totalActual)
                  : formatCurrency(totalActual - totalAnnual)}
              </td>
              <td className="py-3.5 px-6 tabular-nums">
                {totalPct.toFixed(1)}%
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );

  const totalMonthlyExpenses = comparison.expenseRows.reduce(
    (s, r) => s + r.monthlyPlanned,
    0
  );
  const totalMonthlyIncome = comparison.incomeRows.reduce(
    (s, r) => s + r.monthlyPlanned,
    0
  );

  return (
    <div className="space-y-6 print-expand">
      {/* Print-only formal banner */}
      <div className="hidden print-only border-b-2 border-[#0F233A] pb-4 mb-6">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-xs tracking-widest uppercase text-slate-500">
              Previsão Orçamentária Anual
            </p>
            <h1 className="font-serif text-2xl font-bold text-[#0F233A]">
              Condomínio Pedro I e II — Orçamento {activeBudget.year}
            </h1>
          </div>
          <p className="text-sm font-semibold text-[#0F233A] tabular-nums">
            Exercício {activeBudget.year}
          </p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#0F233A]">
            Previsão Orçamentária Anual · {activeBudget.year}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {editable
              ? 'Edite o valor previsto mensal ou anual de cada categoria para acompanhar o realizado no exercício.'
              : 'Acompanhamento transparente do orçamento previsto versus realizado no exercício.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
            role="group"
            aria-label="Selecionar ano do orçamento"
          >
            {availableYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors tabular-nums ${
                  activeBudget.year === yr
                    ? 'bg-white text-[#0F233A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F233A]'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Imprimir / Salvar PDF
          </button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#0F233A] text-white rounded-2xl p-5 print-container">
          <p className="text-xs font-medium text-slate-300">
            Orçamento Anual Previsto
          </p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-white tabular-nums mt-2">
            {formatCurrency(comparison.totalPlannedExpenses)}
          </p>
          <p className="text-xs text-slate-300 mt-1.5 tabular-nums">
            Receita prevista: {formatCurrency(comparison.totalPlannedIncome)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 print-container">
          <p className="text-xs font-medium text-slate-500">
            Total Realizado no Ano
          </p>
          <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F233A] tabular-nums mt-2">
            {formatCurrency(comparison.totalActualExpenses)}
          </p>
          <p className="text-xs text-slate-400 mt-1.5 tabular-nums">
            Arrecadado: {formatCurrency(comparison.totalActualIncome)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 print-container">
          <p className="text-xs font-medium text-slate-500">
            Saldo Orçamentário Disponível
          </p>
          <p
            className={`font-serif text-2xl sm:text-3xl font-semibold tabular-nums mt-2 ${
              comparison.availableBudget >= 0
                ? 'text-emerald-700'
                : 'text-rose-700'
            }`}
          >
            {formatCurrency(comparison.availableBudget)}
          </p>
          <p className="text-xs text-slate-400 mt-1.5">
            {comparison.availableBudget >= 0
              ? 'Margem restante para despesas'
              : 'Orçamento de despesas excedido'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 print-container flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">% Executado</p>
            <p
              className={`font-serif text-2xl sm:text-3xl font-semibold tabular-nums mt-2 ${overallPctColor}`}
            >
              {comparison.expenseExecutionPct.toFixed(1)}%
            </p>
          </div>
          <div className="mt-3 space-y-1">
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${overallBarColor}`}
                style={{
                  width: `${Math.min(comparison.expenseExecutionPct, 100)}%`,
                }}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Verde ≤ 85% · Âmbar 85–100% · Vermelho &gt; 100%
            </p>
          </div>
        </div>
      </div>

      {/* Despesas Previsto vs Realizado */}
      {renderSectionTable(
        'Despesas — Previsto vs. Realizado',
        'Acompanhamento anual de custos operacionais, manutenção e folha',
        comparison.expenseRows,
        totalMonthlyExpenses,
        comparison.totalPlannedExpenses,
        comparison.totalActualExpenses,
        comparison.expenseExecutionPct,
        'despesa'
      )}

      {/* Receitas Previsto vs Realizado */}
      {renderSectionTable(
        'Receitas — Previsto vs. Realizado',
        'Previsão de arrecadação condominial, fundo de reserva e receitas extras',
        comparison.incomeRows,
        totalMonthlyIncome,
        comparison.totalPlannedIncome,
        comparison.totalActualIncome,
        comparison.incomeExecutionPct,
        'receita'
      )}
    </div>
  );
}

interface BudgetNumericInputProps {
  ariaLabel: string;
  value: number;
  onCommit: (nextValue: number) => void;
}

function BudgetNumericInput({
  ariaLabel,
  value,
  onCommit,
}: BudgetNumericInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');

  const displayValue = focused ? draft : value.toFixed(2).replace('.', ',');

  const commitDraft = (raw: string) => {
    const cleaned = raw.replace(/\./g, '').replace(',', '.').trim();
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onCommit(Math.round(parsed * 100) / 100);
    }
  };

  return (
    <div className="inline-flex items-center justify-end gap-1">
      <span className="text-xs text-slate-400 no-print">R$</span>
      <input
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        value={displayValue}
        onFocus={() => {
          setFocused(true);
          setDraft(value.toFixed(2).replace('.', ','));
        }}
        onChange={(e) => {
          setDraft(e.target.value);
          const normalized = e.target.value.replace(',', '.').trim();
          const parsed = Number(normalized);
          if (Number.isFinite(parsed) && parsed >= 0) {
            onCommit(Math.round(parsed * 100) / 100);
          }
        }}
        onBlur={() => {
          commitDraft(draft);
          setFocused(false);
        }}
        className="w-28 text-right rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-sm font-medium text-[#0F233A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A] no-print"
      />
      <span className="hidden print-only tabular-nums">
        {formatCurrency(value)}
      </span>
    </div>
  );
}

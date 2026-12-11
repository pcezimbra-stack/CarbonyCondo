'use client';

import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import type { CondoState } from '../../types/condo';
import {
  calculateExpensesByCategory,
  calculateIncomeByCategory,
  calculateMonthSummary,
  formatCurrency,
  formatMonthYear,
  formatShortDate,
} from '../../lib/condoLogic';
import { MonthNavigator } from '../MonthNavigator';
import { StatusBadge } from '../StatusBadge';
import { AnnualBudgetSection } from '../AnnualBudgetSection';

interface ReportsViewProps {
  state: CondoState;
  activeMonth: string;
  onChangeMonth: (month: string) => void;
}

interface StatementRow {
  id: string;
  description: string;
  sublabel: string;
  date: string;
  statusLabel: string;
  statusTone: 'green' | 'amber' | 'red';
  amount: number;
  isIncome: boolean;
}

export function ReportsView({
  state,
  activeMonth,
  onChangeMonth,
}: ReportsViewProps) {
  const [activeTab, setActiveTab] = useState<'mensal' | 'orcamento'>('mensal');

  const summary = useMemo(
    () =>
      calculateMonthSummary(
        state.openingBalance,
        state.monthlyFees,
        state.transactions,
        activeMonth
      ),
    [state.openingBalance, state.monthlyFees, state.transactions, activeMonth]
  );

  const incomeByCategory = useMemo(
    () =>
      calculateIncomeByCategory(
        state.monthlyFees,
        state.transactions,
        activeMonth
      ),
    [state.monthlyFees, state.transactions, activeMonth]
  );

  const expensesByCategory = useMemo(
    () =>
      calculateExpensesByCategory(state.transactions, activeMonth).filter(
        (item) => item.amount > 0
      ),
    [state.transactions, activeMonth]
  );

  const statementRows = useMemo<StatementRow[]>(() => {
    const rows: StatementRow[] = [];

    // Group paid charges in activeMonth by chargeType so extra charges appear transparently
    const paidChargesByType = new Map<
      string,
      { count: number; totalCount: number; amount: number; dueDate: string }
    >();

    for (const fee of state.monthlyFees) {
      if (fee.month !== activeMonth) continue;
      const key = fee.chargeType || 'Taxa condominial';
      const current = paidChargesByType.get(key) || {
        count: 0,
        totalCount: 0,
        amount: 0,
        dueDate: fee.dueDate,
      };
      current.totalCount += 1;
      if (fee.status === 'pago') {
        current.count += 1;
        current.amount += fee.amount;
      }
      paidChargesByType.set(key, current);
    }

    for (const [chargeType, info] of paidChargesByType.entries()) {
      if (info.count === 0) continue;
      rows.push({
        id: `charges-summary-${activeMonth}-${chargeType}`,
        description: `${chargeType} recebidas (${info.count}/${info.totalCount} cobranças)`,
        sublabel: chargeType,
        date: info.dueDate || `${activeMonth}-10`,
        statusLabel: 'Recebido',
        statusTone: 'green',
        amount: info.amount,
        isIncome: true,
      });
    }

    const monthTx = state.transactions
      .filter((t) => t.month === activeMonth)
      .sort((a, b) => b.date.localeCompare(a.date));

    for (const tx of monthTx) {
      const isIncome = tx.type === 'receita';
      rows.push({
        id: tx.id,
        description: tx.description,
        sublabel: tx.category,
        date: tx.date,
        statusLabel:
          tx.status === 'efetivado'
            ? isIncome
              ? 'Recebido'
              : 'Pago'
            : isIncome
              ? 'A receber'
              : 'A pagar',
        statusTone:
          tx.status === 'efetivado' ? 'green' : isIncome ? 'amber' : 'red',
        amount: tx.amount,
        isIncome,
      });
    }

    return rows;
  }, [activeMonth, state.monthlyFees, state.transactions]);

  return (
    <div className="space-y-6 print-expand">
      {/* Screen Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Transparência Financeira · Todos os perfis
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] mt-1">
            Prestação de Contas
          </h1>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start lg:self-auto"
          role="tablist"
          aria-label="Visualização da prestação de contas"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mensal'}
            onClick={() => setActiveTab('mensal')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'mensal'
                ? 'bg-white text-[#0F233A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F233A]'
            }`}
          >
            Movimentação mensal
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'orcamento'}
            onClick={() => setActiveTab('orcamento')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'orcamento'
                ? 'bg-white text-[#0F233A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F233A]'
            }`}
          >
            Orçamento anual
          </button>
        </div>
      </header>

      {activeTab === 'orcamento' ? (
        <AnnualBudgetSection state={state} editable={false} />
      ) : (
        <>
          {/* Print-only formal banner */}
          <div className="hidden print-only border-b-2 border-[#0F233A] pb-4 mb-6">
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-xs tracking-widest uppercase text-slate-500">
                  Demonstrativo Financeiro Oficial
                </p>
                <h1 className="font-serif text-2xl font-bold text-[#0F233A]">
                  Condomínio Pedro I e II — Prestação de Contas
                </h1>
              </div>
              <p className="text-sm font-semibold text-[#0F233A]">
                {formatMonthYear(activeMonth)}
              </p>
            </div>
          </div>

          {/* Month Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 no-print">
            <MonthNavigator month={activeMonth} onChange={onChangeMonth} />
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
          </div>

          {/* 4 Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 print-container">
              <p className="text-xs font-medium text-slate-500">
                Entradas do Mês
              </p>
              <p className="font-serif text-2xl sm:text-3xl font-semibold text-emerald-700 tabular-nums mt-2">
                {formatCurrency(summary.monthIncome)}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Receitas efetivamente recebidas
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 print-container">
              <p className="text-xs font-medium text-slate-500">
                Saídas do Mês
              </p>
              <p className="font-serif text-2xl sm:text-3xl font-semibold text-rose-700 tabular-nums mt-2">
                {formatCurrency(summary.monthExpenses)}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Despesas efetivamente pagas
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 print-container">
              <p className="text-xs font-medium text-slate-500">
                Resultado do Mês
              </p>
              <p
                className={`font-serif text-2xl sm:text-3xl font-semibold tabular-nums mt-2 ${
                  summary.monthResult >= 0
                    ? 'text-emerald-700'
                    : 'text-rose-700'
                }`}
              >
                {summary.monthResult >= 0 ? '+' : ''}
                {formatCurrency(summary.monthResult)}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Diferença entre entradas e saídas
              </p>
            </div>

            <div className="bg-[#0F233A] text-white rounded-2xl p-5 print-container">
              <p className="text-xs font-medium text-slate-300">
                Saldo em Caixa
              </p>
              <p className="font-serif text-2xl sm:text-3xl font-semibold text-white tabular-nums mt-2">
                {formatCurrency(summary.cashBalance)}
              </p>
              <p className="text-xs text-slate-300 mt-1">
                Posição acumulada em {formatMonthYear(activeMonth)}
              </p>
            </div>
          </div>

          {/* 2-Column Layout: Movimentação do mês + Por categoria */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left: Table Movimentação do mês */}
            <section className="xl:col-span-8 bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden print-container">
              <div className="px-6 py-5 border-b border-[#E5E7EB]">
                <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
                  Movimentação do mês
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Demonstrativo de {formatMonthYear(activeMonth)}
                </p>
              </div>

              {statementRows.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Nenhuma movimentação registrada em{' '}
                  {formatMonthYear(activeMonth)}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs font-semibold text-slate-500">
                        <th className="py-3 px-6">Descrição</th>
                        <th className="py-3 px-4 whitespace-nowrap">Data</th>
                        <th className="py-3 px-4 whitespace-nowrap">
                          Situação
                        </th>
                        <th className="py-3 px-6 text-right whitespace-nowrap">
                          Valor
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB] text-sm">
                      {statementRows.map((row) => (
                        <tr key={row.id} className="hover:bg-[#F8F9FA]/70">
                          <td className="py-3.5 px-6">
                            <p className="font-medium text-[#111827]">
                              {row.description}
                            </p>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {row.sublabel}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {formatShortDate(row.date)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <StatusBadge tone={row.statusTone}>
                              {row.statusLabel}
                            </StatusBadge>
                          </td>
                          <td
                            className={`py-3.5 px-6 text-right font-semibold tabular-nums whitespace-nowrap ${
                              row.isIncome
                                ? 'text-emerald-700'
                                : 'text-rose-700'
                            }`}
                          >
                            {row.isIncome ? '+' : '-'}{' '}
                            {formatCurrency(row.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Right: Por categoria */}
            <aside className="xl:col-span-4 bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-6 print-container">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
                  Por categoria
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Composição efetivada no mês
                </p>
              </div>

              {/* Receitas Recebidas */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                  <h3 className="text-xs font-semibold text-emerald-700">
                    Receitas Recebidas
                  </h3>
                  <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                    {formatCurrency(summary.monthIncome)}
                  </span>
                </div>

                {incomeByCategory.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Nenhuma receita recebida neste mês.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {incomeByCategory.map((item) => (
                      <div key={item.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">
                            {item.category}
                          </span>
                          <span className="tabular-nums text-slate-600">
                            {formatCurrency(item.amount)} ({item.percentage}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600"
                            style={{
                              width: `${Math.max(item.percentage, 3)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Despesas Pagas */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                  <h3 className="text-xs font-semibold text-rose-700">
                    Despesas Pagas
                  </h3>
                  <span className="text-xs font-semibold text-rose-700 tabular-nums">
                    {formatCurrency(summary.monthExpenses)}
                  </span>
                </div>

                {expensesByCategory.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Nenhuma despesa paga neste mês.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {expensesByCategory.map((item) => (
                      <div key={item.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">
                            {item.category}
                          </span>
                          <span className="tabular-nums text-slate-600">
                            {formatCurrency(item.amount)} ({item.percentage}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.max(item.percentage, 3)}%`,
                              backgroundColor: item.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarPlus,
  Check,
  FileDown,
  Paperclip,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import type { CondoState, MonthlyFee } from '../../types/condo';
import {
  calculateExpensesByCategory,
  calculateMonthSummary,
  formatCurrency,
  formatMonthYear,
  formatShortDate,
  generateMissingMonthlyFees,
} from '../../lib/condoLogic';
import { MonthNavigator } from '../MonthNavigator';
import { StatusBadge } from '../StatusBadge';
import { Modal } from '../Modal';
import type { PreviewTarget } from '../FilePreviewModal';

interface FinanceViewProps {
  state: CondoState;
  activeMonth: string;
  onChangeMonth: (month: string) => void;
  onOpenNewTransaction: () => void;
  onGenerateFees: (fees: MonthlyFee[]) => void;
  onToggleFeeStatus: (feeId: string) => void;
  onDeleteTransaction: (txId: string) => void;
  onToggleTransactionStatus: (txId: string) => void;
  onOpenPreview: (target: PreviewTarget) => void;
  onOpenPrintableSummary: () => void;
  onToast: (message: string) => void;
}

export function FinanceView({
  state,
  activeMonth,
  onChangeMonth,
  onOpenNewTransaction,
  onGenerateFees,
  onToggleFeeStatus,
  onDeleteTransaction,
  onToggleTransactionStatus,
  onOpenPreview,
  onOpenPrintableSummary,
  onToast,
}: FinanceViewProps) {
  const [activeTab, setActiveTab] = useState<'mensalidades' | 'lancamentos'>(
    'mensalidades'
  );
  const [feeFilter, setFeeFilter] = useState<'todas' | 'pagas' | 'pendentes'>(
    'todas'
  );
  const [txStatusFilter, setTxStatusFilter] = useState<
    'todos' | 'pagos' | 'em_aberto'
  >('todos');
  const [txUnitFilter, setTxUnitFilter] = useState<string>('todas');
  const [generateModalOpen, setGenerateModalOpen] = useState(false);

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

  const expensesByCategory = useMemo(
    () => calculateExpensesByCategory(state.transactions, activeMonth),
    [state.transactions, activeMonth]
  );

  const totalCategoryExpenses = expensesByCategory.reduce(
    (sum, item) => sum + item.amount,
    0
  );
  const chartData = expensesByCategory.filter((item) => item.amount > 0);

  const monthFees = useMemo(() => {
    const unitOrder = new Map(state.units.map((u, idx) => [u.id, idx]));
    return state.monthlyFees
      .filter((f) => f.month === activeMonth)
      .sort(
        (a, b) =>
          (unitOrder.get(a.unitId) ?? 99) - (unitOrder.get(b.unitId) ?? 99)
      );
  }, [state.monthlyFees, state.units, activeMonth]);

  const missingUnitsCount = useMemo(() => {
    const existing = new Set(monthFees.map((f) => f.unitId));
    return state.units.filter((u) => !existing.has(u.id)).length;
  }, [monthFees, state.units]);

  const filteredFees = useMemo(() => {
    return monthFees.filter((f) => {
      if (feeFilter === 'pagas') return f.status === 'pago';
      if (feeFilter === 'pendentes') return f.status !== 'pago';
      return true;
    });
  }, [monthFees, feeFilter]);

  const filteredTransactions = useMemo(() => {
    return state.transactions
      .filter((t) => t.month === activeMonth)
      .filter((t) => {
        if (txStatusFilter === 'pagos') return t.status === 'efetivado';
        if (txStatusFilter === 'em_aberto') return t.status === 'em_aberto';
        return true;
      })
      .filter((t) => {
        if (txUnitFilter === 'todas') return true;
        return t.unitId === txUnitFilter;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.transactions, activeMonth, txStatusFilter, txUnitFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Caixa e Cobranças · Administração
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] mt-1">
            Financeiro
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPrintableSummary}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 text-sm font-medium text-[#0F233A] transition-colors whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            Resumo em PDF
          </button>
          <button
            type="button"
            onClick={() => setGenerateModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 text-sm font-medium text-[#0F233A] transition-colors whitespace-nowrap"
          >
            <CalendarPlus className="w-4 h-4" />
            Gerar mensalidades
          </button>
          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo lançamento
          </button>
        </div>
      </header>

      {/* Month Navigator & Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <MonthNavigator month={activeMonth} onChange={onChangeMonth} />

        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto"
          role="tablist"
          aria-label="Seções financeiras"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mensalidades'}
            onClick={() => setActiveTab('mensalidades')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'mensalidades'
                ? 'bg-white text-[#0F233A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F233A]'
            }`}
          >
            Mensalidades
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lancamentos'}
            onClick={() => setActiveTab('lancamentos')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'lancamentos'
                ? 'bg-white text-[#0F233A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F233A]'
            }`}
          >
            Lançamentos
          </button>
        </div>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#0F233A] text-white rounded-2xl p-6">
          <p className="text-xs font-medium text-slate-300">Saldo em Caixa</p>
          <p className="font-serif text-3xl font-semibold text-white tabular-nums mt-2">
            {formatCurrency(summary.cashBalance)}
          </p>
          <p className="text-xs text-slate-300 mt-1.5">
            Acumulado até {formatMonthYear(activeMonth)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6">
          <p className="text-xs font-medium text-slate-500">Entradas do Mês</p>
          <p className="font-serif text-3xl font-semibold text-emerald-700 tabular-nums mt-2">
            {formatCurrency(summary.monthIncome)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {formatCurrency(summary.pendingIncome)} ainda a receber
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6">
          <p className="text-xs font-medium text-slate-500">Saídas do Mês</p>
          <p className="font-serif text-3xl font-semibold text-rose-700 tabular-nums mt-2">
            {formatCurrency(summary.monthExpenses)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {formatCurrency(summary.pendingExpenses)} previsto(s) a pagar
          </p>
        </div>
      </div>

      {/* Gastos por categoria (Recharts Donut + Horizontal Bars) */}
      <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
              Gastos por categoria
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Despesas pagas em {formatMonthYear(activeMonth)}
            </p>
          </div>
          <span className="text-sm font-semibold text-[#0F233A] tabular-nums">
            Total: {formatCurrency(totalCategoryExpenses)}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Donut Chart */}
          <div className="lg:col-span-5 flex items-center justify-center py-2">
            {chartData.length > 0 ? (
              <div className="relative w-[220px] h-[220px] shrink-0">
                <PieChart width={220} height={220}>
                  <Pie
                    data={chartData}
                    dataKey="amount"
                    nameKey="category"
                    cx={110}
                    cy={110}
                    innerRadius={66}
                    outerRadius={96}
                    paddingAngle={2}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value))}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E5E7EB',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[11px] text-slate-400 font-medium">
                    Total pago
                  </span>
                  <span className="font-serif text-lg font-semibold text-[#0F233A] tabular-nums mt-0.5">
                    {formatCurrency(totalCategoryExpenses)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-center text-sm text-slate-400">
                Nenhuma despesa paga registrada neste mês.
              </div>
            )}
          </div>

          {/* Horizontal Breakdown Bars */}
          <div className="lg:col-span-7 space-y-3.5">
            {expensesByCategory.map((item) => (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium text-[#111827]">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.category}
                  </span>
                  <span className="tabular-nums text-slate-700 font-medium">
                    {formatCurrency(item.amount)}{' '}
                    <span className="text-xs text-slate-400 ml-1">
                      ({item.percentage.toFixed(1)}%)
                    </span>
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(item.percentage, item.amount > 0 ? 2 : 0)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Active Tab Content */}
      {activeTab === 'mensalidades' ? (
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
                Mensalidades — {formatMonthYear(activeMonth)}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {monthFees.length} cobrança(s) gerada(s) para o mês
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
              {(
                [
                  { id: 'todas', label: 'Todas' },
                  { id: 'pagas', label: 'Pagas' },
                  { id: 'pendentes', label: 'Pendentes' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFeeFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    feeFilter === opt.id
                      ? 'bg-white text-[#0F233A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F233A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {monthFees.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-[#E5E7EB] rounded-xl">
              <p className="text-sm text-slate-500">
                Nenhuma mensalidade gerada para {formatMonthYear(activeMonth)}.
              </p>
              <button
                type="button"
                onClick={() => setGenerateModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F233A] text-white text-xs font-semibold hover:bg-[#173454]"
              >
                <CalendarPlus className="w-4 h-4" />
                Gerar mensalidades do mês
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {filteredFees.map((fee) => {
                const unit = state.units.find((u) => u.id === fee.unitId);
                const tone =
                  fee.status === 'pago'
                    ? 'green'
                    : fee.status === 'atrasado'
                      ? 'red'
                      : 'amber';
                const statusLabel =
                  fee.status === 'pago'
                    ? 'Pago'
                    : fee.status === 'atrasado'
                      ? 'Atrasado'
                      : 'Pendente';

                return (
                  <div
                    key={fee.id}
                    className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-16 text-sm font-semibold text-[#0F233A] tabular-nums shrink-0">
                        {unit?.number || fee.unitId}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#111827] truncate">
                          {unit?.residentName || 'Sem morador cadastrado'}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Vencimento {formatShortDate(fee.dueDate)}
                          {fee.paidAt
                            ? ` · Pago em ${formatShortDate(fee.paidAt)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 md:justify-end">
                      {fee.receipt && (
                        <button
                          type="button"
                          onClick={() =>
                            fee.receipt &&
                            onOpenPreview({
                              title: `Comprovante — Unidade ${unit?.number || fee.unitId}`,
                              subtitle: formatMonthYear(fee.month),
                              file: fee.receipt,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100 text-xs font-medium whitespace-nowrap"
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                          Ver comprovante
                        </button>
                      )}

                      <span className="text-sm font-semibold text-[#0F233A] tabular-nums min-w-[84px] md:text-right">
                        {formatCurrency(fee.amount)}
                      </span>

                      <StatusBadge tone={tone}>{statusLabel}</StatusBadge>

                      <button
                        type="button"
                        onClick={() => onToggleFeeStatus(fee.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          fee.status === 'pago'
                            ? 'border border-[#E5E7EB] text-slate-600 hover:bg-slate-100'
                            : 'bg-[#0F233A] text-white hover:bg-[#173454]'
                        }`}
                      >
                        {fee.status === 'pago' ? (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reabrir
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Marcar pago
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
                Lançamentos — {formatMonthYear(activeMonth)}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Receitas extras e despesas registradas no período
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                {(
                  [
                    { id: 'todos', label: 'Todos' },
                    { id: 'pagos', label: 'Pagos' },
                    { id: 'em_aberto', label: 'Em aberto' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTxStatusFilter(opt.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      txStatusFilter === opt.id
                        ? 'bg-white text-[#0F233A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F233A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filtrar lançamentos por unidade"
                value={txUnitFilter}
                onChange={(e) => setTxUnitFilter(e.target.value)}
                className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
              >
                <option value="todas">Todas as unidades</option>
                {state.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    Unidade {u.number}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-[#E5E7EB] rounded-xl">
              Nenhum lançamento encontrado com os filtros selecionados.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {filteredTransactions.map((tx) => {
                const isIncome = tx.type === 'receita';
                const unit = tx.unitId
                  ? state.units.find((u) => u.id === tx.unitId)
                  : null;
                const statusLabel =
                  tx.status === 'efetivado'
                    ? isIncome
                      ? 'Recebido'
                      : 'Pago'
                    : isIncome
                      ? 'A receber'
                      : 'A pagar';

                const statusTone =
                  tx.status === 'efetivado'
                    ? 'green'
                    : isIncome
                      ? 'amber'
                      : 'red';

                return (
                  <div
                    key={tx.id}
                    className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          isIncome
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowUpRight className="w-4 h-4" />
                        ) : (
                          <ArrowDownLeft className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827]">
                          {tx.description}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {tx.category}
                          {unit ? ` · Unidade ${unit.number}` : ''} ·{' '}
                          <span className="tabular-nums">
                            {formatShortDate(tx.date)}
                          </span>
                        </p>
                        {tx.notes && (
                          <p className="text-xs text-slate-400 mt-0.5">
                            {tx.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 md:justify-end">
                      <button
                        type="button"
                        onClick={() => onToggleTransactionStatus(tx.id)}
                        title="Clique para alternar situação"
                        className="cursor-pointer"
                      >
                        <StatusBadge tone={statusTone}>
                          {statusLabel}
                        </StatusBadge>
                      </button>

                      <span
                        className={`text-sm font-semibold tabular-nums min-w-[96px] md:text-right ${
                          isIncome ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isIncome ? '+' : '-'} {formatCurrency(tx.amount)}
                      </span>

                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(tx.id)}
                        aria-label={`Excluir lançamento ${tx.description}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Modal: Gerar Mensalidades */}
      {generateModalOpen && (
        <GenerateFeesModal
          open
          onClose={() => setGenerateModalOpen(false)}
          activeMonth={activeMonth}
          missingUnitsCount={missingUnitsCount}
          onConfirm={(amount, dueDate) => {
            const created = generateMissingMonthlyFees(
              state.units,
              state.monthlyFees,
              activeMonth,
              amount,
              dueDate
            );
            if (created.length === 0) {
              onToast(
                `Todas as unidades já possuem cobrança em ${formatMonthYear(activeMonth)}.`
              );
            } else {
              onGenerateFees(created);
              onToast(
                `${created.length} mensalidade(s) gerada(s) para ${formatMonthYear(activeMonth)}.`
              );
            }
            setGenerateModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

interface GenerateFeesModalProps {
  open: boolean;
  onClose: () => void;
  activeMonth: string;
  missingUnitsCount: number;
  onConfirm: (amount: number, dueDate: string) => void;
}

function GenerateFeesModal({
  open,
  onClose,
  activeMonth,
  missingUnitsCount,
  onConfirm,
}: GenerateFeesModalProps) {
  const [amountStr, setAmountStr] = useState('550,00');
  const [dueDate, setDueDate] = useState(`${activeMonth}-10`);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(amountStr.replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) {
      setError('Informe um valor válido por unidade.');
      return;
    }
    if (!dueDate) {
      setError('Informe a data de vencimento.');
      return;
    }
    onConfirm(Math.round(val * 100) / 100, dueDate);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Gerar mensalidades"
      subtitle={`Competência ${formatMonthYear(activeMonth)}`}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#0F233A]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="generate-fees-form"
            disabled={missingUnitsCount === 0}
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0F233A] hover:bg-[#173454] disabled:opacity-50 rounded-xl"
          >
            Gerar cobranças
          </button>
        </>
      }
    >
      <form
        id="generate-fees-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <div
          className={`rounded-xl p-4 text-sm border ${
            missingUnitsCount > 0
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {missingUnitsCount > 0 ? (
            <>
              <strong>{missingUnitsCount} unidade(s)</strong> ainda não possuem
              cobrança lançada para{' '}
              <strong>{formatMonthYear(activeMonth)}</strong>.
            </>
          ) : (
            <>
              Todas as 12 unidades já possuem cobrança gerada para{' '}
              <strong>{formatMonthYear(activeMonth)}</strong>. Navegue para
              outro mês para gerar novas mensalidades.
            </>
          )}
        </div>

        <div>
          <label
            htmlFor="gen-fee-amount"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Valor por unidade (R$)
          </label>
          <input
            id="gen-fee-amount"
            type="text"
            inputMode="decimal"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
        </div>

        <div>
          <label
            htmlFor="gen-fee-due"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Data de vencimento
          </label>
          <input
            id="gen-fee-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
        </div>

        {error && (
          <p role="alert" className="text-xs text-rose-700">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

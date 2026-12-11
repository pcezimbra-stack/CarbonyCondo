'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Paperclip,
  Pin,
  Plus,
  Upload,
  Wrench,
} from 'lucide-react';
import type {
  CondoState,
  NavSection,
  SessionUser,
  StoredFile,
} from '../../types/condo';
import {
  calculateMonthlyFeeStats,
  calculateMonthSummary,
  canManageCondo,
  formatCurrency,
  formatFullDatePtBr,
  formatMonthYear,
  formatShortDate,
} from '../../lib/condoLogic';
import { uploadFile } from '../../services/storageService';
import { StatusBadge } from '../StatusBadge';
import type { PreviewTarget } from '../FilePreviewModal';

interface DashboardViewProps {
  state: CondoState;
  user: SessionUser;
  activeMonth: string;
  onNavigate: (section: NavSection) => void;
  onOpenNewTransaction: () => void;
  onConfirmNoticeRead: (noticeId: string) => void;
  onUploadFeeReceipt: (feeId: string, file: StoredFile) => void;
  onOpenPreview: (target: PreviewTarget) => void;
  onOpenUnitSummary: (unitId: string) => void;
  onToast: (message: string) => void;
}

export function DashboardView({
  state,
  user,
  activeMonth,
  onNavigate,
  onOpenNewTransaction,
  onConfirmNoticeRead,
  onUploadFeeReceipt,
  onOpenPreview,
  onOpenUnitSummary,
  onToast,
}: DashboardViewProps) {
  const isAdmin = canManageCondo(user.role);
  const receiptInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const summary = calculateMonthSummary(
    state.openingBalance,
    state.monthlyFees,
    state.transactions,
    activeMonth
  );
  const feeStats = calculateMonthlyFeeStats(state.monthlyFees, activeMonth);
  const openTickets = state.tickets.filter((t) => t.status !== 'resolvido');
  const sortedNotices = [...state.notices]
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, 3);
  const recentTickets = [...state.tickets]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);

  const firstName = user.name.split(' ')[0];
  const fullDate = formatFullDatePtBr(new Date(2026, 11, 10));

  // Resident-specific data
  const userUnit = user.unitId
    ? state.units.find((u) => u.id === user.unitId)
    : null;
  const userCurrentFee = user.unitId
    ? state.monthlyFees.find(
        (f) => f.unitId === user.unitId && f.month === activeMonth
      )
    : null;

  const handleReceiptChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !userCurrentFee) return;
    setUploadingReceipt(true);
    try {
      const { file: stored } = await uploadFile(file, 'comprovantes');
      onUploadFeeReceipt(userCurrentFee.id, stored);
      onToast('Comprovante enviado com sucesso para conferência do síndico.');
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Erro ao enviar comprovante.'
      );
    } finally {
      setUploadingReceipt(false);
      e.target.value = '';
    }
  };

  if (!isAdmin) {
    // VISÃO MORADOR
    return (
      <div className="space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">{fullDate}</p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] mt-1">
              Olá, {firstName}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('chamados')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Abrir chamado
          </button>
        </header>

        {/* Top Row: Own Unit Card + Condo Balance Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Own Unit Fee Card */}
          <div className="lg:col-span-7 bg-[#0F233A] text-white rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-300">
                  Minha Unidade · {formatMonthYear(activeMonth)}
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-1">
                  {userUnit
                    ? `Unidade ${userUnit.number}`
                    : 'Unidade não vinculada'}
                </h2>
                {userUnit && (
                  <p className="text-xs text-slate-300 mt-1">
                    Bloco {userUnit.block} · {userUnit.floor}º andar ·{' '}
                    {userUnit.residentLink}
                  </p>
                )}
              </div>
              {userCurrentFee && (
                <StatusBadge
                  tone={
                    userCurrentFee.status === 'pago'
                      ? 'green'
                      : userCurrentFee.status === 'atrasado'
                        ? 'red'
                        : 'amber'
                  }
                >
                  {userCurrentFee.status === 'pago'
                    ? 'Pago'
                    : userCurrentFee.status === 'atrasado'
                      ? 'Atrasado'
                      : 'Pendente'}
                </StatusBadge>
              )}
            </div>

            {userUnit && userCurrentFee ? (
              <div className="mt-6 pt-5 border-t border-white/15 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-300">
                    Mensalidade de {formatMonthYear(activeMonth)}
                  </p>
                  <p className="font-serif text-3xl sm:text-4xl font-semibold tabular-nums mt-1">
                    {formatCurrency(userCurrentFee.amount)}
                  </p>
                  <p className="text-xs text-slate-300 mt-1 tabular-nums">
                    Vencimento em {formatShortDate(userCurrentFee.dueDate)}
                    {userCurrentFee.paidAt
                      ? ` · Pago em ${formatShortDate(userCurrentFee.paidAt)}`
                      : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    ref={receiptInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={handleReceiptChange}
                  />
                  {userCurrentFee.receipt && (
                    <button
                      type="button"
                      onClick={() =>
                        userCurrentFee.receipt &&
                        onOpenPreview({
                          title: `Comprovante — Unidade ${userUnit.number}`,
                          subtitle: formatMonthYear(activeMonth),
                          file: userCurrentFee.receipt,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      Ver comprovante
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={uploadingReceipt}
                    onClick={() => receiptInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#0F233A] hover:bg-slate-100 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingReceipt
                      ? 'Enviando...'
                      : userCurrentFee.receipt
                        ? 'Atualizar comprovante'
                        : 'Enviar comprovante'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 pt-5 border-t border-white/15 text-sm text-slate-300">
                Peça ao síndico para vincular seu e-mail{' '}
                <span className="font-semibold text-white">{user.email}</span> à
                sua unidade na tela de Unidades.
              </div>
            )}
          </div>

          {/* Condo Balance Summary Card */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E7EB] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500">
                  Resumo do Condomínio
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('prestacao')}
                  className="text-xs font-semibold text-[#0F233A] hover:underline inline-flex items-center gap-1"
                >
                  Prestação de contas
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Saldo em Caixa · {formatMonthYear(activeMonth)}
              </p>
              <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] tabular-nums mt-2">
                {formatCurrency(summary.cashBalance)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-6 pt-5 border-t border-[#E5E7EB]">
              <div>
                <p className="text-xs text-slate-500">Entradas no mês</p>
                <p className="text-base font-semibold text-emerald-700 tabular-nums mt-0.5">
                  {formatCurrency(summary.monthIncome)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Saídas no mês</p>
                <p className="text-base font-semibold text-rose-700 tabular-nums mt-0.5">
                  {formatCurrency(summary.monthExpenses)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Notices + Tickets */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Últimos avisos com botão rápido Confirmar leitura */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
                Últimos avisos
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('avisos')}
                className="text-xs font-semibold text-[#0F233A] hover:underline"
              >
                Ver todos
              </button>
            </div>

            <div className="divide-y divide-[#E5E7EB]">
              {sortedNotices.map((notice) => {
                const isRead = notice.readByEmails.includes(user.email);
                return (
                  <div key={notice.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          {notice.pinned && (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0F233A]">
                              <Pin className="w-3 h-3" />
                              Fixado
                            </span>
                          )}
                          {notice.pinned && <span aria-hidden="true">·</span>}
                          <span>{notice.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatShortDate(notice.createdAt)}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-[#111827] mt-1">
                          {notice.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                          {notice.content}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        {notice.readByEmails.length} confirmações de leitura
                      </span>
                      {isRead ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <Check className="w-3.5 h-3.5" />
                          Leitura confirmada
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onConfirmNoticeRead(notice.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F233A] hover:bg-[#173454] text-white text-xs font-medium transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Confirmar leitura
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Chamados recentes */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
                Chamados recentes
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('chamados')}
                className="text-xs font-semibold text-[#0F233A] hover:underline"
              >
                Ver todos
              </button>
            </div>

            <div className="divide-y divide-[#E5E7EB]">
              {recentTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="py-4 first:pt-0 last:pb-0 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      {ticket.category} · {formatShortDate(ticket.createdAt)}
                    </span>
                    <StatusBadge
                      tone={
                        ticket.status === 'resolvido'
                          ? 'green'
                          : ticket.status === 'em_andamento'
                            ? 'amber'
                            : 'red'
                      }
                    >
                      {ticket.status === 'resolvido'
                        ? 'Resolvido'
                        : ticket.status === 'em_andamento'
                          ? 'Em andamento'
                          : 'Aberto'}
                    </StatusBadge>
                  </div>
                  <h3 className="text-sm font-semibold text-[#111827]">
                    {ticket.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {ticket.location} · por {ticket.authorName}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // VISÃO SÍNDICO / SUPORTE
  const monthFeesByUnit = new Map(
    state.monthlyFees
      .filter((f) => f.month === activeMonth)
      .map((f) => [f.unitId, f])
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">{fullDate}</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] mt-1">
            Olá, {firstName}
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenNewTransaction}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo lançamento
        </button>
      </header>

      {/* Hero Row: Deep Navy Saldo em Caixa + 3 Indicator Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Dominant Focal Anchor: Deep Navy Saldo em Caixa */}
        <div className="xl:col-span-5 bg-[#0F233A] text-white rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-300">
                Saldo em Caixa
              </span>
              <span className="text-xs text-slate-300">
                {formatMonthYear(activeMonth)}
              </span>
            </div>
            <p className="font-serif text-4xl font-semibold text-white tabular-nums mt-3 tracking-tight">
              {formatCurrency(summary.cashBalance)}
            </p>
            <p className="text-sm text-slate-300 mt-2">
              {feeStats.paidCount} de {state.units.length} unidades com a
              mensalidade em dia
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-7 pt-5 border-t border-white/15">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-300">
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                Entradas do mês
              </div>
              <p className="font-serif text-xl font-semibold text-white tabular-nums mt-1">
                {formatCurrency(summary.monthIncome)}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-300">
                <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
                Saídas do mês
              </div>
              <p className="font-serif text-xl font-semibold text-white tabular-nums mt-1">
                {formatCurrency(summary.monthExpenses)}
              </p>
            </div>
          </div>
        </div>

        {/* 3 Indicator Cards */}
        <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('financeiro')}
            className="bg-white rounded-2xl border border-[#E5E7EB] hover:border-[#0F233A]/30 p-5 text-left flex flex-col justify-between transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                Mensalidades em dia
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
            <div className="mt-6">
              <p className="font-serif text-3xl font-semibold text-[#0F233A] tabular-nums">
                {feeStats.paidCount}/{state.units.length}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">
                {feeStats.pendingCount} pendente(s) · {feeStats.overdueCount}{' '}
                atraso(s)
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('financeiro')}
            className="bg-white rounded-2xl border border-[#E5E7EB] hover:border-[#0F233A]/30 p-5 text-left flex flex-col justify-between transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                Em atraso
              </span>
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            </div>
            <div className="mt-6">
              <p className="font-serif text-3xl font-semibold text-rose-700 tabular-nums">
                {feeStats.overdueCount}
              </p>
              <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                {formatCurrency(feeStats.overdueAmount)} em aberto
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('chamados')}
            className="bg-white rounded-2xl border border-[#E5E7EB] hover:border-[#0F233A]/30 p-5 text-left flex flex-col justify-between transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                Chamados abertos
              </span>
              <Wrench className="w-4 h-4 text-amber-600 shrink-0" />
            </div>
            <div className="mt-6">
              <p className="font-serif text-3xl font-semibold text-[#0F233A] tabular-nums">
                {openTickets.length}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">
                {state.tickets.filter((t) => t.status === 'aberto').length}{' '}
                novo(s) ·{' '}
                {
                  state.tickets.filter((t) => t.status === 'em_andamento')
                    .length
                }{' '}
                andamento
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* 12 Units Monthly Status Grid */}
      <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
              Mensalidades do mês
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Competência {formatMonthYear(activeMonth)} · Clique em uma unidade
              para ver o resumo
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('financeiro')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F233A] hover:underline self-start sm:self-auto"
          >
            Gerenciar cobranças
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {state.units.map((unit) => {
            const fee = monthFeesByUnit.get(unit.id);
            const status = fee?.status || 'pendente';
            const tone =
              status === 'pago'
                ? 'green'
                : status === 'atrasado'
                  ? 'red'
                  : 'amber';
            const statusLabel =
              status === 'pago'
                ? 'Pago'
                : status === 'atrasado'
                  ? 'Atrasado'
                  : 'Pendente';

            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => onOpenUnitSummary(unit.id)}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E5E7EB] hover:border-[#0F233A]/40 hover:bg-[#F8F9FA] text-left transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F233A] tabular-nums">
                    {unit.number}
                  </p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {unit.residentName || 'Sem morador cadastrado'}
                  </p>
                </div>
                <StatusBadge tone={tone}>{statusLabel}</StatusBadge>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-Column Split: Últimos avisos + Chamados recentes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
              Últimos avisos
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('avisos')}
              className="text-xs font-semibold text-[#0F233A] hover:underline"
            >
              Ver todos
            </button>
          </div>

          <div className="divide-y divide-[#E5E7EB]">
            {sortedNotices.map((notice) => (
              <div key={notice.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  {notice.pinned && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0F233A]">
                      <Pin className="w-3 h-3" />
                      Fixado
                    </span>
                  )}
                  {notice.pinned && <span aria-hidden="true">·</span>}
                  <span>{notice.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {formatShortDate(notice.createdAt)}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#111827] mt-1">
                  {notice.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                  {notice.content}
                </p>
                <p className="text-[11px] text-slate-400 mt-2">
                  {notice.readByEmails.length} confirmações de leitura
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
              Chamados recentes
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('chamados')}
              className="text-xs font-semibold text-[#0F233A] hover:underline"
            >
              Ver todos
            </button>
          </div>

          <div className="divide-y divide-[#E5E7EB]">
            {recentTickets.map((ticket) => (
              <div
                key={ticket.id}
                className="py-4 first:pt-0 last:pb-0 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {formatShortDate(ticket.createdAt)} · {ticket.category}
                  </span>
                  <StatusBadge
                    tone={
                      ticket.status === 'resolvido'
                        ? 'green'
                        : ticket.status === 'em_andamento'
                          ? 'amber'
                          : 'red'
                    }
                  >
                    {ticket.status === 'resolvido'
                      ? 'Resolvido'
                      : ticket.status === 'em_andamento'
                        ? 'Em andamento'
                        : 'Aberto'}
                  </StatusBadge>
                </div>
                <h3 className="text-sm font-semibold text-[#111827]">
                  {ticket.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {ticket.location} · aberto por {ticket.authorName}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

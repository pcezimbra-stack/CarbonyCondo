'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MessageCircle,
  Paperclip,
  Pencil,
  Plus,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  CondoState,
  ResidentLinkType,
  SessionUser,
  StoredFile,
  Unit,
  UnitResident,
} from '../../types/condo';
import {
  canManageCondo,
  formatChargeTitle,
  formatCurrency,
  formatMonthYear,
  formatShortDate,
  getUnitAllNames,
} from '../../lib/condoLogic';
import { uploadFile } from '../../services/storageService';
import { Modal } from '../Modal';
import { StatusBadge } from '../StatusBadge';
import type { PreviewTarget } from '../FilePreviewModal';

interface UnitsViewProps {
  state: CondoState;
  user: SessionUser;
  activeMonth: string;
  initialSummaryUnitId?: string | null;
  onClearInitialSummary?: () => void;
  onUpdateUnit: (unit: Unit) => void;
  onUploadFeeReceipt: (feeId: string, file: StoredFile) => void;
  onOpenPreview: (target: PreviewTarget) => void;
  onToast: (message: string) => void;
}

export function UnitsView({
  state,
  user,
  activeMonth,
  initialSummaryUnitId,
  onClearInitialSummary,
  onUpdateUnit,
  onUploadFeeReceipt,
  onOpenPreview,
  onToast,
}: UnitsViewProps) {
  const isAdmin = canManageCondo(user.role);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [summaryUnitId, setSummaryUnitId] = useState<string | null>(null);
  const [uploadingFeeId, setUploadingFeeId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetFeeIdRef = useRef<string | null>(null);

  const visibleUnits = isAdmin
    ? state.units
    : state.units.filter((u) => u.id === user.unitId);

  const blockA = visibleUnits.filter((u) => u.block === 'A');
  const blockB = visibleUnits.filter((u) => u.block === 'B');

  const activeSummaryUnitId = summaryUnitId ?? initialSummaryUnitId ?? null;
  const summaryUnit = activeSummaryUnitId
    ? state.units.find((u) => u.id === activeSummaryUnitId) || null
    : null;

  const summaryFees = summaryUnit
    ? state.monthlyFees
        .filter((f) => f.unitId === summaryUnit.id)
        .sort((a, b) => {
          const monthCmp = b.month.localeCompare(a.month);
          if (monthCmp !== 0) return monthCmp;
          return (a.chargeType || '').localeCompare(b.chargeType || '');
        })
    : [];

  const summaryTickets = summaryUnit
    ? state.tickets
        .filter((t) => t.unitId === summaryUnit.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];

  const handleReceiptSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    const feeId = targetFeeIdRef.current;
    if (!file || !feeId) return;
    setUploadingFeeId(feeId);
    try {
      const { file: stored } = await uploadFile(file, 'comprovantes');
      onUploadFeeReceipt(feeId, stored);
      onToast('Comprovante anexado à cobrança.');
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Erro ao enviar comprovante.'
      );
    } finally {
      setUploadingFeeId(null);
      targetFeeIdRef.current = null;
      e.target.value = '';
    }
  };

  const renderUnitCard = (unit: Unit) => {
    const monthCharges = state.monthlyFees.filter(
      (f) => f.unitId === unit.id && f.month === activeMonth
    );
    const totalMonthAmount = monthCharges.reduce((s, f) => s + f.amount, 0);
    const residents = unit.residents || [];

    return (
      <article
        key={unit.id}
        className="bg-white rounded-2xl border border-[#E5E7EB] p-5 flex flex-col justify-between gap-4"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-xl font-semibold text-[#0F233A] tabular-nums">
                  {unit.number}
                </h3>
                {residents.length > 1 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-medium text-slate-600 tabular-nums">
                    <Users className="w-3 h-3" />
                    {residents.length} pessoas
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Bloco {unit.block} · {unit.floor}º andar
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setEditingUnit(unit)}
                aria-label={`Editar unidade ${unit.number}`}
                className="p-2 rounded-xl text-slate-400 hover:text-[#0F233A] hover:bg-slate-100 transition-colors"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Residents List */}
          <div className="mt-4 space-y-3">
            {residents.length === 0 ? (
              <p className="text-sm text-slate-400 italic py-2">
                Sem morador cadastrado
              </p>
            ) : (
              residents.map((resident, idx) => {
                const digits = resident.whatsapp.replace(/\D/g, '');
                const waHref = digits ? `https://wa.me/55${digits}` : undefined;
                const mailHref = resident.contactEmail
                  ? `mailto:${resident.contactEmail}`
                  : undefined;

                return (
                  <div
                    key={resident.id}
                    className={
                      idx > 0
                        ? 'pt-3 border-t border-[#E5E7EB]/80 space-y-2'
                        : 'space-y-2'
                    }
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#111827] leading-snug">
                        {resident.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-500">
                          {resident.link}
                        </span>
                        {resident.accessEmail && (
                          <StatusBadge tone="green">
                            <CheckCircle2 className="w-3 h-3" />
                            Acesso vinculado
                          </StatusBadge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {waHref ? (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E5E7EB] text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E5E7EB] text-xs text-slate-300 cursor-not-allowed">
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </span>
                      )}
                      {mailHref ? (
                        <a
                          href={mailHref}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E5E7EB] text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#0F233A] transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          E-mail
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E5E7EB] text-xs text-slate-300 cursor-not-allowed">
                          <Mail className="w-3.5 h-3.5" />
                          E-mail
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] text-slate-400">
              {monthCharges.length > 1
                ? `${monthCharges.length} cobranças (${formatMonthYear(activeMonth).split(' ')[0]})`
                : `Mensalidade (${formatMonthYear(activeMonth).split(' ')[0]})`}
            </p>
            <p className="text-sm font-semibold text-[#0F233A] tabular-nums">
              {monthCharges.length > 0
                ? formatCurrency(totalMonthAmount)
                : 'Não gerada'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSummaryUnitId(unit.id)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F233A] hover:underline whitespace-nowrap"
          >
            Ver resumo da unidade
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-7">
      <header>
        <p className="text-xs font-medium text-slate-500">
          Condomínio Pedro I e II · 12 unidades
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] mt-1">
          {isAdmin ? 'Unidades' : 'Minha Unidade'}
        </h1>
      </header>

      {!isAdmin && visibleUnits.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 text-center space-y-2">
          <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
            Nenhuma unidade vinculada à sua conta
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Solicite ao síndico a vinculação do seu e-mail{' '}
            <span className="font-semibold text-[#0F233A]">{user.email}</span> à
            sua unidade para consultar cobranças e enviar comprovantes.
          </p>
        </div>
      ) : (
        <>
          {blockA.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#E5E7EB] pb-2">
                <h2 className="font-serif text-2xl font-semibold text-[#0F233A]">
                  Bloco A
                </h2>
                <span className="text-xs text-slate-500">
                  1º, 2º e 3º andar · {blockA.length} unidade(s)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {blockA.map(renderUnitCard)}
              </div>
            </section>
          )}

          {blockB.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#E5E7EB] pb-2">
                <h2 className="font-serif text-2xl font-semibold text-[#0F233A]">
                  Bloco B
                </h2>
                <span className="text-xs text-slate-500">
                  1º, 2º e 3º andar · {blockB.length} unidade(s)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {blockB.map(renderUnitCard)}
              </div>
            </section>
          )}
        </>
      )}

      {/* Hidden shared file input for Unit Summary receipt upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={handleReceiptSelect}
      />

      {/* Modal: Editar Unidade (Múltiplos Usuários) */}
      {editingUnit && (
        <EditUnitModal
          unit={editingUnit}
          onClose={() => setEditingUnit(null)}
          onSave={(updated) => {
            onUpdateUnit(updated);
            setEditingUnit(null);
            onToast(`Unidade ${updated.number} atualizada com sucesso.`);
          }}
        />
      )}

      {/* Modal: Resumo da Unidade */}
      <Modal
        open={Boolean(summaryUnit)}
        onClose={() => {
          setSummaryUnitId(null);
          onClearInitialSummary?.();
        }}
        title={summaryUnit ? `Resumo da Unidade ${summaryUnit.number}` : ''}
        subtitle={
          summaryUnit
            ? `Bloco ${summaryUnit.block} · ${summaryUnit.floor}º andar · ${getUnitAllNames(summaryUnit)}`
            : ''
        }
        size="lg"
      >
        {summaryUnit && (
          <div className="space-y-6">
            {/* Pessoas vinculadas à unidade */}
            <div className="space-y-3 pb-5 border-b border-[#E5E7EB]">
              <h3 className="font-serif text-lg font-semibold text-[#0F233A]">
                Pessoas vinculadas ({summaryUnit.residents.length})
              </h3>
              {summaryUnit.residents.length === 0 ? (
                <p className="text-sm text-slate-500 italic">
                  Nenhum morador ou proprietário cadastrado nesta unidade.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {summaryUnit.residents.map((res) => (
                    <div
                      key={res.id}
                      className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]/70 p-3.5 space-y-1.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-[#111827] truncate">
                          {res.name}
                        </p>
                        <span className="text-xs font-medium text-slate-500 shrink-0">
                          {res.link}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 tabular-nums">
                        WhatsApp: {res.whatsapp || 'Não informado'}
                      </p>
                      <p className="text-xs text-slate-600 truncate">
                        Contato: {res.contactEmail || 'Não informado'}
                      </p>
                      <div className="pt-1 flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-500 truncate">
                          Acesso: {res.accessEmail || 'Não vinculado'}
                        </p>
                        {res.accessEmail && (
                          <StatusBadge tone="green">Vinculado</StatusBadge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {summaryUnit.notes && (
                <p className="text-xs text-slate-500 bg-[#F8F9FA] rounded-lg px-3 py-2 border border-[#E5E7EB]">
                  <span className="font-semibold text-slate-700">
                    Observações:{' '}
                  </span>
                  {summaryUnit.notes}
                </p>
              )}
            </div>

            {/* Histórico de cobranças (separadas por tipo e parcela) */}
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#0F233A] mb-3">
                Histórico de cobranças ({summaryFees.length})
              </h3>
              {summaryFees.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nenhuma cobrança lançada para esta unidade.
                </p>
              ) : (
                <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-xl overflow-hidden">
                  {summaryFees.map((fee) => (
                    <div
                      key={fee.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-white"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#111827]">
                            {formatChargeTitle(fee)}
                          </p>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {formatMonthYear(fee.month)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          {formatCurrency(fee.amount)} · Vencimento{' '}
                          {formatShortDate(fee.dueDate)}
                          {fee.paidAt
                            ? ` · Pago em ${formatShortDate(fee.paidAt)}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <StatusBadge
                          tone={
                            fee.status === 'pago'
                              ? 'green'
                              : fee.status === 'atrasado'
                                ? 'red'
                                : 'amber'
                          }
                        >
                          {fee.status === 'pago'
                            ? 'Pago'
                            : fee.status === 'atrasado'
                              ? 'Atrasado'
                              : 'Pendente'}
                        </StatusBadge>

                        {fee.receipt && (
                          <button
                            type="button"
                            onClick={() =>
                              fee.receipt &&
                              onOpenPreview({
                                title: `Comprovante — ${summaryUnit.number}`,
                                subtitle: `${formatChargeTitle(fee)} · ${formatMonthYear(fee.month)}`,
                                file: fee.receipt,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-medium text-[#0F233A] hover:bg-slate-50"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            Ver comprovante
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={uploadingFeeId === fee.id}
                          onClick={() => {
                            targetFeeIdRef.current = fee.id;
                            fileInputRef.current?.click();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F233A] text-white hover:bg-[#173454] text-xs font-medium"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingFeeId === fee.id
                            ? 'Enviando...'
                            : fee.receipt
                              ? 'Substituir'
                              : 'Anexar comprovante'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Histórico de chamados */}
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#0F233A] mb-3">
                Chamados da unidade
              </h3>
              {summaryTickets.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nenhum chamado registrado para esta unidade.
                </p>
              ) : (
                <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-xl overflow-hidden">
                  {summaryTickets.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 bg-white"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#111827] truncate">
                          {t.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {t.category} · {formatShortDate(t.createdAt)}
                        </p>
                      </div>
                      <StatusBadge
                        tone={
                          t.status === 'resolvido'
                            ? 'green'
                            : t.status === 'em_andamento'
                              ? 'amber'
                              : 'red'
                        }
                      >
                        {t.status === 'resolvido'
                          ? 'Resolvido'
                          : t.status === 'em_andamento'
                            ? 'Em andamento'
                            : 'Aberto'}
                      </StatusBadge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

interface EditUnitModalProps {
  unit: Unit;
  onClose: () => void;
  onSave: (updated: Unit) => void;
}

function EditUnitModal({ unit, onClose, onSave }: EditUnitModalProps) {
  const [residents, setResidents] = useState<UnitResident[]>(() =>
    (unit.residents || []).map((r) => ({ ...r }))
  );
  const [notes, setNotes] = useState(unit.notes);
  const [error, setError] = useState('');

  const handleAddResident = () => {
    setResidents((prev) => [
      ...prev,
      {
        id: `res-${unit.id}-${Date.now()}`,
        name: '',
        link: prev.length === 0 ? 'Proprietário' : 'Inquilino',
        whatsapp: '',
        contactEmail: '',
        accessEmail: '',
      },
    ]);
  };

  const handleUpdateResident = <K extends keyof UnitResident>(
    id: string,
    field: K,
    value: UnitResident[K]
  ) => {
    setResidents((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const handleRemoveResident = (id: string) => {
    setResidents((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const sanitized: UnitResident[] = [];
    for (const r of residents) {
      const trimmedName = r.name.trim();
      const hasAnyField =
        trimmedName ||
        r.whatsapp.trim() ||
        r.contactEmail.trim() ||
        r.accessEmail.trim();
      if (!hasAnyField) continue;
      if (!trimmedName) {
        setError(
          'Informe o nome completo para todas as pessoas cadastradas ou remova o registro vazio.'
        );
        return;
      }
      sanitized.push({
        ...r,
        name: trimmedName,
        whatsapp: r.whatsapp.trim(),
        contactEmail: r.contactEmail.trim().toLowerCase(),
        accessEmail: r.accessEmail.trim().toLowerCase(),
      });
    }

    onSave({
      ...unit,
      residents: sanitized,
      notes: notes.trim(),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Editar Unidade ${unit.number}`}
      subtitle={`Bloco ${unit.block} · ${unit.floor}º andar · Cadastre proprietários, inquilinos ou moradores`}
      size="lg"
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
            form="edit-unit-form"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0F233A] hover:bg-[#173454] rounded-xl"
          >
            Salvar alterações
          </button>
        </>
      }
    >
      <form id="edit-unit-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#0F233A]">
              Pessoas vinculadas ({residents.length})
            </h3>
            <p className="text-xs text-slate-500">
              Você pode cadastrar proprietário, inquilino e outros moradores
              simultaneamente.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddResident}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Adicionar pessoa
          </button>
        </div>

        {residents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FA] p-6 text-center space-y-2">
            <p className="text-sm text-slate-500">
              Unidade atualmente sem moradores cadastrados.
            </p>
            <button
              type="button"
              onClick={handleAddResident}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F233A] hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              Cadastrar primeira pessoa
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {residents.map((resident, idx) => (
              <div
                key={resident.id}
                className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E7EB]">
                  <span className="text-xs font-semibold text-[#0F233A]">
                    Pessoa {idx + 1}
                    {resident.name.trim() ? ` · ${resident.name.trim()}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveResident(resident.id)}
                    aria-label={`Remover pessoa ${idx + 1}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remover
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-7">
                    <label
                      htmlFor={`res-name-${resident.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Nome completo
                    </label>
                    <input
                      id={`res-name-${resident.id}`}
                      type="text"
                      value={resident.name}
                      onChange={(e) =>
                        handleUpdateResident(resident.id, 'name', e.target.value)
                      }
                      placeholder="Ex: Maria Clara Oliveira"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
                    />
                  </div>

                  <div className="sm:col-span-5">
                    <label
                      htmlFor={`res-link-${resident.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Vínculo
                    </label>
                    <select
                      id={`res-link-${resident.id}`}
                      value={resident.link}
                      onChange={(e) =>
                        handleUpdateResident(
                          resident.id,
                          'link',
                          e.target.value as ResidentLinkType
                        )
                      }
                      className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
                    >
                      <option value="Proprietário">Proprietário</option>
                      <option value="Inquilino">Inquilino</option>
                      <option value="Morador">Morador</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor={`res-wa-${resident.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      WhatsApp
                    </label>
                    <input
                      id={`res-wa-${resident.id}`}
                      type="text"
                      value={resident.whatsapp}
                      onChange={(e) =>
                        handleUpdateResident(
                          resident.id,
                          'whatsapp',
                          e.target.value
                        )
                      }
                      placeholder="(27) 99999-0000"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`res-contact-${resident.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      E-mail de contato
                    </label>
                    <input
                      id={`res-contact-${resident.id}`}
                      type="email"
                      value={resident.contactEmail}
                      onChange={(e) =>
                        handleUpdateResident(
                          resident.id,
                          'contactEmail',
                          e.target.value
                        )
                      }
                      placeholder="contato@email.com"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`res-access-${resident.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      E-mail de acesso ao app
                    </label>
                    <input
                      id={`res-access-${resident.id}`}
                      type="email"
                      value={resident.accessEmail}
                      onChange={(e) =>
                        handleUpdateResident(
                          resident.id,
                          'accessEmail',
                          e.target.value
                        )
                      }
                      placeholder="login@email.com"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-[11px] text-slate-500">
          Qualquer login efetuado com o &ldquo;E-mail de acesso ao app&rdquo; de
          uma pessoa acima será automaticamente vinculado à Unidade{' '}
          {unit.number}. Na Assembleia Online, prevalece sempre a regra de 1
          voto por unidade.
        </p>

        <div>
          <label
            htmlFor="unit-notes"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Observações da unidade
          </label>
          <textarea
            id="unit-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Garagem, informações de locação ou observações internas..."
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5"
          >
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

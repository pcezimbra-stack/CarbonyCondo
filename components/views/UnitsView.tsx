'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MessageCircle,
  Paperclip,
  Pencil,
  Upload,
} from 'lucide-react';
import type {
  CondoState,
  ResidentLinkType,
  SessionUser,
  StoredFile,
  Unit,
} from '../../types/condo';
import {
  canManageCondo,
  formatCurrency,
  formatMonthYear,
  formatShortDate,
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
        .sort((a, b) => b.month.localeCompare(a.month))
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
      onToast('Comprovante anexado à mensalidade.');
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
    const currentFee = state.monthlyFees.find(
      (f) => f.unitId === unit.id && f.month === activeMonth
    );
    const digits = unit.whatsapp.replace(/\D/g, '');
    const waHref = digits ? `https://wa.me/55${digits}` : undefined;
    const mailHref = unit.contactEmail
      ? `mailto:${unit.contactEmail}`
      : undefined;

    return (
      <article
        key={unit.id}
        className="bg-white rounded-2xl border border-[#E5E7EB] p-5 flex flex-col justify-between gap-4"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#0F233A] tabular-nums">
                {unit.number}
              </h3>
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

          <div className="mt-4 space-y-1.5">
            <p
              className={`text-sm font-semibold ${
                unit.residentName ? 'text-[#111827]' : 'text-slate-400 italic'
              }`}
            >
              {unit.residentName || 'Sem morador cadastrado'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {unit.residentName && (
                <span className="text-xs text-slate-500">
                  {unit.residentLink}
                </span>
              )}
              {unit.accessEmail && (
                <StatusBadge tone="green">
                  <CheckCircle2 className="w-3 h-3" />
                  Acesso vinculado
                </StatusBadge>
              )}
            </div>
          </div>

          {/* Quick WhatsApp & Email buttons */}
          <div className="mt-4 flex items-center gap-2">
            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs text-slate-300 cursor-not-allowed">
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </span>
            )}
            {mailHref ? (
              <a
                href={mailHref}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#0F233A] transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                E-mail
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs text-slate-300 cursor-not-allowed">
                <Mail className="w-3.5 h-3.5" />
                E-mail
              </span>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] text-slate-400">
              Mensalidade ({formatMonthYear(activeMonth).split(' ')[0]})
            </p>
            <p className="text-sm font-semibold text-[#0F233A] tabular-nums">
              {currentFee ? formatCurrency(currentFee.amount) : 'Não gerada'}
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
            sua unidade para consultar mensalidades e enviar comprovantes.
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

      {/* Modal: Editar Unidade */}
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
            ? `Bloco ${summaryUnit.block} · ${summaryUnit.floor}º andar · ${
                summaryUnit.residentName || 'Sem morador cadastrado'
              }`
            : ''
        }
        size="lg"
      >
        {summaryUnit && (
          <div className="space-y-6">
            {/* Quick details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-[#E5E7EB] text-sm">
              <div>
                <p className="text-xs text-slate-500">Vínculo</p>
                <p className="font-medium text-[#111827] mt-0.5">
                  {summaryUnit.residentName ? summaryUnit.residentLink : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">WhatsApp</p>
                <p className="font-medium text-[#111827] mt-0.5 tabular-nums">
                  {summaryUnit.whatsapp || 'Não informado'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">E-mail de acesso</p>
                <p className="font-medium text-[#111827] mt-0.5 truncate">
                  {summaryUnit.accessEmail || 'Não vinculado'}
                </p>
              </div>
            </div>

            {/* Histórico de mensalidades */}
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#0F233A] mb-3">
                Histórico de mensalidades
              </h3>
              {summaryFees.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nenhuma mensalidade lançada para esta unidade.
                </p>
              ) : (
                <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-xl overflow-hidden">
                  {summaryFees.map((fee) => (
                    <div
                      key={fee.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-white"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#111827]">
                          {formatMonthYear(fee.month)}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {formatCurrency(fee.amount)} · Vencimento{' '}
                          {formatShortDate(fee.dueDate)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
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
                                subtitle: formatMonthYear(fee.month),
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
  const [residentName, setResidentName] = useState(unit.residentName);
  const [residentLink, setResidentLink] = useState<ResidentLinkType>(
    unit.residentLink
  );
  const [whatsapp, setWhatsapp] = useState(unit.whatsapp);
  const [contactEmail, setContactEmail] = useState(unit.contactEmail);
  const [accessEmail, setAccessEmail] = useState(unit.accessEmail);
  const [notes, setNotes] = useState(unit.notes);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...unit,
      residentName: residentName.trim(),
      residentLink,
      whatsapp: whatsapp.trim(),
      contactEmail: contactEmail.trim().toLowerCase(),
      accessEmail: accessEmail.trim().toLowerCase(),
      notes: notes.trim(),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Editar Unidade ${unit.number}`}
      subtitle={`Bloco ${unit.block} · ${unit.floor}º andar`}
      size="md"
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
      <form id="edit-unit-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="unit-resident-name"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Nome completo do morador
          </label>
          <input
            id="unit-resident-name"
            type="text"
            value={residentName}
            onChange={(e) => setResidentName(e.target.value)}
            placeholder="Deixe em branco se a unidade estiver desocupada"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="unit-link-type"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Vínculo
            </label>
            <select
              id="unit-link-type"
              value={residentLink}
              onChange={(e) =>
                setResidentLink(e.target.value as ResidentLinkType)
              }
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
            >
              <option value="Proprietário">Proprietário</option>
              <option value="Inquilino">Inquilino</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="unit-whatsapp"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              WhatsApp
            </label>
            <input
              id="unit-whatsapp"
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="(27) 99999-0000"
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="unit-contact-email"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            E-mail de contato
          </label>
          <input
            id="unit-contact-email"
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="morador@email.com"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
        </div>

        <div>
          <label
            htmlFor="unit-access-email"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            E-mail de acesso ao app
          </label>
          <input
            id="unit-access-email"
            type="email"
            value={accessEmail}
            onChange={(e) => setAccessEmail(e.target.value)}
            placeholder="login@email.com"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Ao preencher este campo, qualquer login com este e-mail ficará
            automaticamente vinculado à unidade {unit.number}.
          </p>
        </div>

        <div>
          <label
            htmlFor="unit-notes"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Observações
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
      </form>
    </Modal>
  );
}

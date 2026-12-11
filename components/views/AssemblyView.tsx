'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FileText,
  Info,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import type {
  Assembly,
  AssemblyAgendaItem,
  AssemblyStatus,
  CondoDocument,
  CondoState,
  SessionUser,
  VoteChoice,
} from '../../types/condo';
import {
  canManageCondo,
  castVotePure,
  formatDateTimePtBr,
  generateAssemblyMinutesText,
  generateJitsiRoomName,
  getJitsiMeetUrl,
  getUnitResidentEmails,
  JITSI_MEET_DOMAIN,
  registerAttendancePure,
  sanitizeJitsiRoomName,
  tallyAgendaVotes,
} from '../../lib/condoLogic';
import { dataService } from '../../services/dataService';
import { Modal } from '../Modal';
import { StatusBadge } from '../StatusBadge';

interface AssemblyViewProps {
  state: CondoState;
  user: SessionUser;
  onCreateAssembly: (assembly: Assembly) => void;
  onUpdateAssembly: (assembly: Assembly) => void;
  onPublishDocument: (doc: Omit<CondoDocument, 'id'>) => void;
  onToast: (message: string) => void;
}

const VOTE_LABELS: Record<VoteChoice, string> = {
  a_favor: 'A favor',
  contra: 'Contra',
  abstencao: 'Abstenção',
};

export function AssemblyView({
  state,
  user,
  onCreateAssembly,
  onUpdateAssembly,
  onPublishDocument,
  onToast,
}: AssemblyViewProps) {
  const isAdmin = canManageCondo(user.role);
  const [selectedId, setSelectedId] = useState<string>(
    state.assemblies[0]?.id || ''
  );
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create form state
  const [condoName, setCondoName] = useState('Condomínio Pedro I e II');
  const [title, setTitle] = useState('');
  const [jitsiRoomName, setJitsiRoomName] = useState(() =>
    generateJitsiRoomName(2026)
  );
  const [dateTime, setDateTime] = useState('2026-12-22T19:30');
  const [notifyByEmail, setNotifyByEmail] = useState(true);
  const [agendaDrafts, setAgendaDrafts] = useState<
    { id: string; title: string; description: string }[]
  >([
    { id: 'draft-1', title: '', description: '' },
    { id: 'draft-2', title: '', description: '' },
  ]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Minutes modal state
  const [minutesModalOpen, setMinutesModalOpen] = useState(false);
  const [finalNotes, setFinalNotes] = useState('');

  const selectedAssembly = useMemo(
    () =>
      state.assemblies.find((a) => a.id === selectedId) ||
      state.assemblies[0] ||
      null,
    [state.assemblies, selectedId]
  );

  const handleAddAgendaDraft = () => {
    setAgendaDrafts((prev) => [
      ...prev,
      { id: `draft-${Date.now()}`, title: '', description: '' },
    ]);
  };

  const handleRemoveAgendaDraft = (id: string) => {
    setAgendaDrafts((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== id) : prev
    );
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Informe o título da assembleia.');
      return;
    }

    const safeRoom = sanitizeJitsiRoomName(jitsiRoomName);
    if (!safeRoom || safeRoom.length < 4) {
      setFormError(
        'Informe um nome de sala Jitsi válido (letras, números e hífen, mínimo 4 caracteres).'
      );
      return;
    }

    if (!dateTime) {
      setFormError('Informe a data e o horário da assembleia.');
      return;
    }

    const validItems: AssemblyAgendaItem[] = agendaDrafts
      .map((item, idx) => ({
        id: `ag-${Date.now()}-${idx}`,
        title: item.title.trim(),
        description: item.description.trim() || undefined,
      }))
      .filter((item) => item.title.length > 0);

    if (validItems.length === 0) {
      setFormError('Adicione pelo menos um item de pauta votável.');
      return;
    }

    const meetingUrl = getJitsiMeetUrl(safeRoom);

    setSubmitting(true);
    try {
      let notifiedCount = 0;
      if (notifyByEmail) {
        const recipients = getUnitResidentEmails(state.units);
        const res = await dataService.sendAssemblyNotificationEmail({
          assemblyTitle: title.trim(),
          dateTime,
          meetingUrl,
          recipients,
        });
        notifiedCount = res.sentCount;
      }

      const newAssembly: Assembly = {
        id: `asm-${Date.now()}`,
        condoName: condoName.trim() || 'Condomínio Pedro I e II',
        title: title.trim(),
        jitsiRoomName: safeRoom,
        dateTime,
        status: 'agendada',
        agendaItems: validItems,
        attendances: [],
        votes: [],
        notifyByEmail,
        notifiedCount,
        createdBy: user.name,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      onCreateAssembly(newAssembly);
      setSelectedId(newAssembly.id);
      setShowCreateForm(false);
      setTitle('');
      setJitsiRoomName(generateJitsiRoomName(2026));
      setAgendaDrafts([
        { id: `draft-${Date.now()}`, title: '', description: '' },
      ]);
      onToast(
        notifyByEmail
          ? `Assembleia convocada! Notificação simulada enviada para ${notifiedCount} e-mail(s) de moradores.`
          : 'Assembleia criada com sucesso.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterPresence = () => {
    if (!selectedAssembly) return;
    const res = registerAttendancePure(
      selectedAssembly,
      user,
      new Date().toISOString()
    );
    if (!res.added) {
      onToast(res.reason || 'Presença já registrada.');
      return;
    }
    onUpdateAssembly(res.assembly);
    onToast('Presença registrada na lista oficial da assembleia.');
  };

  const handleVote = (agendaItemId: string, choice: VoteChoice) => {
    if (!selectedAssembly) return;
    const res = castVotePure(
      selectedAssembly,
      agendaItemId,
      user,
      choice,
      new Date().toISOString()
    );
    if (!res.ok) {
      onToast(res.reason || 'Não foi possível registrar o voto.');
      return;
    }
    onUpdateAssembly(res.assembly);
    onToast(`Voto registrado para a Unidade ${user.unitNumber}.`);
  };

  const handleChangeStatus = (status: AssemblyStatus) => {
    if (!selectedAssembly) return;
    onUpdateAssembly({ ...selectedAssembly, status });
    onToast('Status da assembleia atualizado.');
  };

  const openMinutesModal = () => {
    if (!selectedAssembly) return;
    setFinalNotes(
      selectedAssembly.finalNotes ||
        'Nada mais havendo a tratar, encerrou-se a assembleia com a aprovação da presente ata.'
    );
    setMinutesModalOpen(true);
  };

  const generatedMinutes = selectedAssembly
    ? generateAssemblyMinutesText(selectedAssembly, finalNotes)
    : '';

  const handlePublishMinutesToDocuments = () => {
    if (!selectedAssembly) return;
    const text = generateAssemblyMinutesText(selectedAssembly, finalNotes);
    onUpdateAssembly({ ...selectedAssembly, finalNotes });
    onPublishDocument({
      title: `Ata — ${selectedAssembly.title}`,
      category: 'Ata de assembleia',
      date: selectedAssembly.dateTime.slice(0, 10),
      description: `Ata automática gerada a partir da assembleia online com ${selectedAssembly.attendances.length} presença(s) registrada(s).`,
      textContent: text,
      createdBy: user.name,
    });
    setMinutesModalOpen(false);
    onToast('Ata publicada na aba Documentos do Condomínio.');
  };

  const statusTone = (status: AssemblyStatus) =>
    status === 'em_andamento'
      ? 'green'
      : status === 'agendada'
        ? 'amber'
        : 'slate';

  const statusLabel = (status: AssemblyStatus) =>
    status === 'em_andamento'
      ? 'Em andamento'
      : status === 'agendada'
        ? 'Agendada'
        : 'Encerrada';

  const isCurrentUserPresent = selectedAssembly
    ? selectedAssembly.attendances.some(
        (a) => a.userEmail.toLowerCase() === user.email.toLowerCase()
      )
    : false;

  const selectedMeetingUrl = selectedAssembly
    ? getJitsiMeetUrl(selectedAssembly.jitsiRoomName)
    : '';

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Videoconferência Jitsi Meet · Presença e Votação (1 voto por unidade)
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] mt-1">
            Assembleia Online
          </h1>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {showCreateForm ? 'Fechar formulário' : 'Convocar assembleia'}
          </button>
        )}
      </header>

      {/* Formulário "Convocar assembleia" (Síndico/Suporte) */}
      {isAdmin && showCreateForm && (
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-5 no-print">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#0F233A]">
              Convocar assembleia
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Uma sala única do Jitsi Meet é gerada automaticamente e integrada
              à tela da assembleia.
            </p>
          </div>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="asm-condo"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Nome do condomínio
                </label>
                <input
                  id="asm-condo"
                  type="text"
                  value={condoName}
                  onChange={(e) => setCondoName(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="asm-datetime"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Data e hora
                </label>
                <input
                  id="asm-datetime"
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="asm-title"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Título da assembleia
                </label>
                <input
                  id="asm-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Assembleia Geral Extraordinária — Obras de 2027"
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="asm-jitsi-room"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Nome da sala Jitsi Meet
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="asm-jitsi-room"
                    type="text"
                    value={jitsiRoomName}
                    onChange={(e) => setJitsiRoomName(e.target.value)}
                    placeholder="CondominioPedroIeII-2026-ABCD"
                    className="flex-1 rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setJitsiRoomName(
                        generateJitsiRoomName(
                          Number(dateTime.slice(0, 4)) || 2026
                        )
                      )
                    }
                    title="Gerar novo código de sala"
                    aria-label="Gerar novo código de sala Jitsi"
                    className="p-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] text-slate-600 hover:text-[#0F233A] hover:bg-slate-100 transition-colors shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 truncate">
                  Sala: https://{JITSI_MEET_DOMAIN}/
                  {sanitizeJitsiRoomName(jitsiRoomName) ||
                    'CondominioPedroIeII'}
                </p>
              </div>
            </div>

            {/* Dynamic Agenda Items */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F233A]">
                  Itens de Pauta votáveis
                </span>
                <button
                  type="button"
                  onClick={handleAddAgendaDraft}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F233A] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar item
                </button>
              </div>

              {agendaDrafts.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row gap-2.5 items-start p-3.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB]"
                >
                  <span className="text-xs font-semibold text-slate-400 pt-2 tabular-nums">
                    {idx + 1}.
                  </span>
                  <div className="flex-1 w-full space-y-2">
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        setAgendaDrafts((prev) =>
                          prev.map((d) =>
                            d.id === item.id
                              ? { ...d, title: e.target.value }
                              : d
                          )
                        )
                      }
                      placeholder="Título do item de pauta"
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
                    />
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) =>
                        setAgendaDrafts((prev) =>
                          prev.map((d) =>
                            d.id === item.id
                              ? { ...d, description: e.target.value }
                              : d
                          )
                        )
                      }
                      placeholder="Breve descrição (opcional)"
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
                    />
                  </div>
                  {agendaDrafts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveAgendaDraft(item.id)}
                      aria-label={`Remover item ${idx + 1}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] cursor-pointer">
              <input
                type="checkbox"
                checked={notifyByEmail}
                onChange={(e) => setNotifyByEmail(e.target.checked)}
                className="w-4 h-4 accent-[#0F233A]"
              />
              <span className="text-sm text-slate-700">
                Enviar notificação por e-mail para todos os moradores
                cadastrados
              </span>
            </label>

            {formError && (
              <p role="alert" className="text-xs text-rose-700">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#0F233A]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors"
              >
                {submitting ? 'Convocando...' : 'Criar e convocar'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Assemblies List + Detail Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start no-print">
        {/* Left: Assemblies List */}
        <aside className="xl:col-span-4 space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
            Assembleias convocadas
          </h2>

          {state.assemblies.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 text-sm text-slate-500">
              Nenhuma assembleia cadastrada ainda.
            </div>
          ) : (
            <div className="space-y-2.5">
              {state.assemblies.map((asm) => {
                const isSelected = selectedAssembly?.id === asm.id;
                return (
                  <button
                    key={asm.id}
                    type="button"
                    onClick={() => setSelectedId(asm.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                      isSelected
                        ? 'bg-[#0F233A] text-white border-[#0F233A]'
                        : 'bg-white text-[#111827] border-[#E5E7EB] hover:border-[#0F233A]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <StatusBadge tone={statusTone(asm.status)}>
                        {statusLabel(asm.status)}
                      </StatusBadge>
                      <span
                        className={`text-xs tabular-nums ${
                          isSelected ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        {formatDateTimePtBr(asm.dateTime)}
                      </span>
                    </div>
                    <p
                      className={`text-sm font-semibold leading-snug ${
                        isSelected ? 'text-white' : 'text-[#0F233A]'
                      }`}
                    >
                      {asm.title}
                    </p>
                    <p
                      className={`text-xs mt-1.5 ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {asm.agendaItems.length} item(ns) de pauta ·{' '}
                      {asm.attendances.length} presença(s)
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right: Selected Assembly Detail */}
        {selectedAssembly && (
          <div className="xl:col-span-8 space-y-5">
            {/* Hero Assembly Card + Embedded Jitsi Meet Video */}
            <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                    <StatusBadge tone={statusTone(selectedAssembly.status)}>
                      {statusLabel(selectedAssembly.status)}
                    </StatusBadge>
                    <span>{selectedAssembly.condoName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatDateTimePtBr(selectedAssembly.dateTime)}
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-[#0F233A]">
                    {selectedAssembly.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    Sala Jitsi: {selectedAssembly.jitsiRoomName}
                  </p>
                </div>

                {isAdmin && (
                  <select
                    aria-label="Alterar status da assembleia"
                    value={selectedAssembly.status}
                    onChange={(e) =>
                      handleChangeStatus(e.target.value as AssemblyStatus)
                    }
                    className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#0F233A] focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 shrink-0"
                  >
                    <option value="agendada">Agendada</option>
                    <option value="em_andamento">Em andamento</option>
                    <option value="encerrada">Encerrada</option>
                  </select>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={selectedMeetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <Video className="w-4 h-4" />
                  Abrir vídeo em tela cheia / nova aba
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={openMinutesModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 text-sm font-semibold text-[#0F233A] transition-colors whitespace-nowrap"
                >
                  <FileText className="w-4 h-4" />
                  Gerar Ata
                </button>
              </div>

              {/* Embedded Jitsi Meet Video Container */}
              <div className="space-y-2.5">
                <div className="rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#0F233A]">
                  <iframe
                    key={selectedAssembly.jitsiRoomName}
                    src={selectedMeetingUrl}
                    title={`Videoconferência Jitsi Meet — ${selectedAssembly.title}`}
                    allow="camera; microphone; fullscreen; display-capture; autoplay"
                    className="w-full h-[360px] sm:h-[420px] border-0 block"
                  />
                </div>
                <p className="flex items-start gap-2 text-xs text-slate-500 bg-[#F8F9FA] border border-[#E5E7EB] rounded-xl px-3.5 py-2.5 leading-relaxed">
                  <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    Você pode acompanhar a videoconferência acima enquanto
                    registra sua presença e vota abaixo. Caso o navegador ou o
                    servidor público restrinja o vídeo incorporado, clique em{' '}
                    <strong className="text-[#0F233A]">
                      &ldquo;Abrir vídeo em tela cheia / nova aba&rdquo;
                    </strong>{' '}
                    mantendo esta tela aberta para votação.
                  </span>
                </p>
              </div>
            </section>

            {/* Lista de Presença */}
            <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#0F233A] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#0F233A]" />
                    Lista de Presença ({selectedAssembly.attendances.length})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Cada participante pode registrar presença uma única vez.
                  </p>
                </div>

                {isCurrentUserPresent ? (
                  <StatusBadge tone="green">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Presença registrada
                  </StatusBadge>
                ) : (
                  <button
                    type="button"
                    onClick={handleRegisterPresence}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <UserCheck className="w-4 h-4" />
                    Registrar minha presença
                  </button>
                )}
              </div>

              {selectedAssembly.attendances.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nenhuma presença registrada até o momento.
                </p>
              ) : (
                <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-xl overflow-hidden">
                  {selectedAssembly.attendances.map((att) => (
                    <div
                      key={att.userEmail}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm bg-white"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-[#111827]">
                          {att.userName}
                        </span>
                        <span className="text-xs text-slate-500 ml-2">
                          Unidade {att.unitNumber}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400 tabular-nums shrink-0">
                        {formatDateTimePtBr(att.registeredAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Votação da Pauta (Rigorosamente 1 voto por unidade) */}
            <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-5">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#0F233A]">
                  Votação da Pauta
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Regra estrita: <strong>1 voto por unidade</strong> em cada
                  item de pauta (mesmo com múltiplos usuários cadastrados na
                  unidade, apenas o primeiro voto é contabilizado).{' '}
                  {user.unitNumber ? (
                    <span className="font-semibold text-[#0F233A]">
                      Você vota pela Unidade {user.unitNumber}.
                    </span>
                  ) : (
                    <span className="text-amber-700 font-medium">
                      Sua conta não possui unidade vinculada (acompanhamento em
                      tempo real sem direito a voto).
                    </span>
                  )}
                </p>
              </div>

              <div className="space-y-4">
                {selectedAssembly.agendaItems.map((item, idx) => {
                  const tally = tallyAgendaVotes(selectedAssembly, item.id);
                  const unitVote = user.unitId
                    ? selectedAssembly.votes.find(
                        (v) =>
                          v.agendaItemId === item.id &&
                          v.unitId === user.unitId
                      )
                    : undefined;

                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA]/50 space-y-4"
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-400">
                          Pauta {idx + 1}
                        </p>
                        <h4 className="text-base font-semibold text-[#0F233A] mt-0.5">
                          {item.title}
                        </h4>
                        {item.description && (
                          <p className="text-xs text-slate-600 mt-1">
                            {item.description}
                          </p>
                        )}
                      </div>

                      {/* Strict 1-vote-per-unit lock banner */}
                      {unitVote && (
                        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                          <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>
                            <strong>
                              Unidade {unitVote.unitNumber} já votou
                            </strong>{' '}
                            nesta pauta — registrado por{' '}
                            <strong>{unitVote.voterName}</strong> (
                            {VOTE_LABELS[unitVote.choice]}). Apenas 1 voto por
                            unidade é contabilizado.
                          </span>
                        </div>
                      )}

                      {/* Vote buttons */}
                      <div className="flex flex-wrap items-center gap-2">
                        {(
                          [
                            {
                              choice: 'a_favor',
                              label: 'A favor',
                              activeCls:
                                'bg-emerald-700 text-white border-emerald-700',
                            },
                            {
                              choice: 'contra',
                              label: 'Contra',
                              activeCls:
                                'bg-rose-700 text-white border-rose-700',
                            },
                            {
                              choice: 'abstencao',
                              label: 'Abstenção',
                              activeCls:
                                'bg-amber-600 text-white border-amber-600',
                            },
                          ] as const
                        ).map((btn) => {
                          const selected = unitVote?.choice === btn.choice;
                          const disabled =
                            !user.unitId ||
                            Boolean(unitVote) ||
                            selectedAssembly.status === 'encerrada';
                          return (
                            <button
                              key={btn.choice}
                              type="button"
                              disabled={disabled}
                              onClick={() => handleVote(item.id, btn.choice)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap disabled:cursor-not-allowed ${
                                selected
                                  ? `${btn.activeCls} disabled:opacity-100`
                                  : 'bg-white text-slate-700 border-[#E5E7EB] hover:border-[#0F233A] disabled:opacity-45'
                              }`}
                            >
                              {btn.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Live tally bars */}
                      <div className="space-y-2 pt-2 border-t border-[#E5E7EB]">
                        <div className="flex items-center justify-between text-xs text-slate-600">
                          <span>A favor</span>
                          <span className="tabular-nums font-medium">
                            {tally.aFavor} ({tally.aFavorPct}%)
                          </span>
                        </div>
                        <div className="h-2 bg-slate-200/70 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full transition-all"
                            style={{ width: `${tally.aFavorPct}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                          <span>Contra</span>
                          <span className="tabular-nums font-medium">
                            {tally.contra} ({tally.contraPct}%)
                          </span>
                        </div>
                        <div className="h-2 bg-slate-200/70 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-rose-600 rounded-full transition-all"
                            style={{ width: `${tally.contraPct}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                          <span>Abstenção</span>
                          <span className="tabular-nums font-medium">
                            {tally.abstencao} ({tally.abstencaoPct}%)
                          </span>
                        </div>
                        <div className="h-2 bg-slate-200/70 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded-full transition-all"
                            style={{ width: `${tally.abstencaoPct}%` }}
                          />
                        </div>

                        <p className="text-[11px] text-slate-400 pt-1 tabular-nums">
                          Total apurado: {tally.total} voto(s) de unidade
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Print-only Ata output when printing from the Ata modal */}
      {selectedAssembly && minutesModalOpen && (
        <div className="hidden print-only p-4">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#111827]">
            {generatedMinutes}
          </pre>
        </div>
      )}

      {/* Modal: Ata Automática */}
      <Modal
        open={minutesModalOpen && Boolean(selectedAssembly)}
        onClose={() => setMinutesModalOpen(false)}
        title="Ata Automática da Assembleia"
        subtitle={selectedAssembly?.title}
        size="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 text-sm font-medium text-[#0F233A]"
            >
              <Printer className="w-4 h-4" />
              Imprimir / Salvar PDF
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={handlePublishMinutesToDocuments}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold"
              >
                <FileCheck2 className="w-4 h-4" />
                Publicar em Documentos
              </button>
            )}
          </>
        }
      >
        <div className="space-y-4">
          <div className="bg-[#F8F9FA] border border-[#E5E7EB] rounded-xl p-5 max-h-[42vh] overflow-y-auto">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
              {generatedMinutes}
            </pre>
          </div>

          <div>
            <label
              htmlFor="ata-final-notes"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Observações finais da Ata
            </label>
            <textarea
              id="ata-final-notes"
              rows={3}
              value={finalNotes}
              onChange={(e) => setFinalNotes(e.target.value)}
              placeholder="Adicione considerações finais, ressalvas ou horário de encerramento..."
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import {
  Camera,
  Lock,
  MessageSquareText,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CondoState,
  SessionUser,
  StoredFile,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../../types/condo';
import {
  canManageCondo,
  canViewTicketPhoto,
  formatMonthYear,
  formatShortDate,
} from '../../lib/condoLogic';
import { uploadFile } from '../../services/storageService';
import { Modal } from '../Modal';
import { StatusBadge } from '../StatusBadge';
import type { PreviewTarget } from '../FilePreviewModal';

const TICKET_CATEGORIES: TicketCategory[] = [
  'Manutenção',
  'Limpeza',
  'Segurança',
  'Outros',
];

const TICKET_PRIORITIES: TicketPriority[] = ['Baixa', 'Média', 'Alta'];

interface TicketsViewProps {
  state: CondoState;
  user: SessionUser;
  onCreateTicket: (
    payload: Omit<
      Ticket,
      'id' | 'status' | 'authorName' | 'authorEmail' | 'createdAt' | 'month'
    >
  ) => void;
  onUpdateTicket: (
    ticketId: string,
    updates: { status: TicketStatus; sindicoReply: string }
  ) => void;
  onDeleteTicket: (ticketId: string) => void;
  onOpenPreview: (target: PreviewTarget) => void;
  onToast: (message: string) => void;
}

export function TicketsView({
  state,
  user,
  onCreateTicket,
  onUpdateTicket,
  onDeleteTicket,
  onOpenPreview,
  onToast,
}: TicketsViewProps) {
  const isAdmin = canManageCondo(user.role);
  const [statusFilter, setStatusFilter] = useState<'todos' | TicketStatus>(
    'todos'
  );
  const [monthFilter, setMonthFilter] = useState<string>('todos');
  const [unitFilter, setUnitFilter] = useState<string>('todas');
  const [createOpen, setCreateOpen] = useState(false);
  const [updatingTicket, setUpdatingTicket] = useState<Ticket | null>(null);

  const availableMonths = useMemo(() => {
    const set = new Set<string>(['2026-12']);
    state.tickets.forEach((t) => set.add(t.month));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [state.tickets]);

  const filteredTickets = useMemo(() => {
    return [...state.tickets]
      .filter((t) =>
        statusFilter === 'todos' ? true : t.status === statusFilter
      )
      .filter((t) =>
        monthFilter === 'todos' ? true : t.month === monthFilter
      )
      .filter((t) => (unitFilter === 'todas' ? true : t.unitId === unitFilter))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state.tickets, statusFilter, monthFilter, unitFilter]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Manutenção e Ocorrências · Acompanhamento
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] mt-1">
            Chamados e Solicitações
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo chamado
        </button>
      </header>

      {/* Filters Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'aberto', label: 'Aberto' },
              { id: 'em_andamento', label: 'Em andamento' },
              { id: 'resolvido', label: 'Resolvido' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === opt.id
                  ? 'bg-white text-[#0F233A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F233A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filtrar chamados por mês"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          >
            <option value="todos">Todos os meses</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthYear(m)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar chamados por unidade"
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          >
            <option value="todas">Todas as unidades</option>
            <option value="area_comum">Área comum</option>
            {state.units.map((u) => (
              <option key={u.id} value={u.id}>
                Unidade {u.number}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tickets List */}
      {filteredTickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-10 text-center text-sm text-slate-500">
          Nenhum chamado encontrado com os filtros aplicados.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTickets.map((ticket) => {
            const canSeePhoto = canViewTicketPhoto(user, ticket);
            const unitLabel =
              ticket.unitId === 'area_comum'
                ? 'Área comum'
                : `Unidade ${ticket.unitId}`;

            const statusTone =
              ticket.status === 'resolvido'
                ? 'green'
                : ticket.status === 'em_andamento'
                  ? 'amber'
                  : 'red';
            const statusText =
              ticket.status === 'resolvido'
                ? 'Resolvido'
                : ticket.status === 'em_andamento'
                  ? 'Em andamento'
                  : 'Aberto';

            const priorityTone =
              ticket.priority === 'Alta'
                ? 'red'
                : ticket.priority === 'Média'
                  ? 'amber'
                  : 'slate';

            return (
              <article
                key={ticket.id}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={statusTone}>{statusText}</StatusBadge>
                    <StatusBadge tone={priorityTone}>
                      Prioridade {ticket.priority}
                    </StatusBadge>
                    <span className="text-xs text-slate-500">
                      {ticket.category} ·{' '}
                      <span className="tabular-nums">
                        {formatShortDate(ticket.createdAt)}
                      </span>
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setUpdatingTicket(ticket)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#0F233A] hover:bg-slate-50 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Atualizar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTicket(ticket.id)}
                        aria-label={`Excluir chamado ${ticket.title}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
                    {ticket.title}
                  </h2>
                  <p className="text-sm text-slate-700 leading-relaxed mt-2">
                    {ticket.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <span>
                    {unitLabel} · {ticket.location} · Aberto por{' '}
                    <strong className="font-medium text-slate-700">
                      {ticket.authorName}
                    </strong>
                  </span>

                  {ticket.photo && canSeePhoto && (
                    <button
                      type="button"
                      onClick={() =>
                        ticket.photo &&
                        onOpenPreview({
                          title: `Foto do chamado — ${ticket.title}`,
                          subtitle: `${unitLabel} · Visível apenas para a administração e o autor`,
                          file: ticket.photo,
                        })
                      }
                      className="inline-flex items-center gap-1.5 font-semibold text-[#0F233A] hover:underline"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Ver foto
                    </button>
                  )}

                  {ticket.photo && !canSeePhoto && (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Lock className="w-3 h-3" />
                      Foto anexada (restrita à administração)
                    </span>
                  )}
                </div>

                {ticket.sindicoReply && (
                  <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#0F233A]">
                      <MessageSquareText className="w-3.5 h-3.5" />
                      RETORNO DO SÍNDICO
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {ticket.sindicoReply}
                    </p>
                    {ticket.updatedAt && (
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        Atualizado em {formatShortDate(ticket.updatedAt)}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Novo Chamado */}
      {createOpen && (
        <NewTicketModal
          open
          onClose={() => setCreateOpen(false)}
          units={state.units}
          defaultUnitId={user.unitId || 'area_comum'}
          onCreate={(payload) => {
            onCreateTicket(payload);
            setCreateOpen(false);
            onToast('Chamado registrado com sucesso.');
          }}
        />
      )}

      {/* Modal: Atualizar Chamado (Síndico/Suporte) */}
      {updatingTicket && (
        <UpdateTicketModal
          ticket={updatingTicket}
          onClose={() => setUpdatingTicket(null)}
          onSave={(status, sindicoReply) => {
            onUpdateTicket(updatingTicket.id, { status, sindicoReply });
            setUpdatingTicket(null);
            onToast('Chamado atualizado com sucesso.');
          }}
        />
      )}
    </div>
  );
}

interface NewTicketModalProps {
  open: boolean;
  onClose: () => void;
  units: CondoState['units'];
  defaultUnitId: string;
  onCreate: (
    payload: Omit<
      Ticket,
      'id' | 'status' | 'authorName' | 'authorEmail' | 'createdAt' | 'month'
    >
  ) => void;
}

function NewTicketModal({
  open,
  onClose,
  units,
  defaultUnitId,
  onCreate,
}: NewTicketModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TicketCategory>('Manutenção');
  const [priority, setPriority] = useState<TicketPriority>('Média');
  const [location, setLocation] = useState('');
  const [unitId, setUnitId] = useState(defaultUnitId);
  const [photo, setPhoto] = useState<StoredFile | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const { file: stored } = await uploadFile(file, 'chamados');
      setPhoto(stored);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar foto.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Informe um título para o chamado.');
      return;
    }
    if (!description.trim()) {
      setError('Descreva o problema ou solicitação.');
      return;
    }
    if (!location.trim()) {
      setError('Informe o local da ocorrência.');
      return;
    }

    onCreate({
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      location: location.trim(),
      unitId,
      photo,
    });

    setTitle('');
    setDescription('');
    setLocation('');
    setPhoto(undefined);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Novo chamado"
      subtitle="Registre uma solicitação de manutenção, limpeza ou segurança."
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
            form="new-ticket-form"
            disabled={uploading}
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0F233A] hover:bg-[#173454] rounded-xl"
          >
            Abrir chamado
          </button>
        </>
      }
    >
      <form id="new-ticket-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="tkt-title"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Título
          </label>
          <input
            id="tkt-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Vazamento próximo ao hidrômetro do Bloco B"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="tkt-category"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Categoria
            </label>
            <select
              id="tkt-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as TicketCategory)}
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
            >
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tkt-priority"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Prioridade
            </label>
            <select
              id="tkt-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
            >
              {TICKET_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="tkt-unit"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Unidade
            </label>
            <select
              id="tkt-unit"
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
            >
              <option value="area_comum">Área comum</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  Unidade {u.number}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tkt-location"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Local
            </label>
            <input
              id="tkt-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ex: Garagem coberta / Hall 1º andar"
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="tkt-desc"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Descrição
          </label>
          <textarea
            id="tkt-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descreva os detalhes para agilizar o atendimento..."
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-700 mb-1.5">
            Foto (opcional)
          </span>
          <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-[#F8F9FA] hover:border-[#0F233A] cursor-pointer transition-colors">
            <span className="flex items-center gap-2 text-xs text-slate-600 truncate">
              <Upload className="w-4 h-4 text-[#0F233A] shrink-0" />
              {uploading
                ? 'Carregando foto...'
                : photo
                  ? photo.name
                  : 'Selecionar imagem do dispositivo'}
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>
          <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1">
            <Lock className="w-3 h-3 shrink-0" />A foto anexada fica visível
            apenas para o síndico (administração) e para você.
          </p>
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

interface UpdateTicketModalProps {
  ticket: Ticket;
  onClose: () => void;
  onSave: (status: TicketStatus, reply: string) => void;
}

function UpdateTicketModal({
  ticket,
  onClose,
  onSave,
}: UpdateTicketModalProps) {
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [reply, setReply] = useState(ticket.sindicoReply || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(status, reply.trim());
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Atualizar chamado"
      subtitle={ticket.title}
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
            form="update-ticket-form"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0F233A] hover:bg-[#173454] rounded-xl"
          >
            Salvar atualização
          </button>
        </>
      }
    >
      <form
        id="update-ticket-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="upd-tkt-status"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Status do chamado
          </label>
          <select
            id="upd-tkt-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as TicketStatus)}
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          >
            <option value="aberto">Aberto</option>
            <option value="em_andamento">Em andamento</option>
            <option value="resolvido">Resolvido</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="upd-tkt-reply"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Retorno do síndico
          </label>
          <textarea
            id="upd-tkt-reply"
            rows={4}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Informe as providências tomadas ou a previsão de reparo..."
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          />
        </div>
      </form>
    </Modal>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { Check, Pencil, Pin, Plus, Trash2 } from 'lucide-react';
import type {
  CondoState,
  Notice,
  NoticeCategory,
  SessionUser,
} from '../../types/condo';
import { canManageCondo, formatShortDate } from '../../lib/condoLogic';
import { Modal } from '../Modal';
import { StatusBadge } from '../StatusBadge';

const NOTICE_CATEGORIES: NoticeCategory[] = [
  'Geral',
  'Manutenção',
  'Assembleia',
  'Financeiro',
  'Regras',
];

interface NoticesViewProps {
  state: CondoState;
  user: SessionUser;
  onCreateNotice: (
    payload: Omit<
      Notice,
      'id' | 'createdAt' | 'authorName' | 'authorEmail' | 'readByEmails'
    >
  ) => void;
  onUpdateNotice: (notice: Notice) => void;
  onDeleteNotice: (noticeId: string) => void;
  onConfirmRead: (noticeId: string) => void;
}

export function NoticesView({
  state,
  user,
  onCreateNotice,
  onUpdateNotice,
  onDeleteNotice,
  onConfirmRead,
}: NoticesViewProps) {
  const isAdmin = canManageCondo(user.role);
  const [categoryFilter, setCategoryFilter] = useState<'Todos' | NoticeCategory>(
    'Todos'
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<Notice | null>(null);

  const sortedNotices = useMemo(() => {
    return [...state.notices]
      .filter((n) =>
        categoryFilter === 'Todos' ? true : n.category === categoryFilter
      )
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [state.notices, categoryFilter]);

  const openCreateModal = () => {
    setEditingNotice(null);
    setModalOpen(true);
  };

  const openEditModal = (notice: Notice) => {
    setEditingNotice(notice);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Mural Oficial · Condomínio Pedro I e II
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] mt-1">
            Avisos e Comunicados
          </h1>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Novo aviso
          </button>
        )}
      </header>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
        {(['Todos', ...NOTICE_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              categoryFilter === cat
                ? 'bg-white text-[#0F233A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F233A]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Notices Feed */}
      {sortedNotices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-10 text-center text-sm text-slate-500">
          Nenhum aviso publicado nesta categoria.
        </div>
      ) : (
        <div className="space-y-4">
          {sortedNotices.map((notice) => {
            const hasConfirmed = notice.readByEmails.includes(user.email);
            const paragraphs = notice.content
              .split(/\n+/)
              .map((p) => p.trim())
              .filter(Boolean);

            return (
              <article
                key={notice.id}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {notice.pinned && (
                      <StatusBadge tone="navy">
                        <Pin className="w-3 h-3" />
                        FIXADO
                      </StatusBadge>
                    )}
                    <span className="font-medium text-[#0F233A]">
                      {notice.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatShortDate(notice.createdAt)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Publicado por {notice.authorName}</span>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(notice)}
                        aria-label={`Editar aviso ${notice.title}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-[#0F233A] hover:bg-slate-100 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNotice(notice.id)}
                        aria-label={`Excluir aviso ${notice.title}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0F233A]">
                    {notice.title}
                  </h2>
                  <div className="mt-3 space-y-2.5 text-sm text-slate-700 leading-relaxed max-w-3xl">
                    {paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {notice.readByEmails.length} confirmações de leitura
                  </span>

                  {hasConfirmed ? (
                    <StatusBadge tone="green">
                      <Check className="w-3.5 h-3.5" />
                      Leitura confirmada
                    </StatusBadge>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onConfirmRead(notice.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-xs font-semibold transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Confirmar leitura
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Novo / Editar Aviso */}
      {modalOpen && (
        <NoticeFormModal
          open
          editingNotice={editingNotice}
          onClose={() => {
            setModalOpen(false);
            setEditingNotice(null);
          }}
          onSubmit={(payload) => {
            if (editingNotice) {
              onUpdateNotice({ ...editingNotice, ...payload });
            } else {
              onCreateNotice(payload);
            }
            setModalOpen(false);
            setEditingNotice(null);
          }}
        />
      )}
    </div>
  );
}

interface NoticeFormModalProps {
  open: boolean;
  editingNotice: Notice | null;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    content: string;
    category: NoticeCategory;
    pinned: boolean;
  }) => void;
}

function NoticeFormModal({
  open,
  editingNotice,
  onClose,
  onSubmit,
}: NoticeFormModalProps) {
  const [title, setTitle] = useState(editingNotice?.title || '');
  const [content, setContent] = useState(editingNotice?.content || '');
  const [category, setCategory] = useState<NoticeCategory>(
    editingNotice?.category || 'Geral'
  );
  const [pinned, setPinned] = useState(editingNotice?.pinned || false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Informe o título do comunicado.');
      return;
    }
    if (!content.trim()) {
      setError('Escreva o texto do comunicado.');
      return;
    }
    onSubmit({
      title: title.trim(),
      content: content.trim(),
      category,
      pinned,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingNotice ? 'Editar aviso' : 'Novo aviso'}
      subtitle="Publique um comunicado oficial para todos os moradores."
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
            form="notice-form"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0F233A] hover:bg-[#173454] rounded-xl"
          >
            {editingNotice ? 'Salvar alterações' : 'Publicar aviso'}
          </button>
        </>
      }
    >
      <form id="notice-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="notice-title"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Título
          </label>
          <input
            id="notice-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Manutenção programada do elevador / portão"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
        </div>

        <div>
          <label
            htmlFor="notice-category"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Categoria
          </label>
          <select
            id="notice-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as NoticeCategory)}
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          >
            {NOTICE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="notice-content"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Comunicado
          </label>
          <textarea
            id="notice-content"
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Separe os parágrafos com uma linha em branco..."
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
        </div>

        <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[#111827]">Fixar no topo</p>
            <p className="text-xs text-slate-500">
              Mantém o aviso em destaque no topo do mural e do painel.
            </p>
          </div>
          <input
            type="checkbox"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
            className="w-4 h-4 accent-[#0F233A] rounded"
          />
        </label>

        {error && (
          <p role="alert" className="text-xs text-rose-700">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

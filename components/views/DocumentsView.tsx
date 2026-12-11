'use client';

import React, { useMemo, useState } from 'react';
import { ExternalLink, FileText, Plus, Trash2, Upload } from 'lucide-react';
import type {
  CondoDocument,
  CondoState,
  DocumentCategory,
  SessionUser,
  StoredFile,
} from '../../types/condo';
import { canManageCondo, formatShortDate } from '../../lib/condoLogic';
import { uploadFile } from '../../services/storageService';
import { Modal } from '../Modal';
import { StatusBadge } from '../StatusBadge';
import type { PreviewTarget } from '../FilePreviewModal';

const DOC_CATEGORIES: DocumentCategory[] = [
  'Ata de assembleia',
  'Convenção',
  'Regulamento',
  'Financeiro',
  'Outros',
];

interface DocumentsViewProps {
  state: CondoState;
  user: SessionUser;
  onCreateDocument: (doc: Omit<CondoDocument, 'id'>) => void;
  onDeleteDocument: (docId: string) => void;
  onOpenPreview: (target: PreviewTarget) => void;
  onToast: (message: string) => void;
}

export function DocumentsView({
  state,
  user,
  onCreateDocument,
  onDeleteDocument,
  onOpenPreview,
  onToast,
}: DocumentsViewProps) {
  const isAdmin = canManageCondo(user.role);
  const [filter, setFilter] = useState<'Todos' | DocumentCategory>('Todos');
  const [modalOpen, setModalOpen] = useState(false);

  const filteredDocs = useMemo(() => {
    return [...state.documents]
      .filter((d) => (filter === 'Todos' ? true : d.category === filter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.documents, filter]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Acervo Digital · Condomínio Pedro I e II
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] mt-1">
            Documentos do Condomínio
          </h1>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Novo documento
          </button>
        )}
      </header>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
        {(['Todos', ...DOC_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              filter === cat
                ? 'bg-white text-[#0F233A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F233A]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Document List */}
      {filteredDocs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-10 text-center text-sm text-slate-500">
          Nenhum documento cadastrado nesta categoria.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] divide-y divide-[#E5E7EB]">
          {filteredDocs.map((doc) => (
            <article
              key={doc.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[#0F233A]/8 text-[#0F233A] flex items-center justify-center shrink-0 mt-0.5">
                  <FileText className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-[#0F233A]">
                      {doc.title}
                    </h2>
                    <StatusBadge tone="navy">{doc.category}</StatusBadge>
                  </div>
                  {doc.description && (
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {doc.description}
                    </p>
                  )}
                  <p className="text-xs text-slate-400 mt-1.5 tabular-nums">
                    Data: {formatShortDate(doc.date)} · Publicado por{' '}
                    {doc.createdBy}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 md:justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onOpenPreview({
                      title: doc.title,
                      subtitle: `${doc.category} · ${formatShortDate(doc.date)}`,
                      file: doc.file,
                      textContent: doc.textContent,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F233A] transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onDeleteDocument(doc.id)}
                    aria-label={`Excluir documento ${doc.title}`}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal: Novo Documento */}
      <NewDocumentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        authorName={user.name}
        onSave={(doc) => {
          onCreateDocument(doc);
          setModalOpen(false);
          onToast('Documento publicado no acervo do condomínio.');
        }}
      />
    </div>
  );
}

interface NewDocumentModalProps {
  open: boolean;
  onClose: () => void;
  authorName: string;
  onSave: (doc: Omit<CondoDocument, 'id'>) => void;
}

function NewDocumentModal({
  open,
  onClose,
  authorName,
  onSave,
}: NewDocumentModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Ata de assembleia');
  const [date, setDate] = useState('2026-12-10');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<StoredFile | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setUploading(true);
    setError('');
    try {
      const { file: stored } = await uploadFile(selected, 'documentos');
      setFile(stored);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao processar arquivo.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Informe o título do documento.');
      return;
    }
    if (!date) {
      setError('Informe a data do documento.');
      return;
    }
    if (!file && !description.trim()) {
      setError('Anexe um arquivo (PDF ou imagem) ou informe o conteúdo na descrição.');
      return;
    }

    onSave({
      title: title.trim(),
      category,
      date,
      description: description.trim() || undefined,
      file,
      textContent: !file ? description.trim() : undefined,
      createdBy: authorName,
    });

    setTitle('');
    setDescription('');
    setFile(undefined);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Novo documento"
      subtitle="Disponibilize atas, convenções, regulamentos ou relatórios aos moradores."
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
            form="new-document-form"
            disabled={uploading}
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0F233A] hover:bg-[#173454] rounded-xl"
          >
            Salvar documento
          </button>
        </>
      }
    >
      <form id="new-document-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="doc-title"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Título
          </label>
          <input
            id="doc-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Balancete Anual 2026"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="doc-category"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Categoria
            </label>
            <select
              id="doc-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentCategory)}
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
            >
              {DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="doc-date"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Data
            </label>
            <input
              id="doc-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-700 mb-1.5">
            Arquivo (PDF ou imagem)
          </span>
          <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-dashed border-slate-300 bg-[#F8F9FA] hover:border-[#0F233A] cursor-pointer transition-colors">
            <span className="flex items-center gap-2 text-xs text-slate-600 truncate">
              <Upload className="w-4 h-4 text-[#0F233A] shrink-0" />
              {uploading
                ? 'Carregando arquivo...'
                : file
                  ? file.name
                  : 'Selecionar PDF ou imagem'}
            </span>
            <input
              type="file"
              accept="application/pdf,image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        <div>
          <label
            htmlFor="doc-desc"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Descrição (opcional)
          </label>
          <textarea
            id="doc-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Resumo ou observações sobre o documento..."
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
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

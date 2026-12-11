'use client';

import React from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { Modal } from './Modal';
import type { StoredFile } from '../types/condo';
import { formatFileSize, triggerFileDownload } from '../services/storageService';

export interface PreviewTarget {
  title: string;
  subtitle?: string;
  file?: StoredFile;
  textContent?: string;
}

interface FilePreviewModalProps {
  target: PreviewTarget | null;
  onClose: () => void;
}

export function FilePreviewModal({ target, onClose }: FilePreviewModalProps) {
  if (!target) return null;

  const isImage =
    target.file &&
    (target.file.mimeType.startsWith('image/') ||
      target.file.dataUrl.startsWith('data:image/'));
  const isPdf =
    target.file &&
    (target.file.mimeType === 'application/pdf' ||
      target.file.name.toLowerCase().endsWith('.pdf'));

  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title={target.title}
      subtitle={target.subtitle}
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#E5E7EB] rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Imprimir / PDF
          </button>
          {target.file && (
            <button
              type="button"
              onClick={() => target.file && triggerFileDownload(target.file)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F233A] rounded-xl hover:bg-[#173454] transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Baixar arquivo
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#0F233A] transition-colors"
          >
            Fechar
          </button>
        </>
      }
    >
      {isImage && target.file && (
        <div className="flex flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={target.file.dataUrl}
            alt={target.title}
            className="max-h-[60vh] w-auto rounded-xl border border-[#E5E7EB] object-contain bg-[#F8F9FA]"
          />
          <p className="text-xs text-slate-500">
            {target.file.name} · {formatFileSize(target.file.size)}
          </p>
        </div>
      )}

      {isPdf && target.file && (
        <div className="space-y-3">
          <iframe
            src={target.file.dataUrl}
            title={target.title}
            className="w-full h-[60vh] rounded-xl border border-[#E5E7EB] bg-slate-50"
          />
          <p className="text-xs text-slate-500">
            {target.file.name} · {formatFileSize(target.file.size)}
          </p>
        </div>
      )}

      {target.file && !isImage && !isPdf && (
        <div className="flex flex-col items-center justify-center py-12 text-center gap-3 bg-[#F8F9FA] rounded-xl border border-[#E5E7EB]">
          <FileText className="w-10 h-10 text-[#0F233A]" />
          <p className="font-medium text-[#0F233A]">{target.file.name}</p>
          <p className="text-sm text-slate-500">
            Tamanho: {formatFileSize(target.file.size)} — clique em &ldquo;Baixar
            arquivo&rdquo; para abrir no seu dispositivo.
          </p>
        </div>
      )}

      {target.textContent && (
        <div className="bg-[#F8F9FA] border border-[#E5E7EB] rounded-xl p-6">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
            {target.textContent}
          </pre>
        </div>
      )}
    </Modal>
  );
}

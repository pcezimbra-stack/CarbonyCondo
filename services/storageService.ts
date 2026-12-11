import type { StoredFile } from '../types/condo';

/**
 * Storage Service (Etapa 1 — armazenamento local em Data URL).
 * Projetado com interface assíncrona limpa para futura integração
 * com Google Drive, Hostinger ou Firebase Storage sem alterar as telas.
 */

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB na Etapa 1 (limite seguro para localStorage)

export interface UploadResult {
  file: StoredFile;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function uploadFile(
  file: File,
  folder: 'comprovantes' | 'chamados' | 'documentos'
): Promise<UploadResult> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      'O arquivo excede o limite de 5 MB para envio nesta etapa.'
    );
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Não foi possível ler o arquivo selecionado.'));
      }
    };
    reader.onerror = () =>
      reject(new Error('Erro ao processar o arquivo selecionado.'));
    reader.readAsDataURL(file);
  });

  const stored: StoredFile = {
    id: `${folder}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    dataUrl,
    uploadedAt: new Date().toISOString(),
  };

  return { file: stored };
}

export function triggerFileDownload(file: StoredFile): void {
  const link = document.createElement('a');
  link.href = file.dataUrl;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

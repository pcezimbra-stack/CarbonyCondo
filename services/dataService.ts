import { createInitialSeedState } from '../lib/seedData';
import type { CondoState } from '../types/condo';

/**
 * Data Service (Etapa 1 — persistência em localStorage).
 * Toda leitura/escrita e ganchos de integração ficam concentrados aqui
 * para facilitar a migração futura para o Firebase Firestore.
 */

const STORAGE_KEY = 'pedro1e2_condo_state_v1';
const SESSION_EMAIL_KEY = 'pedro1e2_session_email_v1';

export const dataService = {
  loadState(): CondoState {
    if (typeof window === 'undefined') {
      return createInitialSeedState();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createInitialSeedState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw) as CondoState;
      if (!parsed || !Array.isArray(parsed.units) || parsed.units.length === 0) {
        const seed = createInitialSeedState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      return parsed;
    } catch {
      return createInitialSeedState();
    }
  },

  saveState(state: CondoState): boolean {
    if (typeof window === 'undefined') return false;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  },

  resetToSeed(): CondoState {
    const seed = createInitialSeedState();
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    }
    return seed;
  },

  loadSessionEmail(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(SESSION_EMAIL_KEY);
    } catch {
      return null;
    }
  },

  saveSessionEmail(email: string | null): void {
    if (typeof window === 'undefined') return;
    try {
      if (email === null) {
        window.localStorage.setItem(SESSION_EMAIL_KEY, '__LOGGED_OUT__');
      } else {
        window.localStorage.setItem(SESSION_EMAIL_KEY, email);
      }
    } catch {
      // ignore storage errors
    }
  },

  /**
   * Hook pronto para integração futura de disparo real de e-mails
   * (Cloud Functions / Resend / SMTP Hostinger) ao convocar assembleias.
   */
  async sendAssemblyNotificationEmail(params: {
    assemblyTitle: string;
    dateTime: string;
    zoomUrl: string;
    recipients: string[];
  }): Promise<{ sentCount: number; simulated: boolean }> {
    const validRecipients = params.recipients.filter((e) => e.includes('@'));
    await new Promise((resolve) => setTimeout(resolve, 180));
    return {
      sentCount: validRecipients.length,
      simulated: true,
    };
  },
};

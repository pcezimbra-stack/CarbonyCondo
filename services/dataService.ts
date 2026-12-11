import {
  createDefaultAnnualBudgets,
  createInitialSeedState,
} from '../lib/seedData';
import { generateJitsiRoomName } from '../lib/condoLogic';
import type {
  Assembly,
  CondoState,
  MonthlyFee,
  ResidentLinkType,
  Unit,
} from '../types/condo';

/**
 * Data Service (Etapa 1 — persistência em localStorage com migração automática v1 -> v2).
 * Toda leitura/escrita e ganchos de integração ficam concentrados aqui
 * para facilitar a migração futura para o Firebase Firestore.
 */

const STORAGE_KEY = 'pedro1e2_condo_state_v1';
const SESSION_EMAIL_KEY = 'pedro1e2_session_email_v1';

interface LegacyUnit {
  id: string;
  number: string;
  block: 'A' | 'B';
  floor: number;
  residents?: Unit['residents'];
  residentName?: string;
  residentLink?: ResidentLinkType;
  whatsapp?: string;
  contactEmail?: string;
  accessEmail?: string;
  notes?: string;
}

interface LegacyAssembly extends Partial<Assembly> {
  zoomUrl?: string;
}

function migrateState(raw: Record<string, unknown>): CondoState {
  const seed = createInitialSeedState();

  const rawUnits = Array.isArray(raw.units) ? (raw.units as LegacyUnit[]) : [];
  const units: Unit[] = rawUnits.map((u) => {
    if (Array.isArray(u.residents)) {
      return {
        id: u.id,
        number: u.number,
        block: u.block,
        floor: u.floor,
        residents: u.residents,
        notes: u.notes || '',
      };
    }
    const residents = u.residentName?.trim()
      ? [
          {
            id: `res-${u.id.toLowerCase()}-1`,
            name: u.residentName.trim(),
            link: u.residentLink || 'Proprietário',
            whatsapp: u.whatsapp || '',
            contactEmail: u.contactEmail || '',
            accessEmail: u.accessEmail || '',
          },
        ]
      : [];
    return {
      id: u.id,
      number: u.number,
      block: u.block,
      floor: u.floor,
      residents,
      notes: u.notes || '',
    };
  });

  const rawFees = Array.isArray(raw.monthlyFees)
    ? (raw.monthlyFees as Partial<MonthlyFee>[])
    : seed.monthlyFees;

  const monthlyFees: MonthlyFee[] = rawFees.map((f, idx) => ({
    id: f.id || `fee-migrated-${idx}`,
    unitId: f.unitId || '101-A',
    month: f.month || '2026-12',
    chargeType: f.chargeType || 'Taxa condominial',
    description: f.description || f.chargeType || 'Taxa condominial',
    installmentNumber: f.installmentNumber || 1,
    installmentTotal: f.installmentTotal || 1,
    seriesId: f.seriesId,
    amount: typeof f.amount === 'number' ? f.amount : 550,
    dueDate: f.dueDate || '2026-12-10',
    status: f.status || 'pendente',
    paidAt: f.paidAt,
    receipt: f.receipt,
  }));

  const rawAssemblies = Array.isArray(raw.assemblies)
    ? (raw.assemblies as LegacyAssembly[])
    : seed.assemblies;

  const assemblies: Assembly[] = rawAssemblies.map((a, idx) => ({
    id: a.id || `asm-migrated-${idx}`,
    condoName: a.condoName || 'Condomínio Pedro I e II',
    title: a.title || 'Assembleia Geral',
    jitsiRoomName:
      a.jitsiRoomName || generateJitsiRoomName(2026),
    dateTime: a.dateTime || '2026-12-18T19:30',
    status: a.status || 'agendada',
    agendaItems: Array.isArray(a.agendaItems) ? a.agendaItems : [],
    attendances: Array.isArray(a.attendances) ? a.attendances : [],
    votes: Array.isArray(a.votes) ? a.votes : [],
    notifyByEmail: Boolean(a.notifyByEmail),
    notifiedCount: a.notifiedCount,
    finalNotes: a.finalNotes,
    createdBy: a.createdBy || 'Fábio Carbony',
    createdAt: a.createdAt || '2026-12-05',
  }));

  const annualBudgets =
    Array.isArray(raw.annualBudgets) && raw.annualBudgets.length > 0
      ? (raw.annualBudgets as CondoState['annualBudgets'])
      : createDefaultAnnualBudgets();

  return {
    version: 2,
    openingBalance:
      typeof raw.openingBalance === 'number'
        ? raw.openingBalance
        : seed.openingBalance,
    units: units.length > 0 ? units : seed.units,
    adminMembers: Array.isArray(raw.adminMembers)
      ? (raw.adminMembers as CondoState['adminMembers'])
      : seed.adminMembers,
    registeredUsers: Array.isArray(raw.registeredUsers)
      ? (raw.registeredUsers as CondoState['registeredUsers'])
      : seed.registeredUsers,
    monthlyFees,
    transactions: Array.isArray(raw.transactions)
      ? (raw.transactions as CondoState['transactions'])
      : seed.transactions,
    annualBudgets,
    notices: Array.isArray(raw.notices)
      ? (raw.notices as CondoState['notices'])
      : seed.notices,
    tickets: Array.isArray(raw.tickets)
      ? (raw.tickets as CondoState['tickets'])
      : seed.tickets,
    assemblies,
    documents: Array.isArray(raw.documents)
      ? (raw.documents as CondoState['documents'])
      : seed.documents,
  };
}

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
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed || !Array.isArray(parsed.units) || parsed.units.length === 0) {
        const seed = createInitialSeedState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const migrated = migrateState(parsed);
      if (parsed.version !== 2) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      }
      return migrated;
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
    meetingUrl: string;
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

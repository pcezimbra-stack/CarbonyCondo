import type {
  AdminMember,
  AnnualBudget,
  Assembly,
  AssemblyVote,
  ChargeType,
  ExpenseCategory,
  MonthlyFee,
  Role,
  SessionUser,
  Ticket,
  Transaction,
  Unit,
  UnitResident,
  VoteChoice,
} from '../types/condo';

/**
 * Domínio configurável do servidor Jitsi Meet.
 * Basta alterar esta constante para migrar futuramente para JaaS (8x8) ou servidor próprio.
 */
export const JITSI_MEET_DOMAIN = 'meet.jit.si';

const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const WEEKDAYS_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export const CHARGE_TYPES: ChargeType[] = [
  'Taxa condominial',
  'Taxa extra',
  'Fundo de reserva',
  'Rateio',
  'Outros',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Luz',
  'Água',
  'Manutenção',
  'Folha de pagamento',
  'Limpeza',
  'Outros',
];

export const EXPENSE_CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Luz: '#0F233A',
  Água: '#3B82A6',
  Manutenção: '#2B5B84',
  'Folha de pagamento': '#4A7C59',
  Limpeza: '#6366F1',
  Outros: '#94A3B8',
};

export function sanitizeJitsiRoomName(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
}

export function generateJitsiRoomName(year: number = 2026): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CondominioPedroIeII-${year}-${suffix}`;
}

export function getJitsiMeetUrl(
  roomName: string,
  domain: string = JITSI_MEET_DOMAIN
): string {
  const safeRoom = sanitizeJitsiRoomName(roomName) || 'CondominioPedroIeII';
  return `https://${domain}/${safeRoom}`;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatMonthYear(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIdx = Number(monthStr) - 1;
  const year = Number(yearStr);
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(year)) {
    return monthKey;
  }
  return `${MONTHS_PT[monthIdx]} de ${year}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const date = new Date(Number(yearStr), Number(monthStr) - 1 + deltaMonths, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function buildClampedDueDate(monthKey: string, dueDay: number): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const lastDay = new Date(year, month, 0).getDate();
  const safeDay = Math.min(Math.max(1, Math.floor(dueDay)), lastDay);
  return `${yearStr}-${monthStr}-${String(safeDay).padStart(2, '0')}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '—';
  const [datePart] = isoDate.split('T');
  const parts = datePart.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTimePtBr(isoDateTime: string): string {
  if (!isoDateTime) return '—';
  const [datePart, timePart] = isoDateTime.split('T');
  const formattedDate = formatShortDate(datePart);
  if (!timePart) return formattedDate;
  return `${formattedDate} às ${timePart.slice(0, 5)}`;
}

export function formatFullDatePtBr(date: Date = new Date()): string {
  const weekday = WEEKDAYS_PT[date.getDay()];
  const day = date.getDate();
  const month = MONTHS_PT[date.getMonth()].toLowerCase();
  const year = date.getFullYear();
  return `${weekday}, ${day} de ${month} de ${year}`;
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'US';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getRoleLabel(role: Role): string {
  if (role === 'suporte') return 'Suporte Técnico';
  if (role === 'sindico') return 'Síndico';
  return 'Morador';
}

export function canManageCondo(role: Role): boolean {
  return role === 'suporte' || role === 'sindico';
}

export function getUnitPrimaryName(unit?: Unit | null): string {
  if (!unit || !unit.residents || unit.residents.length === 0) {
    return 'Sem morador cadastrado';
  }
  if (unit.residents.length === 1) {
    return unit.residents[0].name;
  }
  return `${unit.residents[0].name} (+${unit.residents.length - 1})`;
}

export function getUnitAllNames(unit?: Unit | null): string {
  if (!unit || !unit.residents || unit.residents.length === 0) {
    return 'Sem morador cadastrado';
  }
  return unit.residents.map((r) => r.name).join(', ');
}

export function getUnitResidentEmails(units: Unit[]): string[] {
  const emails = new Set<string>();
  for (const u of units) {
    for (const r of u.residents || []) {
      if (r.contactEmail && r.contactEmail.includes('@')) {
        emails.add(r.contactEmail.trim().toLowerCase());
      }
      if (r.accessEmail && r.accessEmail.includes('@')) {
        emails.add(r.accessEmail.trim().toLowerCase());
      }
    }
  }
  return Array.from(emails);
}

/**
 * Decouples Role from Linked Unit completely and supports multiple users per unit:
 * - Role comes from adminMembers (suporte or sindico), otherwise defaults to morador.
 * - Linked Unit & Resident come from matching accessEmail inside unit.residents[].
 */
export function resolveUserProfile(
  email: string,
  fallbackName: string,
  adminMembers: AdminMember[],
  units: Unit[]
): SessionUser {
  const normalized = email.trim().toLowerCase();
  const admin = adminMembers.find(
    (m) => m.email.trim().toLowerCase() === normalized
  );

  let linkedUnit: Unit | undefined;
  let linkedResident: UnitResident | undefined;

  for (const unit of units) {
    const match = (unit.residents || []).find(
      (r) => r.accessEmail.trim().toLowerCase() === normalized
    );
    if (match) {
      linkedUnit = unit;
      linkedResident = match;
      break;
    }
  }

  const role: Role = admin ? admin.role : 'morador';
  const resolvedName =
    admin?.name ||
    linkedResident?.name ||
    fallbackName ||
    email.split('@')[0];

  return {
    id: admin?.id || linkedResident?.id || `usr-${normalized}`,
    name: resolvedName,
    email: normalized,
    role,
    unitId: linkedUnit ? linkedUnit.id : null,
    unitNumber: linkedUnit ? linkedUnit.number : null,
    residentId: linkedResident ? linkedResident.id : null,
    residentLink: linkedResident ? linkedResident.link : null,
  };
}

export function canViewTicketPhoto(user: SessionUser, ticket: Ticket): boolean {
  if (!ticket.photo) return false;
  if (canManageCondo(user.role)) return true;
  return ticket.authorEmail.trim().toLowerCase() === user.email.trim().toLowerCase();
}

export function formatChargeTitle(fee: MonthlyFee): string {
  const type = fee.chargeType || 'Taxa condominial';
  const desc = fee.description?.trim();
  const hasInstallment =
    fee.installmentTotal &&
    fee.installmentTotal > 1 &&
    fee.installmentNumber;

  const base = desc && desc.toLowerCase() !== type.toLowerCase()
    ? `${type} · ${desc}`
    : type;

  if (hasInstallment) {
    return `${base} (${fee.installmentNumber}/${fee.installmentTotal})`;
  }
  return base;
}

export interface MonthlyFeeStats {
  total: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
  paidAmount: number;
  pendingAmount: number;
  overdueAmount: number;
}

/**
 * Counts condo monthly dues status across units (focusing on Taxa condominial for X/12 indicator).
 */
export function calculateMonthlyFeeStats(
  fees: MonthlyFee[],
  month: string
): MonthlyFeeStats {
  const monthFees = fees.filter(
    (f) => f.month === month && (f.chargeType || 'Taxa condominial') === 'Taxa condominial'
  );
  let paidCount = 0;
  let pendingCount = 0;
  let overdueCount = 0;
  let paidAmount = 0;
  let pendingAmount = 0;
  let overdueAmount = 0;

  for (const fee of monthFees) {
    if (fee.status === 'pago') {
      paidCount += 1;
      paidAmount += fee.amount;
    } else if (fee.status === 'atrasado') {
      overdueCount += 1;
      overdueAmount += fee.amount;
    } else {
      pendingCount += 1;
      pendingAmount += fee.amount;
    }
  }

  return {
    total: monthFees.length,
    paidCount,
    pendingCount,
    overdueCount,
    paidAmount,
    pendingAmount,
    overdueAmount,
  };
}

export interface FinancialSummary {
  monthIncome: number;
  monthExpenses: number;
  monthResult: number;
  cashBalance: number;
  pendingIncome: number;
  pendingExpenses: number;
}

export function calculateMonthSummary(
  openingBalance: number,
  fees: MonthlyFee[],
  transactions: Transaction[],
  month: string
): FinancialSummary {
  const paidFeesMonth = fees
    .filter((f) => f.month === month && f.status === 'pago')
    .reduce((sum, f) => sum + f.amount, 0);

  const openFeesMonth = fees
    .filter((f) => f.month === month && f.status !== 'pago')
    .reduce((sum, f) => sum + f.amount, 0);

  const monthTx = transactions.filter((t) => t.month === month);

  const extraIncomeMonth = monthTx
    .filter((t) => t.type === 'receita' && t.status === 'efetivado')
    .reduce((sum, t) => sum + t.amount, 0);

  const openIncomeTxMonth = monthTx
    .filter((t) => t.type === 'receita' && t.status === 'em_aberto')
    .reduce((sum, t) => sum + t.amount, 0);

  const monthExpenses = monthTx
    .filter((t) => t.type === 'despesa' && t.status === 'efetivado')
    .reduce((sum, t) => sum + t.amount, 0);

  const pendingExpenses = monthTx
    .filter((t) => t.type === 'despesa' && t.status === 'em_aberto')
    .reduce((sum, t) => sum + t.amount, 0);

  const monthIncome = paidFeesMonth + extraIncomeMonth;
  const monthResult = monthIncome - monthExpenses;

  const cumulativePaidFees = fees
    .filter((f) => f.month <= month && f.status === 'pago')
    .reduce((sum, f) => sum + f.amount, 0);

  const cumulativeIncomeTx = transactions
    .filter(
      (t) => t.month <= month && t.type === 'receita' && t.status === 'efetivado'
    )
    .reduce((sum, t) => sum + t.amount, 0);

  const cumulativeExpenseTx = transactions
    .filter(
      (t) => t.month <= month && t.type === 'despesa' && t.status === 'efetivado'
    )
    .reduce((sum, t) => sum + t.amount, 0);

  const cashBalance =
    openingBalance + cumulativePaidFees + cumulativeIncomeTx - cumulativeExpenseTx;

  return {
    monthIncome,
    monthExpenses,
    monthResult,
    cashBalance,
    pendingIncome: openFeesMonth + openIncomeTxMonth,
    pendingExpenses,
  };
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percentage: number;
  color: string;
}

export function calculateExpensesByCategory(
  transactions: Transaction[],
  month: string
): CategoryBreakdownItem[] {
  const expenses = transactions.filter(
    (t) => t.month === month && t.type === 'despesa' && t.status === 'efetivado'
  );
  const total = expenses.reduce((sum, t) => sum + t.amount, 0);

  const totals = new Map<ExpenseCategory, number>();
  for (const cat of EXPENSE_CATEGORIES) {
    totals.set(cat, 0);
  }

  for (const exp of expenses) {
    const key = EXPENSE_CATEGORIES.includes(exp.category as ExpenseCategory)
      ? (exp.category as ExpenseCategory)
      : 'Outros';
    totals.set(key, (totals.get(key) || 0) + exp.amount);
  }

  return EXPENSE_CATEGORIES.map((category) => {
    const amount = totals.get(category) || 0;
    const percentage = total > 0 ? Math.round((amount / total) * 1000) / 10 : 0;
    return {
      category,
      amount,
      percentage,
      color: EXPENSE_CATEGORY_COLORS[category],
    };
  }).sort((a, b) => b.amount - a.amount);
}

export function calculateIncomeByCategory(
  fees: MonthlyFee[],
  transactions: Transaction[],
  month: string
): CategoryBreakdownItem[] {
  const paidFees = fees.filter(
    (f) => f.month === month && f.status === 'pago'
  );

  const incomeTx = transactions.filter(
    (t) => t.month === month && t.type === 'receita' && t.status === 'efetivado'
  );

  const map = new Map<string, number>();
  for (const fee of paidFees) {
    const label = fee.chargeType || 'Taxa condominial';
    map.set(label, (map.get(label) || 0) + fee.amount);
  }

  for (const tx of incomeTx) {
    const cat = normalizeBudgetCategoryName(tx.category, 'receita');
    map.set(cat, (map.get(cat) || 0) + tx.amount);
  }

  const total = Array.from(map.values()).reduce((sum, v) => sum + v, 0);
  const palette = ['#0F233A', '#15803D', '#2B5B84', '#0E7490', '#64748B'];

  return Array.from(map.entries())
    .map(([category, amount], idx) => ({
      category,
      amount,
      percentage: total > 0 ? Math.round((amount / total) * 1000) / 10 : 0,
      color: palette[idx % palette.length],
    }))
    .sort((a, b) => b.amount - a.amount);
}

export interface GenerateChargesInput {
  chargeType: ChargeType;
  description: string;
  amountPerInstallment: number;
  installments: number; // 1..24
  startMonth: string; // YYYY-MM
  dueDay: number; // 1..31
  targetUnitIds: string[];
}

export function generateChargesBatch(
  existingFees: MonthlyFee[],
  input: GenerateChargesInput,
  seriesIdSeed: string = `chg-${Date.now()}`
): MonthlyFee[] {
  const safeInstallments = Math.min(Math.max(1, Math.floor(input.installments)), 24);
  const created: MonthlyFee[] = [];

  for (let i = 0; i < safeInstallments; i += 1) {
    const targetMonth = shiftMonthKey(input.startMonth, i);
    const dueDate = buildClampedDueDate(targetMonth, input.dueDay);

    for (const unitId of input.targetUnitIds) {
      // Prevent duplicating regular Taxa condominial for the same unit & month
      if (input.chargeType === 'Taxa condominial') {
        const alreadyHasCondoFee = existingFees.some(
          (f) =>
            f.unitId === unitId &&
            f.month === targetMonth &&
            (f.chargeType || 'Taxa condominial') === 'Taxa condominial'
        );
        if (alreadyHasCondoFee) continue;
      }

      created.push({
        id: `${seriesIdSeed}-${targetMonth}-${unitId}-${i + 1}`,
        unitId,
        month: targetMonth,
        chargeType: input.chargeType,
        description: input.description.trim() || input.chargeType,
        installmentNumber: safeInstallments > 1 ? i + 1 : 1,
        installmentTotal: safeInstallments,
        seriesId: seriesIdSeed,
        amount: Math.round(input.amountPerInstallment * 100) / 100,
        dueDate,
        status: 'pendente',
      });
    }
  }

  return created;
}

export function normalizeBudgetCategoryName(
  raw: string,
  type: 'receita' | 'despesa'
): string {
  const lower = raw.trim().toLowerCase();
  if (type === 'receita') {
    if (lower === 'mensalidade' || lower === 'mensalidades' || lower === 'taxa condominial') {
      return 'Taxa condominial';
    }
    if (lower === 'fundo de reserva') {
      return 'Fundo de reserva';
    }
    return 'Outros';
  }
  if (lower === 'luz') return 'Luz';
  if (lower === 'água' || lower === 'agua') return 'Água';
  if (lower === 'manutenção' || lower === 'manutencao') return 'Manutenção';
  if (lower === 'folha de pagamento') return 'Folha de pagamento';
  if (lower === 'limpeza') return 'Limpeza';
  return 'Outros';
}

export interface BudgetRowComparison {
  id: string;
  type: 'receita' | 'despesa';
  category: string;
  monthlyPlanned: number;
  annualPlanned: number;
  actual: number;
  difference: number;
  percentExecuted: number;
  tone: 'green' | 'amber' | 'red';
}

export interface AnnualBudgetComparison {
  year: number;
  incomeRows: BudgetRowComparison[];
  expenseRows: BudgetRowComparison[];
  totalPlannedExpenses: number;
  totalActualExpenses: number;
  availableBudget: number;
  expenseExecutionPct: number;
  totalPlannedIncome: number;
  totalActualIncome: number;
  incomeExecutionPct: number;
}

export function calculateAnnualBudgetComparison(
  budget: AnnualBudget,
  fees: MonthlyFee[],
  transactions: Transaction[]
): AnnualBudgetComparison {
  const yearPrefix = `${budget.year}-`;

  const actualIncomeByCat = new Map<string, number>();
  const actualExpenseByCat = new Map<string, number>();

  for (const fee of fees) {
    if (fee.status === 'pago' && fee.month.startsWith(yearPrefix)) {
      const cat = normalizeBudgetCategoryName(
        fee.chargeType || 'Taxa condominial',
        'receita'
      );
      actualIncomeByCat.set(cat, (actualIncomeByCat.get(cat) || 0) + fee.amount);
    }
  }

  for (const tx of transactions) {
    if (tx.status !== 'efetivado' || !tx.month.startsWith(yearPrefix)) continue;
    if (tx.type === 'receita') {
      const cat = normalizeBudgetCategoryName(tx.category, 'receita');
      actualIncomeByCat.set(cat, (actualIncomeByCat.get(cat) || 0) + tx.amount);
    } else {
      const cat = normalizeBudgetCategoryName(tx.category, 'despesa');
      actualExpenseByCat.set(cat, (actualExpenseByCat.get(cat) || 0) + tx.amount);
    }
  }

  const buildRow = (
    item: AnnualBudget['items'][number],
    actualMap: Map<string, number>
  ): BudgetRowComparison => {
    const annualPlanned = Math.round(item.monthlyPlanned * 12 * 100) / 100;
    const actual = Math.round((actualMap.get(item.category) || 0) * 100) / 100;
    const percentExecuted =
      annualPlanned > 0
        ? Math.round((actual / annualPlanned) * 1000) / 10
        : actual > 0
          ? 100
          : 0;

    let tone: 'green' | 'amber' | 'red' = 'green';
    if (item.type === 'despesa') {
      if (percentExecuted > 100) tone = 'red';
      else if (percentExecuted > 85) tone = 'amber';
      else tone = 'green';
    } else {
      // For income, green when healthy, amber when near/exceeded target differently, keep clean consistent rule
      if (percentExecuted > 100) tone = 'green';
      else if (percentExecuted >= 85) tone = 'green';
      else tone = 'amber';
    }

    return {
      id: item.id,
      type: item.type,
      category: item.category,
      monthlyPlanned: item.monthlyPlanned,
      annualPlanned,
      actual,
      difference: Math.round((annualPlanned - actual) * 100) / 100,
      percentExecuted,
      tone,
    };
  };

  const incomeRows = budget.items
    .filter((i) => i.type === 'receita')
    .map((i) => buildRow(i, actualIncomeByCat));

  const expenseRows = budget.items
    .filter((i) => i.type === 'despesa')
    .map((i) => buildRow(i, actualExpenseByCat));

  const totalPlannedExpenses =
    Math.round(expenseRows.reduce((s, r) => s + r.annualPlanned, 0) * 100) / 100;
  const totalActualExpenses =
    Math.round(expenseRows.reduce((s, r) => s + r.actual, 0) * 100) / 100;
  const availableBudget =
    Math.round((totalPlannedExpenses - totalActualExpenses) * 100) / 100;
  const expenseExecutionPct =
    totalPlannedExpenses > 0
      ? Math.round((totalActualExpenses / totalPlannedExpenses) * 1000) / 10
      : 0;

  const totalPlannedIncome =
    Math.round(incomeRows.reduce((s, r) => s + r.annualPlanned, 0) * 100) / 100;
  const totalActualIncome =
    Math.round(incomeRows.reduce((s, r) => s + r.actual, 0) * 100) / 100;
  const incomeExecutionPct =
    totalPlannedIncome > 0
      ? Math.round((totalActualIncome / totalPlannedIncome) * 1000) / 10
      : 0;

  return {
    year: budget.year,
    incomeRows,
    expenseRows,
    totalPlannedExpenses,
    totalActualExpenses,
    availableBudget,
    expenseExecutionPct,
    totalPlannedIncome,
    totalActualIncome,
    incomeExecutionPct,
  };
}

export function registerAttendancePure(
  assembly: Assembly,
  user: SessionUser,
  timestampIso: string
): { assembly: Assembly; added: boolean; reason?: string } {
  const normalizedEmail = user.email.trim().toLowerCase();
  const alreadyPresent = assembly.attendances.some(
    (a) => a.userEmail.trim().toLowerCase() === normalizedEmail
  );

  if (alreadyPresent) {
    return {
      assembly,
      added: false,
      reason: 'Sua presença já está registrada nesta assembleia.',
    };
  }

  return {
    added: true,
    assembly: {
      ...assembly,
      attendances: [
        ...assembly.attendances,
        {
          userEmail: normalizedEmail,
          userName: user.name,
          unitNumber: user.unitNumber || 'Administração',
          registeredAt: timestampIso,
        },
      ],
    },
  };
}

/**
 * Strictly enforces 1 vote per unit per agenda item.
 * Once a unit has cast its vote on an agenda item, subsequent users from the same unit
 * cannot cast a second vote or overwrite the first recorded vote.
 */
export function castVotePure(
  assembly: Assembly,
  agendaItemId: string,
  user: SessionUser,
  choice: VoteChoice,
  timestampIso: string
): { assembly: Assembly; ok: boolean; reason?: string } {
  if (assembly.status === 'encerrada') {
    return {
      assembly,
      ok: false,
      reason: 'Esta assembleia já está encerrada para votações.',
    };
  }

  if (!user.unitId || !user.unitNumber) {
    return {
      assembly,
      ok: false,
      reason:
        'Apenas contas vinculadas a uma unidade podem registrar voto (1 voto por unidade).',
    };
  }

  const existingVote = assembly.votes.find(
    (v) => v.agendaItemId === agendaItemId && v.unitId === user.unitId
  );

  if (existingVote) {
    return {
      assembly,
      ok: false,
      reason: `A Unidade ${user.unitNumber} já votou nesta pauta (registrado por ${existingVote.voterName}). Regra: 1 voto por unidade.`,
    };
  }

  const voteRecord: AssemblyVote = {
    agendaItemId,
    unitId: user.unitId,
    unitNumber: user.unitNumber,
    voterEmail: user.email.trim().toLowerCase(),
    voterName: user.name,
    choice,
    votedAt: timestampIso,
  };

  return {
    ok: true,
    assembly: {
      ...assembly,
      votes: [...assembly.votes, voteRecord],
    },
  };
}

export interface AgendaVoteTally {
  aFavor: number;
  contra: number;
  abstencao: number;
  total: number;
  aFavorPct: number;
  contraPct: number;
  abstencaoPct: number;
}

export function tallyAgendaVotes(
  assembly: Assembly,
  agendaItemId: string
): AgendaVoteTally {
  const itemVotes = assembly.votes.filter(
    (v) => v.agendaItemId === agendaItemId
  );
  const aFavor = itemVotes.filter((v) => v.choice === 'a_favor').length;
  const contra = itemVotes.filter((v) => v.choice === 'contra').length;
  const abstencao = itemVotes.filter((v) => v.choice === 'abstencao').length;
  const total = itemVotes.length;

  return {
    aFavor,
    contra,
    abstencao,
    total,
    aFavorPct: total > 0 ? Math.round((aFavor / total) * 100) : 0,
    contraPct: total > 0 ? Math.round((contra / total) * 100) : 0,
    abstencaoPct: total > 0 ? Math.round((abstencao / total) * 100) : 0,
  };
}

export function generateAssemblyMinutesText(
  assembly: Assembly,
  finalNotes: string
): string {
  const lines: string[] = [];
  lines.push(`ATA DE ASSEMBLEIA — ${assembly.condoName.toUpperCase()}`);
  lines.push(`Título: ${assembly.title}`);
  lines.push(`Data e horário: ${formatDateTimePtBr(assembly.dateTime)}`);
  lines.push(
    `Modalidade: Reunião Online via Jitsi Meet (${getJitsiMeetUrl(assembly.jitsiRoomName)})`
  );
  lines.push('');
  lines.push('1. LISTA DE PRESENÇA');
  if (assembly.attendances.length === 0) {
    lines.push('Nenhuma presença registrada até o momento.');
  } else {
    assembly.attendances.forEach((att, idx) => {
      lines.push(
        `${idx + 1}. ${att.userName} — Unidade: ${att.unitNumber} (registrada em ${formatDateTimePtBr(att.registeredAt)})`
      );
    });
  }
  lines.push('');
  lines.push('2. PAUTA E RESULTADO DAS VOTAÇÕES (1 VOTO POR UNIDADE)');
  assembly.agendaItems.forEach((item, idx) => {
    const tally = tallyAgendaVotes(assembly, item.id);
    const outcome =
      tally.total === 0
        ? 'Sem votos registrados'
        : tally.aFavor > tally.contra
          ? 'APROVADO'
          : tally.contra > tally.aFavor
            ? 'REJEITADO'
            : 'EMPATE';
    lines.push(`${idx + 1}. ${item.title}`);
    if (item.description) {
      lines.push(`   Detalhamento: ${item.description}`);
    }
    lines.push(
      `   Apuração: ${tally.aFavor} A favor (${tally.aFavorPct}%), ${tally.contra} Contra (${tally.contraPct}%), ${tally.abstencao} Abstenção (${tally.abstencaoPct}%) — Total: ${tally.total} voto(s) — Resultado: ${outcome}.`
    );
  });
  lines.push('');
  lines.push('3. OBSERVAÇÕES FINAIS');
  lines.push(
    finalNotes.trim() ||
      'Nada mais havendo a tratar, lavrou-se a presente ata para ciência de todos os condôminos.'
  );

  return lines.join('\n');
}

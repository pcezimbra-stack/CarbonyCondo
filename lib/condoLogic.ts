import type {
  AdminMember,
  Assembly,
  AssemblyVote,
  ExpenseCategory,
  MonthlyFee,
  Role,
  SessionUser,
  Ticket,
  Transaction,
  Unit,
  VoteChoice,
} from '../types/condo';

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

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Luz',
  'Manutenção',
  'Folha de pagamento',
  'Água',
  'Outros',
];

export const EXPENSE_CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Luz: '#0F233A',
  Manutenção: '#2B5B84',
  'Folha de pagamento': '#4A7C59',
  Água: '#3B82A6',
  Outros: '#94A3B8',
};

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

/**
 * Decouples Role from Linked Unit completely:
 * - Role comes from adminMembers (suporte or sindico), otherwise defaults to morador.
 * - Linked Unit comes from matching accessEmail in units, regardless of admin role.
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
  const linkedUnit = units.find(
    (u) => u.accessEmail.trim().toLowerCase() === normalized
  );

  const role: Role = admin ? admin.role : 'morador';
  const resolvedName =
    admin?.name ||
    (linkedUnit && linkedUnit.residentName ? linkedUnit.residentName : '') ||
    fallbackName ||
    email.split('@')[0];

  return {
    id: admin?.id || linkedUnit?.id || `usr-${normalized}`,
    name: resolvedName,
    email: normalized,
    role,
    unitId: linkedUnit ? linkedUnit.id : null,
    unitNumber: linkedUnit ? linkedUnit.number : null,
    residentLink: linkedUnit ? linkedUnit.residentLink : null,
  };
}

export function canViewTicketPhoto(user: SessionUser, ticket: Ticket): boolean {
  if (!ticket.photo) return false;
  if (canManageCondo(user.role)) return true;
  return ticket.authorEmail.trim().toLowerCase() === user.email.trim().toLowerCase();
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

export function calculateMonthlyFeeStats(
  fees: MonthlyFee[],
  month: string
): MonthlyFeeStats {
  const monthFees = fees.filter((f) => f.month === month);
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
  monthIncome: number; // Entradas recebidas no mês (mensalidades pagas + receitas efetivadas)
  monthExpenses: number; // Saídas pagas no mês (despesas efetivadas)
  monthResult: number; // Entradas - Saídas
  cashBalance: number; // Saldo em caixa acumulado até o fim do mês selecionado
  pendingIncome: number; // Receitas a receber + mensalidades pendentes/atrasadas do mês
  pendingExpenses: number; // Despesas a pagar no mês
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

  // Cumulative cash balance up to and including `month`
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
  const paidFees = fees
    .filter((f) => f.month === month && f.status === 'pago')
    .reduce((sum, f) => sum + f.amount, 0);

  const incomeTx = transactions.filter(
    (t) => t.month === month && t.type === 'receita' && t.status === 'efetivado'
  );

  const map = new Map<string, number>();
  if (paidFees > 0) {
    map.set('Mensalidades', paidFees);
  }
  for (const tx of incomeTx) {
    const cat = tx.category === 'Mensalidade' ? 'Mensalidades' : tx.category;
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

export function generateMissingMonthlyFees(
  units: Unit[],
  existingFees: MonthlyFee[],
  month: string,
  amount: number,
  dueDate: string
): MonthlyFee[] {
  const existingUnitIds = new Set(
    existingFees.filter((f) => f.month === month).map((f) => f.unitId)
  );

  const created: MonthlyFee[] = [];
  for (const unit of units) {
    if (!existingUnitIds.has(unit.id)) {
      created.push({
        id: `fee-${month}-${unit.id}`,
        unitId: unit.id,
        month,
        amount,
        dueDate,
        status: 'pendente',
      });
    }
  }
  return created;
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

  const existingIdx = assembly.votes.findIndex(
    (v) => v.agendaItemId === agendaItemId && v.unitId === user.unitId
  );

  const voteRecord: AssemblyVote = {
    agendaItemId,
    unitId: user.unitId,
    unitNumber: user.unitNumber,
    voterEmail: user.email.trim().toLowerCase(),
    voterName: user.name,
    choice,
    votedAt: timestampIso,
  };

  const nextVotes = [...assembly.votes];
  if (existingIdx >= 0) {
    nextVotes[existingIdx] = voteRecord;
  } else {
    nextVotes.push(voteRecord);
  }

  return {
    ok: true,
    assembly: {
      ...assembly,
      votes: nextVotes,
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
  lines.push(`Modalidade: Reunião Online via Zoom (${assembly.zoomUrl})`);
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

export type Role = 'suporte' | 'sindico' | 'morador';

export type NavSection =
  | 'painel'
  | 'unidades'
  | 'financeiro'
  | 'prestacao'
  | 'avisos'
  | 'chamados'
  | 'assembleia'
  | 'documentos'
  | 'perfil';

export type ResidentLinkType = 'Proprietário' | 'Inquilino';

export type PaymentStatus = 'pago' | 'pendente' | 'atrasado';

export type TransactionType = 'receita' | 'despesa';

export type TransactionStatus = 'efetivado' | 'em_aberto';

export type ExpenseCategory =
  | 'Luz'
  | 'Manutenção'
  | 'Folha de pagamento'
  | 'Água'
  | 'Outros';

export type IncomeCategory =
  | 'Mensalidade'
  | 'Fundo de Reserva'
  | 'Taxa Extra'
  | 'Multa / Juros'
  | 'Outros';

export type TransactionCategory = ExpenseCategory | IncomeCategory;

export type NoticeCategory =
  | 'Geral'
  | 'Manutenção'
  | 'Assembleia'
  | 'Financeiro'
  | 'Regras';

export type TicketCategory = 'Manutenção' | 'Limpeza' | 'Segurança' | 'Outros';

export type TicketPriority = 'Baixa' | 'Média' | 'Alta';

export type TicketStatus = 'aberto' | 'em_andamento' | 'resolvido';

export type AssemblyStatus = 'agendada' | 'em_andamento' | 'encerrada';

export type VoteChoice = 'a_favor' | 'contra' | 'abstencao';

export type DocumentCategory =
  | 'Ata de assembleia'
  | 'Convenção'
  | 'Regulamento'
  | 'Financeiro'
  | 'Outros';

export interface StoredFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  uploadedAt: string;
}

export interface AdminMember {
  id: string;
  name: string;
  email: string;
  role: 'suporte' | 'sindico';
  createdAt: string;
}

export interface RegisteredUser {
  id: string;
  name: string;
  email: string;
  password?: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  unitId: string | null;
  unitNumber: string | null;
  residentLink: ResidentLinkType | null;
}

export interface Unit {
  id: string;
  number: string; // e.g. '101-A'
  block: 'A' | 'B';
  floor: number; // 1, 2, 3
  residentName: string;
  residentLink: ResidentLinkType;
  whatsapp: string;
  contactEmail: string;
  accessEmail: string;
  notes: string;
}

export interface MonthlyFee {
  id: string;
  unitId: string;
  month: string; // YYYY-MM e.g. '2026-12'
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: PaymentStatus;
  paidAt?: string;
  receipt?: StoredFile;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  category: TransactionCategory;
  description: string;
  amount: number;
  date: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  status: TransactionStatus;
  unitId?: string;
  notes?: string;
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  category: NoticeCategory;
  pinned: boolean;
  createdAt: string; // YYYY-MM-DD
  authorName: string;
  authorEmail: string;
  readByEmails: string[];
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  location: string;
  unitId: string; // 'area_comum' or unit.id
  authorName: string;
  authorEmail: string;
  createdAt: string; // YYYY-MM-DD
  month: string; // YYYY-MM
  photo?: StoredFile;
  sindicoReply?: string;
  updatedAt?: string;
}

export interface AssemblyAgendaItem {
  id: string;
  title: string;
  description?: string;
}

export interface AssemblyAttendance {
  userEmail: string;
  userName: string;
  unitNumber: string;
  registeredAt: string;
}

export interface AssemblyVote {
  agendaItemId: string;
  unitId: string;
  unitNumber: string;
  voterEmail: string;
  voterName: string;
  choice: VoteChoice;
  votedAt: string;
}

export interface Assembly {
  id: string;
  condoName: string;
  title: string;
  zoomUrl: string;
  dateTime: string; // ISO string YYYY-MM-DDTHH:mm
  status: AssemblyStatus;
  agendaItems: AssemblyAgendaItem[];
  attendances: AssemblyAttendance[];
  votes: AssemblyVote[];
  notifyByEmail: boolean;
  notifiedCount?: number;
  finalNotes?: string;
  createdBy: string;
  createdAt: string;
}

export interface CondoDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  date: string; // YYYY-MM-DD
  description?: string;
  file?: StoredFile;
  textContent?: string; // For generated assembly minutes or inline text docs
  createdBy: string;
}

export interface CondoState {
  version: number;
  openingBalance: number; // Saldo acumulado anterior aos lançamentos registrados
  units: Unit[];
  adminMembers: AdminMember[];
  registeredUsers: RegisteredUser[];
  monthlyFees: MonthlyFee[];
  transactions: Transaction[];
  notices: Notice[];
  tickets: Ticket[];
  assemblies: Assembly[];
  documents: CondoDocument[];
}

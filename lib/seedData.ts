import type { AnnualBudget, CondoState } from '../types/condo';

export const DEFAULT_ACTIVE_MONTH = '2026-12';

export const TEST_USERS = [
  {
    label: 'Fábio Carbony',
    subtitle: 'Síndico · Sem unidade',
    email: 'fabio.carbony@pedro1e2.com.br',
    name: 'Fábio Carbony',
  },
  {
    label: 'Suporte Técnico',
    subtitle: 'Suporte · Unidade 302-B',
    email: 'suporte@pedro1e2.com.br',
    name: 'Suporte Técnico',
  },
  {
    label: 'Poliana P Freesz',
    subtitle: 'Moradora · Unidade 302-A',
    email: 'poliana.freesz@email.com',
    name: 'Poliana P Freesz',
  },
] as const;

const SAMPLE_TICKET_PHOTO_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
    <rect width="800" height="520" fill="#E9EDF2"/>
    <rect x="60" y="50" width="680" height="420" rx="12" fill="#D6DEE8" stroke="#94A3B8" stroke-width="2"/>
    <rect x="240" y="90" width="320" height="36" rx="6" fill="#0F233A"/>
    <rect x="260" y="102" width="120" height="12" rx="4" fill="#FDE68A" opacity="0.5"/>
    <rect x="400" y="102" width="140" height="12" rx="4" fill="#64748B" opacity="0.4"/>
    <text x="400" y="255" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="600" fill="#0F233A">Registro Fotográfico — Luminária Hall 2º Andar</text>
    <text x="400" y="292" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#475569">Bloco A · Lâmpada LED esquerda oscilando ao acionar sensor</text>
    <text x="400" y="425" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#64748B">Anexo restrito à Administração e ao autor do chamado</text>
  </svg>`
)}`;

const SAMPLE_RECEIPT_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="820" viewBox="0 0 640 820">
    <rect width="640" height="820" fill="#FFFFFF"/>
    <rect x="36" y="36" width="568" height="748" rx="12" fill="#F8F9FA" stroke="#E5E7EB" stroke-width="2"/>
    <rect x="36" y="36" width="568" height="92" rx="12" fill="#0F233A"/>
    <text x="72" y="80" font-family="Georgia, serif" font-size="24" fill="#FFFFFF">Comprovante de Transferência PIX</text>
    <text x="72" y="106" font-family="sans-serif" font-size="13" fill="#CBD5E1">Condomínio Pedro I e II · Taxa Condominial</text>
    <text x="72" y="190" font-family="sans-serif" font-size="14" fill="#64748B">VALOR PAGO</text>
    <text x="72" y="232" font-family="Georgia, serif" font-size="38" fill="#0F233A">R$ 550,00</text>
    <line x1="72" y1="265" x2="568" y2="265" stroke="#E5E7EB" stroke-width="1"/>
    <text x="72" y="310" font-family="sans-serif" font-size="14" fill="#64748B">Pagador</text>
    <text x="72" y="334" font-family="sans-serif" font-size="16" font-weight="600" fill="#111827">Poliana P Freesz — Unidade 302-A</text>
    <text x="72" y="384" font-family="sans-serif" font-size="14" fill="#64748B">Beneficiário</text>
    <text x="72" y="408" font-family="sans-serif" font-size="16" font-weight="600" fill="#111827">Condomínio Residencial Pedro I e II</text>
    <text x="72" y="458" font-family="sans-serif" font-size="14" fill="#64748B">Competência / Data do Pagamento</text>
    <text x="72" y="482" font-family="sans-serif" font-size="16" font-weight="600" fill="#111827">Dezembro/2026 — 08/12/2026 às 14:22</text>
    <text x="72" y="532" font-family="sans-serif" font-size="14" fill="#64748B">Autenticação</text>
    <text x="72" y="556" font-family="monospace" font-size="14" fill="#334155">E18236120202612081422P1E2A302</text>
  </svg>`
)}`;

export function createDefaultAnnualBudgets(): AnnualBudget[] {
  return [
    {
      year: 2026,
      items: [
        // Receitas previstas 2026
        {
          id: 'b-2026-rec-condo',
          type: 'receita',
          category: 'Taxa condominial',
          monthlyPlanned: 6600,
        },
        {
          id: 'b-2026-rec-reserva',
          type: 'receita',
          category: 'Fundo de reserva',
          monthlyPlanned: 300,
        },
        {
          id: 'b-2026-rec-outros',
          type: 'receita',
          category: 'Outros',
          monthlyPlanned: 150,
        },
        // Despesas previstas 2026 (calibradas para que o comparativo já exiba verde, amarelo e vermelho realistas)
        {
          id: 'b-2026-desp-luz',
          type: 'despesa',
          category: 'Luz',
          monthlyPlanned: 160, // Anual 1.920 vs Realizado 1.625,90 (~84.7%) -> ajuste para ~88% ou realista
        },
        {
          id: 'b-2026-desp-agua',
          type: 'despesa',
          category: 'Água',
          monthlyPlanned: 105, // Anual 1.260 vs Realizado 1.130 (~89.7% -> âmbar!)
        },
        {
          id: 'b-2026-desp-manut',
          type: 'despesa',
          category: 'Manutenção',
          monthlyPlanned: 140, // Anual 1.680 vs Realizado 1.800 (~107.1% -> vermelho!)
        },
        {
          id: 'b-2026-desp-folha',
          type: 'despesa',
          category: 'Folha de pagamento',
          monthlyPlanned: 350, // Anual 4.200 vs Realizado 3.300 (~78.6% -> verde!)
        },
        {
          id: 'b-2026-desp-limpeza',
          type: 'despesa',
          category: 'Limpeza',
          monthlyPlanned: 120, // Anual 1.440 vs Realizado 540 (~37.5% -> verde!)
        },
        {
          id: 'b-2026-desp-outros',
          type: 'despesa',
          category: 'Outros',
          monthlyPlanned: 80, // Anual 960 vs Realizado 284,50 (~29.6% -> verde!)
        },
      ],
    },
    {
      year: 2027,
      items: [
        {
          id: 'b-2027-rec-condo',
          type: 'receita',
          category: 'Taxa condominial',
          monthlyPlanned: 6600,
        },
        {
          id: 'b-2027-rec-reserva',
          type: 'receita',
          category: 'Fundo de reserva',
          monthlyPlanned: 360,
        },
        {
          id: 'b-2027-rec-outros',
          type: 'receita',
          category: 'Outros',
          monthlyPlanned: 150,
        },
        {
          id: 'b-2027-desp-luz',
          type: 'despesa',
          category: 'Luz',
          monthlyPlanned: 880,
        },
        {
          id: 'b-2027-desp-agua',
          type: 'despesa',
          category: 'Água',
          monthlyPlanned: 620,
        },
        {
          id: 'b-2027-desp-manut',
          type: 'despesa',
          category: 'Manutenção',
          monthlyPlanned: 950,
        },
        {
          id: 'b-2027-desp-folha',
          type: 'despesa',
          category: 'Folha de pagamento',
          monthlyPlanned: 1750,
        },
        {
          id: 'b-2027-desp-limpeza',
          type: 'despesa',
          category: 'Limpeza',
          monthlyPlanned: 350,
        },
        {
          id: 'b-2027-desp-outros',
          type: 'despesa',
          category: 'Outros',
          monthlyPlanned: 300,
        },
      ],
    },
  ];
}

export function createInitialSeedState(): CondoState {
  return {
    version: 2,
    openingBalance: 14250.0,
    adminMembers: [
      {
        id: 'adm-1',
        name: 'Fábio Carbony',
        email: 'fabio.carbony@pedro1e2.com.br',
        role: 'sindico',
        createdAt: '2026-01-10',
      },
      {
        id: 'adm-2',
        name: 'Suporte Técnico',
        email: 'suporte@pedro1e2.com.br',
        role: 'suporte',
        createdAt: '2026-01-10',
      },
    ],
    registeredUsers: [
      {
        id: 'reg-1',
        name: 'Fábio Carbony',
        email: 'fabio.carbony@pedro1e2.com.br',
      },
      {
        id: 'reg-2',
        name: 'Suporte Técnico',
        email: 'suporte@pedro1e2.com.br',
      },
      {
        id: 'reg-3',
        name: 'Poliana P Freesz',
        email: 'poliana.freesz@email.com',
      },
    ],
    units: [
      // Bloco A
      {
        id: '101-A',
        number: '101-A',
        block: 'A',
        floor: 1,
        residents: [
          {
            id: 'res-101a-1',
            name: 'Marcelo Henrique Silveira',
            link: 'Proprietário',
            whatsapp: '(27) 99812-4401',
            contactEmail: 'marcelo.silveira@email.com',
            accessEmail: 'marcelo.silveira@email.com',
          },
        ],
        notes: 'Prefere receber boletos por WhatsApp.',
      },
      {
        id: '102-A',
        number: '102-A',
        block: 'A',
        floor: 1,
        residents: [
          {
            id: 'res-102a-1',
            name: 'Roberto Alencar',
            link: 'Proprietário',
            whatsapp: '(27) 99801-1020',
            contactEmail: 'roberto.alencar@email.com',
            accessEmail: 'roberto.alencar@email.com',
          },
          {
            id: 'res-102a-2',
            name: 'Beatriz Alencar Mendes',
            link: 'Inquilino',
            whatsapp: '(27) 99744-1102',
            contactEmail: 'beatriz.mendes@email.com',
            accessEmail: 'beatriz.mendes@email.com',
          },
        ],
        notes: 'Contrato de locação vigente até 08/2027.',
      },
      {
        id: '201-A',
        number: '201-A',
        block: 'A',
        floor: 2,
        residents: [
          {
            id: 'res-201a-1',
            name: 'Eduardo Vasconcelos',
            link: 'Proprietário',
            whatsapp: '(27) 99901-2201',
            contactEmail: 'eduardo.vasconcelos@email.com',
            accessEmail: 'eduardo.vasconcelos@email.com',
          },
        ],
        notes: 'Vaga coberta nº 03.',
      },
      {
        id: '202-A',
        number: '202-A',
        block: 'A',
        floor: 2,
        residents: [
          {
            id: 'res-202a-1',
            name: 'Renata Oliveira Costa',
            link: 'Proprietário',
            whatsapp: '(27) 99833-7720',
            contactEmail: 'renata.costa@email.com',
            accessEmail: '',
          },
        ],
        notes: 'Aguardando cadastro de e-mail de acesso.',
      },
      {
        id: '301-A',
        number: '301-A',
        block: 'A',
        floor: 3,
        residents: [
          {
            id: 'res-301a-1',
            name: 'Gustavo Nogueira Lima',
            link: 'Inquilino',
            whatsapp: '(27) 99610-3301',
            contactEmail: 'gustavo.lima@email.com',
            accessEmail: 'gustavo.lima@email.com',
          },
        ],
        notes: 'Possui pet de pequeno porte cadastrado.',
      },
      {
        id: '302-A',
        number: '302-A',
        block: 'A',
        floor: 3,
        residents: [
          {
            id: 'res-302a-1',
            name: 'Poliana P Freesz',
            link: 'Proprietário',
            whatsapp: '(27) 99924-8832',
            contactEmail: 'poliana.freesz@email.com',
            accessEmail: 'poliana.freesz@email.com',
          },
          {
            id: 'res-302a-2',
            name: 'Lucas Freesz',
            link: 'Morador',
            whatsapp: '(27) 99924-8833',
            contactEmail: 'lucas.freesz@email.com',
            accessEmail: 'lucas.freesz@email.com',
          },
        ],
        notes: 'Membro do conselho fiscal.',
      },
      // Bloco B
      {
        id: '101-B',
        number: '101-B',
        block: 'B',
        floor: 1,
        residents: [
          {
            id: 'res-101b-1',
            name: 'Ricardo Tavares Filho',
            link: 'Proprietário',
            whatsapp: '(27) 99877-5501',
            contactEmail: 'ricardo.tavares@email.com',
            accessEmail: 'ricardo.tavares@email.com',
          },
        ],
        notes: '',
      },
      {
        id: '102-B',
        number: '102-B',
        block: 'B',
        floor: 1,
        residents: [
          {
            id: 'res-102b-1',
            name: 'Camila Duarte Ribeiro',
            link: 'Proprietário',
            whatsapp: '(27) 99712-9090',
            contactEmail: 'camila.ribeiro@email.com',
            accessEmail: 'camila.ribeiro@email.com',
          },
        ],
        notes: '',
      },
      {
        id: '201-B',
        number: '201-B',
        block: 'B',
        floor: 2,
        residents: [
          {
            id: 'res-201b-1',
            name: 'Thiago Martins Rocha',
            link: 'Inquilino',
            whatsapp: '(27) 99655-4120',
            contactEmail: 'thiago.rocha@email.com',
            accessEmail: '',
          },
        ],
        notes: 'Proprietário reside em outra cidade.',
      },
      {
        id: '202-B',
        number: '202-B',
        block: 'B',
        floor: 2,
        residents: [],
        notes: 'Unidade desocupada temporariamente para reforma interna.',
      },
      {
        id: '301-B',
        number: '301-B',
        block: 'B',
        floor: 3,
        residents: [
          {
            id: 'res-301b-1',
            name: 'Luciana Ferreira Campos',
            link: 'Proprietário',
            whatsapp: '(27) 99945-6612',
            contactEmail: 'luciana.campos@email.com',
            accessEmail: 'luciana.campos@email.com',
          },
        ],
        notes: '',
      },
      {
        id: '302-B',
        number: '302-B',
        block: 'B',
        floor: 3,
        residents: [
          {
            id: 'res-302b-1',
            name: 'Suporte Técnico',
            link: 'Proprietário',
            whatsapp: '(27) 99900-0302',
            contactEmail: 'suporte@pedro1e2.com.br',
            accessEmail: 'suporte@pedro1e2.com.br',
          },
        ],
        notes: 'Conta técnica vinculada à unidade 302-B.',
      },
    ],
    monthlyFees: [
      // Novembro de 2026 (histórico completo pago)
      ...[
        '101-A',
        '102-A',
        '201-A',
        '202-A',
        '301-A',
        '302-A',
        '101-B',
        '102-B',
        '201-B',
        '202-B',
        '301-B',
        '302-B',
      ].map((unitId) => ({
        id: `fee-2026-11-${unitId}`,
        unitId,
        month: '2026-11',
        chargeType: 'Taxa condominial' as const,
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-11-10',
        status: 'pago' as const,
        paidAt: '2026-11-08',
      })),

      // Dezembro de 2026 — 8 pagas, 2 pendentes, 2 em atraso (12 unidades, R$ 550,00)
      {
        id: 'fee-2026-12-101-A',
        unitId: '101-A',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-10',
        status: 'pago',
        paidAt: '2026-12-05',
      },
      {
        id: 'fee-2026-12-102-A',
        unitId: '102-A',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-15',
        status: 'pendente',
      },
      {
        id: 'fee-2026-12-201-A',
        unitId: '201-A',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-10',
        status: 'pago',
        paidAt: '2026-12-06',
      },
      {
        id: 'fee-2026-12-202-A',
        unitId: '202-A',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-05',
        status: 'atrasado',
      },
      {
        id: 'fee-2026-12-301-A',
        unitId: '301-A',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-10',
        status: 'pago',
        paidAt: '2026-12-07',
      },
      {
        id: 'fee-2026-12-302-A',
        unitId: '302-A',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-10',
        status: 'pago',
        paidAt: '2026-12-08',
        receipt: {
          id: 'rec-302a-2026-12',
          name: 'comprovante-pix-302A-dez2026.svg',
          mimeType: 'image/svg+xml',
          size: 4280,
          dataUrl: SAMPLE_RECEIPT_SVG,
          uploadedAt: '2026-12-08T14:22:00',
        },
      },
      {
        id: 'fee-2026-12-101-B',
        unitId: '101-B',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-10',
        status: 'pago',
        paidAt: '2026-12-04',
      },
      {
        id: 'fee-2026-12-102-B',
        unitId: '102-B',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-10',
        status: 'pago',
        paidAt: '2026-12-09',
      },
      {
        id: 'fee-2026-12-201-B',
        unitId: '201-B',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-05',
        status: 'atrasado',
      },
      {
        id: 'fee-2026-12-202-B',
        unitId: '202-B',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-15',
        status: 'pendente',
      },
      {
        id: 'fee-2026-12-301-B',
        unitId: '301-B',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-10',
        status: 'pago',
        paidAt: '2026-12-06',
      },
      {
        id: 'fee-2026-12-302-B',
        unitId: '302-B',
        month: '2026-12',
        chargeType: 'Taxa condominial',
        description: 'Taxa condominial',
        installmentNumber: 1,
        installmentTotal: 1,
        amount: 550,
        dueDate: '2026-12-10',
        status: 'pago',
        paidAt: '2026-12-03',
      },
    ],
    transactions: [
      // Novembro de 2026
      {
        id: 'tx-2026-11-1',
        type: 'despesa',
        category: 'Luz',
        description: 'Energia elétrica áreas comuns — EDP Nov/2026',
        amount: 780.4,
        date: '2026-11-12',
        month: '2026-11',
        status: 'efetivado',
      },
      {
        id: 'tx-2026-11-2',
        type: 'despesa',
        category: 'Água',
        description: 'Abastecimento de água e esgoto — Cesan Nov/2026',
        amount: 540.0,
        date: '2026-11-14',
        month: '2026-11',
        status: 'efetivado',
      },
      {
        id: 'tx-2026-11-3',
        type: 'despesa',
        category: 'Folha de pagamento',
        description: 'Serviço terceirizado de zeladoria',
        amount: 1650.0,
        date: '2026-11-05',
        month: '2026-11',
        status: 'efetivado',
      },
      {
        id: 'tx-2026-11-4',
        type: 'despesa',
        category: 'Manutenção',
        description: 'Revisão preventiva do portão automático da garagem',
        amount: 620.0,
        date: '2026-11-19',
        month: '2026-11',
        status: 'efetivado',
      },
      {
        id: 'tx-2026-11-5',
        type: 'despesa',
        category: 'Limpeza',
        description: 'Higienização das garagens e escadarias — Nov/2026',
        amount: 540.0,
        date: '2026-11-22',
        month: '2026-11',
        status: 'efetivado',
      },
      // Dezembro de 2026
      {
        id: 'tx-2026-12-1',
        type: 'despesa',
        category: 'Luz',
        description: 'Energia elétrica áreas comuns — EDP Dez/2026',
        amount: 845.5,
        date: '2026-12-06',
        month: '2026-12',
        status: 'efetivado',
        notes: 'Débito automático confirmado.',
      },
      {
        id: 'tx-2026-12-2',
        type: 'despesa',
        category: 'Manutenção',
        description: 'Manutenção bomba de recalque e troca de boia elétrica',
        amount: 1180.0,
        date: '2026-12-04',
        month: '2026-12',
        status: 'efetivado',
        notes: 'Nota fiscal nº 4819 — HidroSul Serviços.',
      },
      {
        id: 'tx-2026-12-3',
        type: 'despesa',
        category: 'Folha de pagamento',
        description: 'Zeladoria e conservação semanal (Blocos A e B)',
        amount: 1650.0,
        date: '2026-12-05',
        month: '2026-12',
        status: 'efetivado',
      },
      {
        id: 'tx-2026-12-4',
        type: 'despesa',
        category: 'Água',
        description: 'Conta de água condominial — Cesan Dez/2026',
        amount: 590.0,
        date: '2026-12-09',
        month: '2026-12',
        status: 'efetivado',
      },
      {
        id: 'tx-2026-12-5',
        type: 'despesa',
        category: 'Outros',
        description: 'Produtos de limpeza, sacos de lixo e materiais de hall',
        amount: 284.5,
        date: '2026-12-07',
        month: '2026-12',
        status: 'efetivado',
      },
      {
        id: 'tx-2026-12-6',
        type: 'receita',
        category: 'Fundo de reserva',
        description: 'Rendimento aplicação CDB Fundo de Reserva',
        amount: 215.4,
        date: '2026-12-03',
        month: '2026-12',
        status: 'efetivado',
      },
      {
        id: 'tx-2026-12-7',
        type: 'despesa',
        category: 'Manutenção',
        description: 'Recarga anual dos extintores de incêndio (previsto)',
        amount: 460.0,
        date: '2026-12-18',
        month: '2026-12',
        status: 'em_aberto',
        notes: 'Agendado com a empresa FireSafe.',
      },
      {
        id: 'tx-2026-12-8',
        type: 'receita',
        category: 'Taxa extra',
        description: 'Reembolso de controle remoto adicional — Unidade 101-A',
        amount: 85.0,
        date: '2026-12-14',
        month: '2026-12',
        status: 'em_aberto',
        unitId: '101-A',
      },
    ],
    annualBudgets: createDefaultAnnualBudgets(),
    notices: [
      {
        id: 'not-1',
        title: 'Boas-vindas ao novo portal do Condomínio Pedro I e II',
        content:
          'Prezados moradores,\n\nÉ com satisfação que inauguramos o portal digital de gestão do Condomínio Pedro I e II. Por aqui, todos podem acompanhar a prestação de contas mensal com total transparência, enviar comprovantes de mensalidade, abrir chamados de manutenção e participar das nossas assembleias online.\n\nPor favor, confirmem a leitura deste comunicado e verifiquem se seus dados de contato estão atualizados na aba Meu Perfil.',
        category: 'Geral',
        pinned: true,
        createdAt: '2026-12-02',
        authorName: 'Fábio Carbony',
        authorEmail: 'fabio.carbony@pedro1e2.com.br',
        readByEmails: [
          'marcelo.silveira@email.com',
          'eduardo.vasconcelos@email.com',
          'luciana.campos@email.com',
          'suporte@pedro1e2.com.br',
        ],
      },
      {
        id: 'not-2',
        title: 'Limpeza semestral das caixas d’água — Blocos A e B',
        content:
          'Informamos que no próximo sábado, dia 19/12, das 08h30 às 13h00, será realizada a higienização semestral dos reservatórios superiores e inferiores.\n\nDurante o procedimento poderá haver interrupção temporária no fornecimento de água. Recomendamos reservar água para consumo básico nesse intervalo.',
        category: 'Manutenção',
        pinned: false,
        createdAt: '2026-12-08',
        authorName: 'Fábio Carbony',
        authorEmail: 'fabio.carbony@pedro1e2.com.br',
        readByEmails: ['marcelo.silveira@email.com', 'poliana.freesz@email.com'],
      },
    ],
    tickets: [
      {
        id: 'tkt-1',
        title: 'Luminária oscilando no hall do 2º andar (Bloco A)',
        description:
          'A luminária de LED ao lado da escada do 2º andar do Bloco A começou a piscar intermitentemente à noite quando o sensor de presença é acionado.',
        category: 'Manutenção',
        priority: 'Média',
        status: 'em_andamento',
        location: 'Hall do 2º andar — Bloco A',
        unitId: '302-A',
        authorName: 'Poliana P Freesz',
        authorEmail: 'poliana.freesz@email.com',
        createdAt: '2026-12-07',
        month: '2026-12',
        photo: {
          id: 'ph-tkt-1',
          name: 'luminaria-hall-2andar.svg',
          mimeType: 'image/svg+xml',
          size: 3120,
          dataUrl: SAMPLE_TICKET_PHOTO_SVG,
          uploadedAt: '2026-12-07T19:15:00',
        },
        sindicoReply:
          'Obrigado pelo registro, Poliana! Já acionamos o eletricista para realizar a troca do reator e do sensor na quinta-feira pela manhã.',
        updatedAt: '2026-12-08',
      },
      {
        id: 'tkt-2',
        title: 'Ajuste na mola aérea do portão social do Bloco B',
        description:
          'O portão social de acesso ao Bloco B está batendo com força ao fechar. Seria importante regular a pressão da mola para evitar danos à fechadura magnética.',
        category: 'Segurança',
        priority: 'Alta',
        status: 'aberto',
        location: 'Entrada Social — Bloco B',
        unitId: 'area_comum',
        authorName: 'Luciana Ferreira Campos',
        authorEmail: 'luciana.campos@email.com',
        createdAt: '2026-12-09',
        month: '2026-12',
      },
    ],
    assemblies: [
      {
        id: 'asm-2026-12',
        condoName: 'Condomínio Pedro I e II',
        title: 'Assembleia Geral Ordinária — Previsão Orçamentária 2027',
        jitsiRoomName: 'CondominioPedroIeII-2026-AGO7',
        dateTime: '2026-12-18T19:30',
        status: 'em_andamento',
        agendaItems: [
          {
            id: 'ag-1',
            title: 'Aprovação da previsão orçamentária para o exercício de 2027',
            description:
              'Manutenção da cota condominial em R$ 550,00 com reajuste apenas do fundo de reserva em 3%.',
          },
          {
            id: 'ag-2',
            title: 'Pintura e impermeabilização da fachada lateral dos Blocos A e B',
            description:
              'Contratação do orçamento vencedor no valor de R$ 9.600,00 parcelado em 4x pelo fundo de reserva.',
          },
          {
            id: 'ag-3',
            title: 'Instalação de câmeras IP adicionais na garagem coberta',
            description:
              'Ampliação de 4 pontos de monitoramento com acesso em nuvem por 30 dias.',
          },
        ],
        attendances: [
          {
            userEmail: 'marcelo.silveira@email.com',
            userName: 'Marcelo Henrique Silveira',
            unitNumber: '101-A',
            registeredAt: '2026-12-10T19:31:00',
          },
          {
            userEmail: 'luciana.campos@email.com',
            userName: 'Luciana Ferreira Campos',
            unitNumber: '301-B',
            registeredAt: '2026-12-10T19:33:00',
          },
        ],
        votes: [
          {
            agendaItemId: 'ag-1',
            unitId: '101-A',
            unitNumber: '101-A',
            voterEmail: 'marcelo.silveira@email.com',
            voterName: 'Marcelo Henrique Silveira',
            choice: 'a_favor',
            votedAt: '2026-12-10T19:40:00',
          },
          {
            agendaItemId: 'ag-1',
            unitId: '301-B',
            unitNumber: '301-B',
            voterEmail: 'luciana.campos@email.com',
            voterName: 'Luciana Ferreira Campos',
            choice: 'a_favor',
            votedAt: '2026-12-10T19:41:00',
          },
          {
            agendaItemId: 'ag-2',
            unitId: '101-A',
            unitNumber: '101-A',
            voterEmail: 'marcelo.silveira@email.com',
            voterName: 'Marcelo Henrique Silveira',
            choice: 'a_favor',
            votedAt: '2026-12-10T19:44:00',
          },
          {
            agendaItemId: 'ag-2',
            unitId: '301-B',
            unitNumber: '301-B',
            voterEmail: 'luciana.campos@email.com',
            voterName: 'Luciana Ferreira Campos',
            choice: 'abstencao',
            votedAt: '2026-12-10T19:45:00',
          },
        ],
        notifyByEmail: true,
        notifiedCount: 13,
        createdBy: 'Fábio Carbony',
        createdAt: '2026-12-05',
      },
    ],
    documents: [
      {
        id: 'doc-1',
        title: 'Convenção do Condomínio Pedro I e II',
        category: 'Convenção',
        date: '2024-03-15',
        description:
          'Texto integral registrado em cartório com diretrizes de frações ideais, deveres e atribuições administrativas.',
        textContent:
          'CONVENÇÃO DO CONDOMÍNIO RESIDENCIAL PEDRO I E II\n\nCapítulo I — Da Discriminação das Unidades\nO Condomínio Pedro I e II é composto por 12 (doze) unidades residenciais autônomas distribuídas igualmente entre o Bloco A (101-A a 302-A) e o Bloco B (101-B a 302-B), dispostas em 1º, 2º e 3º pavimentos.\n\nCapítulo II — Das Despesas Condominiais\nAs despesas ordinárias serão rateadas igualmente entre as 12 unidades, com vencimento mensal no dia 10 de cada mês.\n\nCapítulo III — Das Assembleias\nCada unidade autônoma tem direito a 01 (um) voto nas deliberações de assembleia geral, observada a adimplência prevista em lei.',
        createdBy: 'Fábio Carbony',
      },
      {
        id: 'doc-2',
        title: 'Regimento Interno Atualizado',
        category: 'Regulamento',
        date: '2025-08-20',
        description:
          'Normas de convivência, horários de silêncio, uso de garagem, mudanças e pequenas obras.',
        textContent:
          'REGIMENTO INTERNO — CONDOMÍNIO PEDRO I E II\n\n1. Horário de Silêncio: Das 22h00 às 07h00 de segunda a sexta, e das 22h00 às 09h00 nos finais de semana e feriados.\n2. Obras e Reformas: Permitidas de segunda a sexta-feira das 08h00 às 17h00, mediante comunicação prévia à administração.\n3. Áreas Comuns: Proibido o depósito de objetos pessoais nos halls dos andares e escadarias.\n4. Animais Domésticos: Permitidos desde que conduzidos com guia nas áreas comuns e sem prejuízo ao sossego.',
        createdBy: 'Fábio Carbony',
      },
      {
        id: 'doc-3',
        title: 'Ata da Assembleia Extraordinária — Outubro/2026',
        category: 'Ata de assembleia',
        date: '2026-10-22',
        description:
          'Deliberação sobre manutenção do portão eletrônico e contratação do portal de transparência.',
        textContent:
          'ATA DE ASSEMBLEIA EXTRAORDINÁRIA — CONDOMÍNIO PEDRO I E II\nData: 22/10/2026 às 19h30\n\nPresentes: 9 unidades representadas.\n\nDeliberações aprovadas por unanimidade:\n1. Revisão preventiva trimestral do portão eletrônico da garagem.\n2. Implantação do portal digital de gestão e prestação de contas do Condomínio Pedro I e II.\n\nNada mais havendo a tratar, encerrou-se a sessão às 20h40.',
        createdBy: 'Fábio Carbony',
      },
    ],
  };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAnnualBudgetComparison,
  calculateExpensesByCategory,
  calculateMonthlyFeeStats,
  calculateMonthSummary,
  canViewTicketPhoto,
  castVotePure,
  formatChargeTitle,
  generateAssemblyMinutesText,
  generateChargesBatch,
  generateJitsiRoomName,
  getJitsiMeetUrl,
  registerAttendancePure,
  resolveUserProfile,
  tallyAgendaVotes,
} from './condoLogic';
import { createInitialSeedState } from './seedData';

test('role and linked unit are decoupled and support multiple users per unit', () => {
  const seed = createInitialSeedState();

  const fabio = resolveUserProfile(
    'fabio.carbony@pedro1e2.com.br',
    'Fábio Carbony',
    seed.adminMembers,
    seed.units
  );
  assert.equal(fabio.role, 'sindico');
  assert.equal(fabio.unitId, null);

  // Unit 102-A has BOTH Proprietário and Inquilino simultaneously
  const roberto = resolveUserProfile(
    'roberto.alencar@email.com',
    'Roberto',
    seed.adminMembers,
    seed.units
  );
  const beatriz = resolveUserProfile(
    'beatriz.mendes@email.com',
    'Beatriz',
    seed.adminMembers,
    seed.units
  );
  assert.equal(roberto.unitId, '102-A');
  assert.equal(roberto.residentLink, 'Proprietário');
  assert.equal(beatriz.unitId, '102-A');
  assert.equal(beatriz.residentLink, 'Inquilino');

  // Unit 302-A has Proprietário (Poliana) and Morador (Lucas)
  const poliana = resolveUserProfile(
    'poliana.freesz@email.com',
    'Poliana P Freesz',
    seed.adminMembers,
    seed.units
  );
  const lucas = resolveUserProfile(
    'lucas.freesz@email.com',
    'Lucas Freesz',
    seed.adminMembers,
    seed.units
  );
  assert.equal(poliana.unitId, '302-A');
  assert.equal(lucas.unitId, '302-A');
  assert.equal(lucas.residentLink, 'Morador');
});

test('multi-type installment charge generator creates sequential monthly installments', () => {
  const seed = createInitialSeedState();
  const created = generateChargesBatch(
    seed.monthlyFees,
    {
      chargeType: 'Taxa extra',
      description: 'Pintura da Fachada',
      amountPerInstallment: 200,
      installments: 3,
      startMonth: '2026-12',
      dueDay: 15,
      targetUnitIds: ['102-A', '302-A'],
    },
    'test-series'
  );

  // 3 months * 2 units = 6 charges
  assert.equal(created.length, 6);
  assert.equal(created[0].month, '2026-12');
  assert.equal(created[0].installmentNumber, 1);
  assert.equal(created[0].installmentTotal, 3);
  assert.equal(
    formatChargeTitle(created[0]),
    'Taxa extra · Pintura da Fachada (1/3)'
  );
  assert.equal(created[2].month, '2027-01');
  assert.equal(created[2].installmentNumber, 2);
  assert.equal(created[4].month, '2027-02');
  assert.equal(created[4].dueDate, '2027-02-15');
});

test('annual budget comparison calculates planned vs actual and color tones accurately', () => {
  const seed = createInitialSeedState();
  const budget2026 = seed.annualBudgets.find((b) => b.year === 2026)!;
  const cmp = calculateAnnualBudgetComparison(
    budget2026,
    seed.monthlyFees,
    seed.transactions
  );

  assert.equal(cmp.year, 2026);
  const manut = cmp.expenseRows.find((r) => r.category === 'Manutenção')!;
  // Planned: 140 * 12 = 1680; Actual in 2026: 620 (Nov) + 1180 (Dec) = 1800 -> >100% -> red
  assert.equal(manut.annualPlanned, 1680);
  assert.equal(manut.actual, 1800);
  assert.equal(manut.tone, 'red');

  const agua = cmp.expenseRows.find((r) => r.category === 'Água')!;
  // Planned: 105 * 12 = 1260; Actual in 2026: 540 + 590 = 1130 (~89.7%) -> amber
  assert.equal(agua.tone, 'amber');

  const limpeza = cmp.expenseRows.find((r) => r.category === 'Limpeza')!;
  // Planned: 120 * 12 = 1440; Actual in 2026: 540 (~37.5%) -> green
  assert.equal(limpeza.tone, 'green');
});

test('strict 1-vote-per-unit rule blocks second user of same unit from voting twice or overwriting', () => {
  const seed = createInitialSeedState();
  const asm = seed.assemblies[0];
  const poliana = resolveUserProfile(
    'poliana.freesz@email.com',
    'Poliana P Freesz',
    seed.adminMembers,
    seed.units
  );
  const lucas = resolveUserProfile(
    'lucas.freesz@email.com',
    'Lucas Freesz',
    seed.adminMembers,
    seed.units
  );

  const firstAtt = registerAttendancePure(asm, poliana, '2026-12-10T20:00:00');
  assert.equal(firstAtt.added, true);

  // Poliana (302-A) votes A favor
  const vote1 = castVotePure(
    firstAtt.assembly,
    'ag-1',
    poliana,
    'a_favor',
    '2026-12-10T20:07:00'
  );
  assert.equal(vote1.ok, true);
  assert.equal(tallyAgendaVotes(vote1.assembly, 'ag-1').total, 3);

  // Lucas (ALSO 302-A) tries to vote Contra -> MUST BE BLOCKED!
  const vote2 = castVotePure(
    vote1.assembly,
    'ag-1',
    lucas,
    'contra',
    '2026-12-10T20:08:00'
  );
  assert.equal(vote2.ok, false);
  assert.ok(vote2.reason?.includes('302-A'));
  assert.equal(tallyAgendaVotes(vote2.assembly, 'ag-1').total, 3);
  assert.equal(tallyAgendaVotes(vote2.assembly, 'ag-1').contra, 0);

  // Jitsi room helpers and minutes generation
  const room = generateJitsiRoomName(2026);
  assert.match(room, /^CondominioPedroIeII-2026-[A-Z0-9]{4}$/);
  assert.equal(getJitsiMeetUrl(room), `https://meet.jit.si/${room}`);
  const minutes = generateAssemblyMinutesText(vote1.assembly, 'Ata encerrada.');
  assert.ok(minutes.includes('https://meet.jit.si/CondominioPedroIeII-2026-AGO7'));
});

test('financial summary and ticket photo privacy remain intact', () => {
  const seed = createInitialSeedState();
  const stats = calculateMonthlyFeeStats(seed.monthlyFees, '2026-12');
  assert.equal(stats.paidCount, 8);

  const summary = calculateMonthSummary(
    seed.openingBalance,
    seed.monthlyFees,
    seed.transactions,
    '2026-12'
  );
  assert.equal(Math.round(summary.monthIncome * 100), 461540);
  assert.equal(Math.round(summary.monthExpenses * 100), 455000);
  const exp = calculateExpensesByCategory(seed.transactions, '2026-12');
  assert.equal(
    Math.round(exp.reduce((s, x) => s + x.amount, 0) * 100),
    455000
  );

  const poliana = resolveUserProfile(
    'poliana.freesz@email.com',
    'Poliana',
    seed.adminMembers,
    seed.units
  );
  const other = resolveUserProfile(
    'marcelo.silveira@email.com',
    'Marcelo',
    seed.adminMembers,
    seed.units
  );
  assert.equal(canViewTicketPhoto(poliana, seed.tickets[0]), true);
  assert.equal(canViewTicketPhoto(other, seed.tickets[0]), false);
});

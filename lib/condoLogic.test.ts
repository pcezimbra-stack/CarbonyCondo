import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateExpensesByCategory,
  calculateMonthlyFeeStats,
  calculateMonthSummary,
  canViewTicketPhoto,
  castVotePure,
  generateAssemblyMinutesText,
  generateMissingMonthlyFees,
  registerAttendancePure,
  resolveUserProfile,
  shiftMonthKey,
  tallyAgendaVotes,
} from './condoLogic';
import { createInitialSeedState } from './seedData';

test('role and linked unit are completely decoupled', () => {
  const seed = createInitialSeedState();

  // Fábio Carbony: Síndico, NO linked unit
  const fabio = resolveUserProfile(
    'fabio.carbony@pedro1e2.com.br',
    'Fábio Carbony',
    seed.adminMembers,
    seed.units
  );
  assert.equal(fabio.role, 'sindico');
  assert.equal(fabio.unitId, null);
  assert.equal(fabio.unitNumber, null);

  // Suporte Técnico: Suporte, linked to 302-B
  const suporte = resolveUserProfile(
    'suporte@pedro1e2.com.br',
    'Suporte Técnico',
    seed.adminMembers,
    seed.units
  );
  assert.equal(suporte.role, 'suporte');
  assert.equal(suporte.unitId, '302-B');
  assert.equal(suporte.unitNumber, '302-B');

  // Poliana P Freesz: Moradora, linked to 302-A
  const poliana = resolveUserProfile(
    'poliana.freesz@email.com',
    'Poliana P Freesz',
    seed.adminMembers,
    seed.units
  );
  assert.equal(poliana.role, 'morador');
  assert.equal(poliana.unitId, '302-A');
  assert.equal(poliana.residentLink, 'Proprietário');

  // Unlinked resident
  const guest = resolveUserProfile(
    'novo@email.com',
    'Visitante',
    seed.adminMembers,
    seed.units
  );
  assert.equal(guest.role, 'morador');
  assert.equal(guest.unitId, null);
});

test('financial summary and monthly fee stats are coherent', () => {
  const seed = createInitialSeedState();
  const stats = calculateMonthlyFeeStats(seed.monthlyFees, '2026-12');
  assert.equal(stats.total, 12);
  assert.equal(stats.paidCount, 8);
  assert.equal(stats.pendingCount, 2);
  assert.equal(stats.overdueCount, 2);
  assert.equal(stats.paidAmount, 4400);

  const summary = calculateMonthSummary(
    seed.openingBalance,
    seed.monthlyFees,
    seed.transactions,
    '2026-12'
  );
  // Dec income: 8 * 550 (4400) + CDB 215.40 = 4615.40
  assert.equal(Math.round(summary.monthIncome * 100), 461540);
  // Dec paid expenses: 845.50 + 1180 + 1650 + 590 + 284.50 = 4550.00
  assert.equal(Math.round(summary.monthExpenses * 100), 455000);
  assert.equal(Math.round(summary.monthResult * 100), 6540);
  assert.ok(summary.cashBalance > seed.openingBalance);

  const expensesByCat = calculateExpensesByCategory(
    seed.transactions,
    '2026-12'
  );
  const sumCats = expensesByCat.reduce((acc, item) => acc + item.amount, 0);
  assert.equal(Math.round(sumCats * 100), 455000);
});

test('generateMissingMonthlyFees creates fees only for units without one in that month', () => {
  const seed = createInitialSeedState();
  // Already has all 12 for 2026-12
  const noneCreated = generateMissingMonthlyFees(
    seed.units,
    seed.monthlyFees,
    '2026-12',
    550,
    '2026-12-10'
  );
  assert.equal(noneCreated.length, 0);

  // Next month 2027-01 has none -> generates 12
  const janCreated = generateMissingMonthlyFees(
    seed.units,
    seed.monthlyFees,
    '2027-01',
    580,
    '2027-01-10'
  );
  assert.equal(janCreated.length, 12);
  assert.equal(janCreated[0].amount, 580);
  assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
});

test('ticket photo privacy restricts photos to admins and author only', () => {
  const seed = createInitialSeedState();
  const ticket = seed.tickets[0]; // authored by Poliana
  const fabio = resolveUserProfile(
    'fabio.carbony@pedro1e2.com.br',
    'Fábio',
    seed.adminMembers,
    seed.units
  );
  const poliana = resolveUserProfile(
    'poliana.freesz@email.com',
    'Poliana',
    seed.adminMembers,
    seed.units
  );
  const otherResident = resolveUserProfile(
    'marcelo.silveira@email.com',
    'Marcelo',
    seed.adminMembers,
    seed.units
  );

  assert.equal(canViewTicketPhoto(fabio, ticket), true);
  assert.equal(canViewTicketPhoto(poliana, ticket), true);
  assert.equal(canViewTicketPhoto(otherResident, ticket), false);
});

test('assembly attendance prevents duplicates and enforces 1 vote per unit', () => {
  const seed = createInitialSeedState();
  const asm = seed.assemblies[0];
  const poliana = resolveUserProfile(
    'poliana.freesz@email.com',
    'Poliana P Freesz',
    seed.adminMembers,
    seed.units
  );
  const fabio = resolveUserProfile(
    'fabio.carbony@pedro1e2.com.br',
    'Fábio Carbony',
    seed.adminMembers,
    seed.units
  );

  const firstAtt = registerAttendancePure(asm, poliana, '2026-12-10T20:00:00');
  assert.equal(firstAtt.added, true);
  assert.equal(firstAtt.assembly.attendances.length, asm.attendances.length + 1);

  const dupAtt = registerAttendancePure(
    firstAtt.assembly,
    poliana,
    '2026-12-10T20:05:00'
  );
  assert.equal(dupAtt.added, false);

  // Unlinked Síndico cannot vote
  const fabioVote = castVotePure(
    firstAtt.assembly,
    'ag-1',
    fabio,
    'a_favor',
    '2026-12-10T20:06:00'
  );
  assert.equal(fabioVote.ok, false);

  // Poliana (302-A) votes once, then changes vote -> still 1 vote for 302-A
  const vote1 = castVotePure(
    firstAtt.assembly,
    'ag-1',
    poliana,
    'a_favor',
    '2026-12-10T20:07:00'
  );
  assert.equal(vote1.ok, true);
  const tally1 = tallyAgendaVotes(vote1.assembly, 'ag-1');
  assert.equal(tally1.total, 3);
  assert.equal(tally1.aFavor, 3);

  const vote2 = castVotePure(
    vote1.assembly,
    'ag-1',
    poliana,
    'contra',
    '2026-12-10T20:08:00'
  );
  assert.equal(vote2.ok, true);
  const tally2 = tallyAgendaVotes(vote2.assembly, 'ag-1');
  assert.equal(tally2.total, 3);
  assert.equal(tally2.contra, 1);

  const minutes = generateAssemblyMinutesText(vote2.assembly, 'Encerrada sem ressalvas.');
  assert.ok(minutes.includes('Poliana P Freesz'));
  assert.ok(minutes.includes('Encerrada sem ressalvas.'));
});

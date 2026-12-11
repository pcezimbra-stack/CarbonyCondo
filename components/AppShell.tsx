'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, CheckCircle2, Menu } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type {
  AdminMember,
  Assembly,
  CondoDocument,
  CondoState,
  MonthlyFee,
  NavSection,
  Notice,
  StoredFile,
  Ticket,
  TicketStatus,
  Transaction,
  Unit,
} from '../types/condo';
import { canManageCondo, resolveUserProfile } from '../lib/condoLogic';
import {
  createInitialSeedState,
  DEFAULT_ACTIVE_MONTH,
  TEST_USERS,
} from '../lib/seedData';
import { dataService } from '../services/dataService';
import { Sidebar } from './Sidebar';
import { LoginScreen } from './LoginScreen';
import { NewTransactionModal } from './NewTransactionModal';
import { FilePreviewModal, type PreviewTarget } from './FilePreviewModal';
import { DashboardView } from './views/DashboardView';
import { UnitsView } from './views/UnitsView';
import { FinanceView } from './views/FinanceView';
import { ReportsView } from './views/ReportsView';
import { NoticesView } from './views/NoticesView';
import { TicketsView } from './views/TicketsView';
import { AssemblyView } from './views/AssemblyView';
import { DocumentsView } from './views/DocumentsView';
import { ProfileView } from './views/ProfileView';

export function AppShell() {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<CondoState>(() => createInitialSeedState());
  const [sessionEmail, setSessionEmail] = useState<string | null>(
    TEST_USERS[0].email
  );
  const [sessionFallbackName, setSessionFallbackName] = useState<string>(
    TEST_USERS[0].name
  );
  const [activeSection, setActiveSection] = useState<NavSection>('painel');
  const [activeMonth, setActiveMonth] = useState<string>(DEFAULT_ACTIVE_MONTH);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newTxModalOpen, setNewTxModalOpen] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const [deepLinkUnitId, setDeepLinkUnitId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Hydrate from localStorage on client mount
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const loaded = dataService.loadState();
      setState(loaded);

      const params = new URLSearchParams(window.location.search);
      if (params.get('login') === '1') {
        setSessionEmail(null);
      } else if (params.get('autostart') === '1') {
        setSessionEmail(TEST_USERS[0].email);
        setSessionFallbackName(TEST_USERS[0].name);
      } else {
        const savedEmail = dataService.loadSessionEmail();
        if (savedEmail === '__LOGGED_OUT__') {
          setSessionEmail(null);
        } else if (savedEmail) {
          const reg = loaded.registeredUsers.find(
            (u) => u.email.toLowerCase() === savedEmail.toLowerCase()
          );
          setSessionEmail(savedEmail);
          setSessionFallbackName(reg?.name || savedEmail.split('@')[0]);
        } else {
          setSessionEmail(TEST_USERS[0].email);
          setSessionFallbackName(TEST_USERS[0].name);
        }
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateState = useCallback(
    (updater: (prev: CondoState) => CondoState) => {
      setState((prev) => {
        const next = updater(prev);
        dataService.saveState(next);
        return next;
      });
    },
    []
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const currentUser = useMemo(() => {
    if (!sessionEmail) return null;
    const reg = state.registeredUsers.find(
      (u) => u.email.toLowerCase() === sessionEmail.toLowerCase()
    );
    return resolveUserProfile(
      sessionEmail,
      reg?.name || sessionFallbackName,
      state.adminMembers,
      state.units
    );
  }, [sessionEmail, sessionFallbackName, state.adminMembers, state.units, state.registeredUsers]);

  const effectiveSection: NavSection =
    currentUser &&
    !canManageCondo(currentUser.role) &&
    activeSection === 'financeiro'
      ? 'painel'
      : activeSection;

  const handleLoginEmail = (email: string, name?: string) => {
    const normalized = email.trim().toLowerCase();
    setSessionEmail(normalized);
    if (name) setSessionFallbackName(name);
    dataService.saveSessionEmail(normalized);
    setActiveSection('painel');
  };

  const handleRegister = (name: string, email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    updateState((prev) => {
      const exists = prev.registeredUsers.some(
        (u) => u.email.toLowerCase() === normalized
      );
      if (exists) return prev;
      return {
        ...prev,
        registeredUsers: [
          ...prev.registeredUsers,
          { id: `reg-${Date.now()}`, name, email: normalized, password },
        ],
      };
    });
    setSessionFallbackName(name);
    setSessionEmail(normalized);
    dataService.saveSessionEmail(normalized);
    setActiveSection('painel');
    showToast(`Bem-vindo(a), ${name}! Sua conta foi criada.`);
  };

  const handleLogout = () => {
    setSessionEmail(null);
    dataService.saveSessionEmail(null);
  };

  const handleSwitchTestUser = (email: string, name: string) => {
    setSessionEmail(email);
    setSessionFallbackName(name);
    dataService.saveSessionEmail(email);
    showToast(`Perfil alternado para ${name}.`);
  };

  // Domain mutation handlers
  const handleSaveTransaction = (tx: Omit<Transaction, 'id'>) => {
    updateState((prev) => ({
      ...prev,
      transactions: [{ ...tx, id: `tx-${Date.now()}` }, ...prev.transactions],
    }));
    showToast('Lançamento salvo no livro caixa.');
  };

  const handleDeleteTransaction = (txId: string) => {
    updateState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== txId),
    }));
    showToast('Lançamento excluído.');
  };

  const handleToggleTransactionStatus = (txId: string) => {
    updateState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === txId
          ? {
              ...t,
              status: t.status === 'efetivado' ? 'em_aberto' : 'efetivado',
            }
          : t
      ),
    }));
  };

  const handleGenerateFees = (fees: MonthlyFee[]) => {
    updateState((prev) => ({
      ...prev,
      monthlyFees: [...prev.monthlyFees, ...fees],
    }));
  };

  const handleToggleFeeStatus = (feeId: string) => {
    updateState((prev) => ({
      ...prev,
      monthlyFees: prev.monthlyFees.map((f) => {
        if (f.id !== feeId) return f;
        if (f.status === 'pago') {
          return { ...f, status: 'pendente', paidAt: undefined };
        }
        return {
          ...f,
          status: 'pago',
          paidAt: new Date().toISOString().slice(0, 10),
        };
      }),
    }));
    showToast('Situação da cobrança atualizada.');
  };

  const handleUploadFeeReceipt = (feeId: string, file: StoredFile) => {
    updateState((prev) => ({
      ...prev,
      monthlyFees: prev.monthlyFees.map((f) =>
        f.id === feeId ? { ...f, receipt: file } : f
      ),
    }));
  };

  const handleUpdateBudgetItem = (
    year: number,
    itemId: string,
    monthlyPlanned: number
  ) => {
    updateState((prev) => ({
      ...prev,
      annualBudgets: prev.annualBudgets.map((budget) =>
        budget.year !== year
          ? budget
          : {
              ...budget,
              items: budget.items.map((item) =>
                item.id === itemId ? { ...item, monthlyPlanned } : item
              ),
            }
      ),
    }));
  };

  const handleUpdateUnit = (updated: Unit) => {
    updateState((prev) => ({
      ...prev,
      units: prev.units.map((u) => (u.id === updated.id ? updated : u)),
    }));
  };

  const handleUpdateUnitContact = (
    unitId: string,
    residentId: string,
    contact: { whatsapp: string; contactEmail: string }
  ) => {
    updateState((prev) => ({
      ...prev,
      units: prev.units.map((u) =>
        u.id === unitId
          ? {
              ...u,
              residents: (u.residents || []).map((r) =>
                r.id === residentId
                  ? {
                      ...r,
                      whatsapp: contact.whatsapp,
                      contactEmail: contact.contactEmail,
                    }
                  : r
              ),
            }
          : u
      ),
    }));
  };

  const handleCreateNotice = (
    payload: Omit<
      Notice,
      'id' | 'createdAt' | 'authorName' | 'authorEmail' | 'readByEmails'
    >
  ) => {
    if (!currentUser) return;
    const notice: Notice = {
      ...payload,
      id: `not-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
      authorName: currentUser.name,
      authorEmail: currentUser.email,
      readByEmails: [currentUser.email],
    };
    updateState((prev) => ({
      ...prev,
      notices: [notice, ...prev.notices],
    }));
    showToast('Aviso publicado no mural.');
  };

  const handleUpdateNotice = (updated: Notice) => {
    updateState((prev) => ({
      ...prev,
      notices: prev.notices.map((n) => (n.id === updated.id ? updated : n)),
    }));
    showToast('Aviso atualizado.');
  };

  const handleDeleteNotice = (noticeId: string) => {
    updateState((prev) => ({
      ...prev,
      notices: prev.notices.filter((n) => n.id !== noticeId),
    }));
    showToast('Aviso removido.');
  };

  const handleConfirmNoticeRead = (noticeId: string) => {
    if (!currentUser) return;
    updateState((prev) => ({
      ...prev,
      notices: prev.notices.map((n) => {
        if (n.id !== noticeId) return n;
        if (n.readByEmails.includes(currentUser.email)) return n;
        return {
          ...n,
          readByEmails: [...n.readByEmails, currentUser.email],
        };
      }),
    }));
    showToast('Leitura confirmada.');
  };

  const handleCreateTicket = (
    payload: Omit<
      Ticket,
      'id' | 'status' | 'authorName' | 'authorEmail' | 'createdAt' | 'month'
    >
  ) => {
    if (!currentUser) return;
    const today = new Date().toISOString().slice(0, 10);
    const ticket: Ticket = {
      ...payload,
      id: `tkt-${Date.now()}`,
      status: 'aberto',
      authorName: currentUser.name,
      authorEmail: currentUser.email,
      createdAt: today,
      month: today.slice(0, 7),
    };
    updateState((prev) => ({
      ...prev,
      tickets: [ticket, ...prev.tickets],
    }));
  };

  const handleUpdateTicket = (
    ticketId: string,
    updates: { status: TicketStatus; sindicoReply: string }
  ) => {
    updateState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: updates.status,
              sindicoReply: updates.sindicoReply || undefined,
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : t
      ),
    }));
  };

  const handleDeleteTicket = (ticketId: string) => {
    updateState((prev) => ({
      ...prev,
      tickets: prev.tickets.filter((t) => t.id !== ticketId),
    }));
    showToast('Chamado excluído.');
  };

  const handleCreateAssembly = (assembly: Assembly) => {
    updateState((prev) => ({
      ...prev,
      assemblies: [assembly, ...prev.assemblies],
    }));
  };

  const handleUpdateAssembly = (updated: Assembly) => {
    updateState((prev) => ({
      ...prev,
      assemblies: prev.assemblies.map((a) =>
        a.id === updated.id ? updated : a
      ),
    }));
  };

  const handleCreateDocument = (doc: Omit<CondoDocument, 'id'>) => {
    updateState((prev) => ({
      ...prev,
      documents: [{ ...doc, id: `doc-${Date.now()}` }, ...prev.documents],
    }));
  };

  const handleDeleteDocument = (docId: string) => {
    updateState((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== docId),
    }));
    showToast('Documento removido.');
  };

  const handleAddAdminMember = (
    member: Omit<AdminMember, 'id' | 'createdAt'>
  ) => {
    updateState((prev) => ({
      ...prev,
      adminMembers: [
        ...prev.adminMembers,
        {
          ...member,
          id: `adm-${Date.now()}`,
          createdAt: new Date().toISOString().slice(0, 10),
        },
      ],
    }));
  };

  const handleUpdateAdminMember = (updated: AdminMember) => {
    updateState((prev) => ({
      ...prev,
      adminMembers: prev.adminMembers.map((m) =>
        m.id === updated.id ? updated : m
      ),
    }));
  };

  const handleRemoveAdminMember = (memberId: string) => {
    updateState((prev) => ({
      ...prev,
      adminMembers: prev.adminMembers.filter((m) => m.id !== memberId),
    }));
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="flex items-center gap-3 text-[#0F233A]">
          <span className="w-9 h-9 rounded-full bg-[#0F233A] text-white flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </span>
          <span className="font-serif text-lg font-semibold">
            Condomínio Pedro I e II
          </span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        onLoginEmail={handleLoginEmail}
        onRegister={handleRegister}
      />
    );
  }

  const openTicketsCount = state.tickets.filter(
    (t) => t.status !== 'resolvido'
  ).length;
  const unreadNoticesCount = state.notices.filter(
    (n) => !n.readByEmails.includes(currentUser.email)
  ).length;

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111827]">
      <Sidebar
        user={currentUser}
        activeSection={effectiveSection}
        onSelectSection={setActiveSection}
        onSwitchTestUser={handleSwitchTestUser}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        openTicketsCount={openTicketsCount}
        unreadNoticesCount={unreadNoticesCount}
      />

      {/* Mobile Compact Header (< 10% viewport height) */}
      <header className="lg:hidden sticky top-0 z-20 bg-white border-b border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Abrir menu lateral"
          className="p-2 -ml-1 rounded-xl text-[#0F233A] hover:bg-slate-100"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-full bg-[#0F233A] text-white flex items-center justify-center">
            <Building2 className="w-3.5 h-3.5" />
          </span>
          <span className="font-serif text-base font-semibold text-[#0F233A] whitespace-nowrap">
            Pedro I e II
          </span>
        </div>

        <button
          type="button"
          onClick={() => setActiveSection('perfil')}
          aria-label="Abrir meu perfil"
          className="text-xs font-semibold text-[#0F233A] px-2.5 py-1.5 rounded-lg bg-slate-100 whitespace-nowrap"
        >
          {currentUser.name.split(' ')[0]}
        </button>
      </header>

      {/* Main Content Area */}
      <main className="lg:pl-[264px] min-h-screen print-expand">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-9 print-expand">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${effectiveSection}-${currentUser.email}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {effectiveSection === 'painel' && (
                <DashboardView
                  state={state}
                  user={currentUser}
                  activeMonth={activeMonth}
                  onNavigate={setActiveSection}
                  onOpenNewTransaction={() => setNewTxModalOpen(true)}
                  onConfirmNoticeRead={handleConfirmNoticeRead}
                  onUploadFeeReceipt={handleUploadFeeReceipt}
                  onOpenPreview={setPreviewTarget}
                  onOpenUnitSummary={(unitId) => {
                    setDeepLinkUnitId(unitId);
                    setActiveSection('unidades');
                  }}
                  onToast={showToast}
                />
              )}

              {effectiveSection === 'unidades' && (
                <UnitsView
                  state={state}
                  user={currentUser}
                  activeMonth={activeMonth}
                  initialSummaryUnitId={deepLinkUnitId}
                  onClearInitialSummary={() => setDeepLinkUnitId(null)}
                  onUpdateUnit={handleUpdateUnit}
                  onUploadFeeReceipt={handleUploadFeeReceipt}
                  onOpenPreview={setPreviewTarget}
                  onToast={showToast}
                />
              )}

              {effectiveSection === 'financeiro' &&
                canManageCondo(currentUser.role) && (
                  <FinanceView
                    state={state}
                    activeMonth={activeMonth}
                    onChangeMonth={setActiveMonth}
                    onOpenNewTransaction={() => setNewTxModalOpen(true)}
                    onGenerateFees={handleGenerateFees}
                    onToggleFeeStatus={handleToggleFeeStatus}
                    onDeleteTransaction={handleDeleteTransaction}
                    onToggleTransactionStatus={handleToggleTransactionStatus}
                    onUpdateBudgetItem={handleUpdateBudgetItem}
                    onOpenPreview={setPreviewTarget}
                    onOpenPrintableSummary={() => {
                      setActiveSection('prestacao');
                      showToast(
                        'Prestação de Contas aberta — clique em "Imprimir" para salvar em PDF.'
                      );
                    }}
                    onToast={showToast}
                  />
                )}

              {effectiveSection === 'prestacao' && (
                <ReportsView
                  state={state}
                  activeMonth={activeMonth}
                  onChangeMonth={setActiveMonth}
                />
              )}

              {effectiveSection === 'avisos' && (
                <NoticesView
                  state={state}
                  user={currentUser}
                  onCreateNotice={handleCreateNotice}
                  onUpdateNotice={handleUpdateNotice}
                  onDeleteNotice={handleDeleteNotice}
                  onConfirmRead={handleConfirmNoticeRead}
                />
              )}

              {effectiveSection === 'chamados' && (
                <TicketsView
                  state={state}
                  user={currentUser}
                  onCreateTicket={handleCreateTicket}
                  onUpdateTicket={handleUpdateTicket}
                  onDeleteTicket={handleDeleteTicket}
                  onOpenPreview={setPreviewTarget}
                  onToast={showToast}
                />
              )}

              {effectiveSection === 'assembleia' && (
                <AssemblyView
                  state={state}
                  user={currentUser}
                  onCreateAssembly={handleCreateAssembly}
                  onUpdateAssembly={handleUpdateAssembly}
                  onPublishDocument={handleCreateDocument}
                  onToast={showToast}
                />
              )}

              {effectiveSection === 'documentos' && (
                <DocumentsView
                  state={state}
                  user={currentUser}
                  onCreateDocument={handleCreateDocument}
                  onDeleteDocument={handleDeleteDocument}
                  onOpenPreview={setPreviewTarget}
                  onToast={showToast}
                />
              )}

              {effectiveSection === 'perfil' && (
                <ProfileView
                  state={state}
                  user={currentUser}
                  onUpdateUnitContact={handleUpdateUnitContact}
                  onAddAdminMember={handleAddAdminMember}
                  onUpdateAdminMember={handleUpdateAdminMember}
                  onRemoveAdminMember={handleRemoveAdminMember}
                  onToast={showToast}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Shared New Transaction Modal */}
      {newTxModalOpen && (
        <NewTransactionModal
          open
          onClose={() => setNewTxModalOpen(false)}
          defaultMonth={activeMonth}
          units={state.units}
          onSave={handleSaveTransaction}
        />
      )}

      {/* Shared In-App File & Document Preview Modal */}
      <FilePreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />

      {/* Subtle Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#0F233A] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm no-print"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

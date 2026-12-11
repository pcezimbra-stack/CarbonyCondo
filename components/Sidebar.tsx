'use client';

import React from 'react';
import {
  Bell,
  Building2,
  FileBarChart2,
  FolderOpen,
  Home,
  LayoutDashboard,
  LogOut,
  UserCircle,
  Users,
  Video,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import type { NavSection, SessionUser } from '../types/condo';
import { canManageCondo, getInitials, getRoleLabel } from '../lib/condoLogic';
import { TEST_USERS } from '../lib/seedData';

interface SidebarProps {
  user: SessionUser;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onSwitchTestUser: (email: string, name: string) => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  openTicketsCount: number;
  unreadNoticesCount: number;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  badgeCount?: number;
}

export function Sidebar({
  user,
  activeSection,
  onSelectSection,
  onSwitchTestUser,
  onLogout,
  mobileOpen,
  onCloseMobile,
  openTicketsCount,
  unreadNoticesCount,
}: SidebarProps) {
  const isAdmin = canManageCondo(user.role);

  const allNavItems: NavItem[] = [
    { id: 'painel', label: 'Painel', icon: LayoutDashboard },
    { id: 'unidades', label: isAdmin ? 'Unidades' : 'Minha Unidade', icon: Home },
    { id: 'financeiro', label: 'Financeiro', icon: Wallet, adminOnly: true },
    { id: 'prestacao', label: 'Prestação de Contas', icon: FileBarChart2 },
    {
      id: 'avisos',
      label: 'Avisos',
      icon: Bell,
      badgeCount: unreadNoticesCount > 0 ? unreadNoticesCount : undefined,
    },
    {
      id: 'chamados',
      label: 'Chamados',
      icon: Wrench,
      badgeCount: isAdmin && openTicketsCount > 0 ? openTicketsCount : undefined,
    },
    { id: 'assembleia', label: 'Assembleia Online', icon: Video },
    { id: 'documentos', label: 'Documentos', icon: FolderOpen },
    { id: 'perfil', label: 'Meu Perfil', icon: UserCircle },
  ];

  const navItems = allNavItems.filter((item) => !item.adminOnly || isAdmin);

  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E5E7EB]">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-[#E5E7EB]">
        <button
          type="button"
          onClick={() => handleNavClick('painel')}
          className="flex items-center gap-3 text-left group"
        >
          <span className="w-10 h-10 rounded-full bg-[#0F233A] text-white flex items-center justify-center shrink-0 transition-transform group-hover:scale-[1.03]">
            <Building2 className="w-5 h-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-lg font-semibold text-[#0F233A] tracking-tight">
              Pedro I e II
            </span>
            <span className="text-[10px] font-semibold tracking-[0.18em] text-slate-400 mt-1">
              CONDOMÍNIO
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fechar menu lateral"
          className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-[#0F233A] hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Navegação principal"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#0F233A] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F233A]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-white' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badgeCount !== undefined && (
                <span
                  className={`text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer: Discreet Test Profile Switcher + Logged-in user */}
      <div className="px-3 py-3.5 border-t border-[#E5E7EB] bg-[#F8F9FA]/70 space-y-2.5">
        {/* Discreet Stage 1 Test User Switcher */}
        <div className="px-1">
          <label
            htmlFor="test-user-switcher"
            className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 mb-1"
          >
            <Users className="w-3.5 h-3.5" />
            Alternar perfil de teste
          </label>
          <select
            id="test-user-switcher"
            value={
              TEST_USERS.some((u) => u.email === user.email)
                ? user.email
                : '__custom__'
            }
            onChange={(e) => {
              const found = TEST_USERS.find((u) => u.email === e.target.value);
              if (found) {
                onSwitchTestUser(found.email, found.name);
              }
            }}
            className="w-full text-xs text-slate-700 bg-white border border-[#E5E7EB] rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          >
            {!TEST_USERS.some((u) => u.email === user.email) && (
              <option value="__custom__">{user.name} (Atual)</option>
            )}
            <option value="fabio.carbony@pedro1e2.com.br">
              Fábio Carbony · Síndico
            </option>
            <option value="suporte@pedro1e2.com.br">
              Suporte Técnico · 302-B
            </option>
            <option value="poliana.freesz@email.com">
              Poliana P Freesz · 302-A
            </option>
          </select>
        </div>

        {/* Logged-in User Card */}
        <div className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl bg-white border border-[#E5E7EB]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#0F233A] text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111827] truncate">
                {user.name}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {getRoleLabel(user.role)}
                {user.unitNumber ? ` · ${user.unitNumber}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Sair da conta"
            aria-label="Sair da conta"
            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[264px] z-30 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex no-print">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#0F233A]/45 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

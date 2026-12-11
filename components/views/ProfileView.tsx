'use client';

import React, { useState } from 'react';
import { Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type {
  AdminMember,
  CondoState,
  SessionUser,
  UnitResident,
} from '../../types/condo';
import {
  canManageCondo,
  getInitials,
  getRoleLabel,
} from '../../lib/condoLogic';
import { Modal } from '../Modal';
import { StatusBadge } from '../StatusBadge';

interface ProfileViewProps {
  state: CondoState;
  user: SessionUser;
  onUpdateUnitContact: (
    unitId: string,
    residentId: string,
    contact: { whatsapp: string; contactEmail: string }
  ) => void;
  onAddAdminMember: (member: Omit<AdminMember, 'id' | 'createdAt'>) => void;
  onUpdateAdminMember: (member: AdminMember) => void;
  onRemoveAdminMember: (memberId: string) => void;
  onToast: (message: string) => void;
}

export function ProfileView({
  state,
  user,
  onUpdateUnitContact,
  onAddAdminMember,
  onUpdateAdminMember,
  onRemoveAdminMember,
  onToast,
}: ProfileViewProps) {
  const isAdmin = canManageCondo(user.role);
  const linkedUnit = user.unitId
    ? state.units.find((u) => u.id === user.unitId) || null
    : null;
  const linkedResident = linkedUnit
    ? linkedUnit.residents.find(
        (r) =>
          (user.residentId && r.id === user.residentId) ||
          r.accessEmail.toLowerCase() === user.email.toLowerCase()
      ) || null
    : null;

  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminMember | null>(null);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium text-slate-500">
          Conta e Permissões · Condomínio Pedro I e II
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F233A] mt-1">
          Meu Perfil e Gestão de Acessos
        </h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Account Data Card */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#0F233A] text-white font-serif text-xl font-semibold flex items-center justify-center shrink-0">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-xl font-semibold text-[#0F233A] truncate">
                {user.name}
              </h2>
              <div className="mt-1">
                <StatusBadge
                  tone={
                    user.role === 'suporte'
                      ? 'navy'
                      : user.role === 'sindico'
                        ? 'green'
                        : 'slate'
                  }
                >
                  {getRoleLabel(user.role)}
                </StatusBadge>
              </div>
            </div>
          </div>

          <dl className="divide-y divide-[#E5E7EB] text-sm">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">E-mail de acesso</dt>
              <dd className="font-medium text-[#111827] truncate">
                {user.email}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Cargo (Role)</dt>
              <dd className="font-medium text-[#111827]">
                {getRoleLabel(user.role)}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Unidade vinculada</dt>
              <dd className="font-medium text-[#111827]">
                {linkedUnit ? `Unidade ${linkedUnit.number}` : 'Nenhuma unidade'}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Vínculo com a unidade</dt>
              <dd className="font-medium text-[#111827]">
                {linkedResident ? linkedResident.link : user.residentLink || '—'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Dados de contato */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-5">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#0F233A]">
              Dados de contato
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mantém seu cadastro atualizado na ficha da unidade.
            </p>
          </div>

          {linkedUnit && linkedResident ? (
            <UnitContactForm
              key={`${linkedUnit.id}-${linkedResident.id}-${linkedResident.whatsapp}-${linkedResident.contactEmail}`}
              unitNumber={linkedUnit.number}
              resident={linkedResident}
              onSave={(contact) => {
                onUpdateUnitContact(linkedUnit.id, linkedResident.id, contact);
                onToast('Dados de contato atualizados com sucesso.');
              }}
            />
          ) : (
            <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] p-5 space-y-2">
              <p className="text-sm font-semibold text-[#0F233A]">
                Conta sem unidade vinculada
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                Seu e-mail de acesso (
                <span className="font-medium text-[#111827]">{user.email}</span>
                ) não está vinculado a nenhuma unidade residencial. Caso você
                seja morador ou proprietário, peça ao síndico para cadastrar seu
                e-mail no campo &ldquo;E-mail de acesso ao app&rdquo; da sua
                unidade.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Equipe Administrativa (Síndico & Suporte only) */}
      {isAdmin && (
        <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#0F233A] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0F233A]" />
                Equipe Administrativa
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Gerencie e-mails com permissão de Síndico ou Suporte Técnico,
                independentemente de estarem vinculados a uma unidade.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingAdmin(null);
                setAdminModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Adicionar administrador
            </button>
          </div>

          <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-xl overflow-hidden">
            {state.adminMembers.map((member) => {
              const memberUnit = state.units.find((u) =>
                (u.residents || []).some(
                  (r) =>
                    r.accessEmail.toLowerCase() === member.email.toLowerCase()
                )
              );
              const isSelf =
                member.email.toLowerCase() === user.email.toLowerCase();

              return (
                <div
                  key={member.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#0F233A]/10 text-[#0F233A] text-xs font-semibold flex items-center justify-center shrink-0">
                      {getInitials(member.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#111827]">
                          {member.name}
                        </p>
                        <StatusBadge
                          tone={member.role === 'suporte' ? 'navy' : 'green'}
                        >
                          {getRoleLabel(member.role)}
                        </StatusBadge>
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {member.email} ·{' '}
                        {memberUnit
                          ? `Vinculado à Unidade ${memberUnit.number}`
                          : 'Sem unidade vinculada'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAdmin(member);
                        setAdminModalOpen(true);
                      }}
                      aria-label={`Editar administrador ${member.name}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-[#0F233A] hover:bg-slate-100 transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isSelf || state.adminMembers.length <= 1}
                      onClick={() => {
                        onRemoveAdminMember(member.id);
                        onToast(`${member.name} removido da equipe administrativa.`);
                      }}
                      aria-label={`Remover administrador ${member.name}`}
                      title={
                        isSelf
                          ? 'Você não pode remover sua própria permissão ativa'
                          : 'Remover permissão'
                      }
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Modal: Adicionar / Editar Administrador */}
      {adminModalOpen && (
        <AdminMemberModal
          open
          editingMember={editingAdmin}
          existingEmails={state.adminMembers.map((m) => m.email.toLowerCase())}
          onClose={() => {
            setAdminModalOpen(false);
            setEditingAdmin(null);
          }}
          onSave={(payload) => {
            if (editingAdmin) {
              onUpdateAdminMember({ ...editingAdmin, ...payload });
              onToast(`Permissões de ${payload.name} atualizadas.`);
            } else {
              onAddAdminMember(payload);
              onToast(`${payload.name} adicionado à equipe administrativa.`);
            }
            setAdminModalOpen(false);
            setEditingAdmin(null);
          }}
        />
      )}
    </div>
  );
}

interface UnitContactFormProps {
  unitNumber: string;
  resident: UnitResident;
  onSave: (contact: { whatsapp: string; contactEmail: string }) => void;
}

function UnitContactForm({
  unitNumber,
  resident,
  onSave,
}: UnitContactFormProps) {
  const [whatsapp, setWhatsapp] = useState(resident.whatsapp);
  const [contactEmail, setContactEmail] = useState(resident.contactEmail);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      whatsapp: whatsapp.trim(),
      contactEmail: contactEmail.trim().toLowerCase(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="prof-whatsapp"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            WhatsApp
          </label>
          <input
            id="prof-whatsapp"
            type="text"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="(27) 99999-0000"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          />
        </div>

        <div>
          <label
            htmlFor="prof-contact-email"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            E-mail de contato
          </label>
          <input
            id="prof-contact-email"
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="contato@email.com"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <p className="text-xs text-slate-400">
          Alterações refletem diretamente no seu cadastro da Unidade{' '}
          {unitNumber}.
        </p>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          Salvar contato
        </button>
      </div>
    </form>
  );
}

interface AdminMemberModalProps {
  open: boolean;
  editingMember: AdminMember | null;
  existingEmails: string[];
  onClose: () => void;
  onSave: (payload: {
    name: string;
    email: string;
    role: 'suporte' | 'sindico';
  }) => void;
}

function AdminMemberModal({
  open,
  editingMember,
  existingEmails,
  onClose,
  onSave,
}: AdminMemberModalProps) {
  const [name, setName] = useState(editingMember?.name || '');
  const [email, setEmail] = useState(editingMember?.email || '');
  const [role, setRole] = useState<'suporte' | 'sindico'>(
    editingMember?.role || 'sindico'
  );
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normEmail = email.trim().toLowerCase();
    if (!name.trim()) {
      setError('Informe o nome completo.');
      return;
    }
    if (!normEmail || !normEmail.includes('@')) {
      setError('Informe um e-mail válido.');
      return;
    }
    const isDuplicate =
      existingEmails.includes(normEmail) &&
      editingMember?.email.toLowerCase() !== normEmail;
    if (isDuplicate) {
      setError('Este e-mail já está cadastrado na equipe administrativa.');
      return;
    }

    onSave({ name: name.trim(), email: normEmail, role });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingMember ? 'Editar administrador' : 'Adicionar administrador'
      }
      subtitle="Defina o cargo administrativo independentemente do vínculo residencial."
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#0F233A]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="admin-member-form"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0F233A] hover:bg-[#173454] rounded-xl"
          >
            Salvar
          </button>
        </>
      }
    >
      <form
        id="admin-member-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="adm-name"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Nome completo
          </label>
          <input
            id="adm-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Carlos Eduardo Mendes"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          />
        </div>

        <div>
          <label
            htmlFor="adm-email"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            E-mail de acesso
          </label>
          <input
            id="adm-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@pedro1e2.com.br"
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          />
        </div>

        <div>
          <label
            htmlFor="adm-role"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Permissão (Cargo)
          </label>
          <select
            id="adm-role"
            value={role}
            onChange={(e) => setRole(e.target.value as 'suporte' | 'sindico')}
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20"
          >
            <option value="sindico">Síndico / Administração</option>
            <option value="suporte">Suporte Técnico</option>
          </select>
        </div>

        {error && (
          <p role="alert" className="text-xs text-rose-700">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

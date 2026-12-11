'use client';

import React, { useState } from 'react';
import { Modal } from './Modal';
import type {
  ExpenseCategory,
  IncomeCategory,
  Transaction,
  TransactionStatus,
  TransactionType,
  Unit,
} from '../types/condo';
import { EXPENSE_CATEGORIES, getUnitPrimaryName } from '../lib/condoLogic';

const INCOME_CATEGORIES: IncomeCategory[] = [
  'Taxa condominial',
  'Fundo de reserva',
  'Taxa extra',
  'Rateio',
  'Multa / Juros',
  'Outros',
];

interface NewTransactionModalProps {
  open: boolean;
  onClose: () => void;
  defaultMonth: string;
  units: Unit[];
  onSave: (tx: Omit<Transaction, 'id'>) => void;
}

export function NewTransactionModal({
  open,
  onClose,
  defaultMonth,
  units,
  onSave,
}: NewTransactionModalProps) {
  const [type, setType] = useState<TransactionType>('despesa');
  const [category, setCategory] = useState<ExpenseCategory | IncomeCategory>(
    'Manutenção'
  );
  const [amountStr, setAmountStr] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(`${defaultMonth}-10`);
  const [status, setStatus] = useState<TransactionStatus>('efetivado');
  const [unitId, setUnitId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(nextType === 'despesa' ? 'Manutenção' : 'Taxa extra');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedAmount = Number(amountStr.replace(',', '.'));
    if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }
    if (!description.trim()) {
      setError('Informe a descrição do lançamento.');
      return;
    }
    if (!date) {
      setError('Selecione a data do lançamento.');
      return;
    }

    onSave({
      type,
      category,
      description: description.trim(),
      amount: Math.round(normalizedAmount * 100) / 100,
      date,
      month: date.slice(0, 7),
      status,
      unitId: unitId || undefined,
      notes: notes.trim() || undefined,
    });

    setAmountStr('');
    setDescription('');
    setUnitId('');
    setNotes('');
    onClose();
  };

  const categories = type === 'despesa' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Novo lançamento"
      subtitle="Registre uma receita ou despesa no livro caixa do condomínio."
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#0F233A] rounded-xl"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="new-transaction-form"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0F233A] hover:bg-[#173454] rounded-xl transition-colors"
          >
            Salvar lançamento
          </button>
        </>
      }
    >
      <form
        id="new-transaction-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        {/* Receita | Despesa Switch */}
        <div
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl"
          role="group"
          aria-label="Tipo de lançamento"
        >
          <button
            type="button"
            onClick={() => handleTypeChange('receita')}
            className={`py-2 text-sm font-semibold rounded-lg transition-colors ${
              type === 'receita'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-600 hover:text-[#0F233A]'
            }`}
          >
            Receita
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('despesa')}
            className={`py-2 text-sm font-semibold rounded-lg transition-colors ${
              type === 'despesa'
                ? 'bg-white text-rose-700 shadow-xs'
                : 'text-slate-600 hover:text-[#0F233A]'
            }`}
          >
            Despesa
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="tx-category"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Categoria
            </label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as ExpenseCategory | IncomeCategory)
              }
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tx-amount"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Valor (R$)
            </label>
            <input
              id="tx-amount"
              type="text"
              inputMode="decimal"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="0,00"
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="tx-description"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Descrição
          </label>
          <input
            id="tx-description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              type === 'despesa'
                ? 'Ex: Manutenção do interfone Bloco A'
                : 'Ex: Taxa de mudança — Unidade 201-B'
            }
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="tx-date"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Data
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
            />
          </div>

          <div>
            <label
              htmlFor="tx-status"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Situação
            </label>
            <select
              id="tx-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TransactionStatus)}
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
            >
              <option value="efetivado">
                {type === 'receita' ? 'Recebido' : 'Pago'}
              </option>
              <option value="em_aberto">
                {type === 'receita' ? 'A receber' : 'A pagar'}
              </option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="tx-unit"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Unidade (opcional)
          </label>
          <select
            id="tx-unit"
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          >
            <option value="">Condomínio geral (sem unidade específica)</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                Unidade {u.number}
                {u.residents.length > 0 ? ` — ${getUnitPrimaryName(u)}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="tx-notes"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Observação (opcional)
          </label>
          <textarea
            id="tx-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Número da nota fiscal, fornecedor ou detalhes adicionais..."
            className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5"
          >
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

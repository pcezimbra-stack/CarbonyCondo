'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  UserPlus,
} from 'lucide-react';
import { TEST_USERS } from '../lib/seedData';

type AuthMode = 'login' | 'register' | 'forgot';

interface LoginScreenProps {
  onLoginEmail: (email: string, name?: string) => void;
  onRegister: (name: string, email: string, password: string) => void;
}

export function LoginScreen({ onLoginEmail, onRegister }: LoginScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [recoverySent, setRecoverySent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Informe um endereço de e-mail válido.');
      return;
    }

    if (mode === 'forgot') {
      setRecoverySent(true);
      return;
    }

    if (password.trim().length < 4) {
      setError('A senha deve ter pelo menos 4 caracteres.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Informe seu nome completo para criar a conta.');
        return;
      }
      onRegister(name.trim(), trimmedEmail, password);
      return;
    }

    onLoginEmail(trimmedEmail);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col lg:flex-row">
      {/* Left Editorial Navy Panel */}
      <div className="lg:w-[44%] bg-[#0F233A] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-white/12 border border-white/20 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div className="leading-none">
            <p className="font-serif text-xl font-semibold tracking-tight text-white">
              Pedro I e II
            </p>
            <p className="text-[10px] tracking-[0.2em] text-slate-300 mt-1 font-semibold">
              CONDOMÍNIO
            </p>
          </div>
        </div>

        <div className="my-12 lg:my-0 max-w-md">
          <p className="text-xs font-medium tracking-wider text-slate-300 mb-3">
            Portal de Gestão Condominial
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-white leading-tight [text-wrap:balance]">
            Transparência financeira e rotina organizada para os Blocos A e B.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
            Acompanhe mensalidades, prestação de contas mensal, avisos oficiais,
            chamados de manutenção e participe das assembleias online com
            registro de presença e votação por unidade.
          </p>
        </div>

        <div className="pt-6 border-t border-white/15 flex items-center justify-between text-xs text-slate-400">
          <span>12 unidades · Blocos A e B</span>
          <span>Condomínio Pedro I e II</span>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#E5E7EB] p-7 sm:p-9">
          {mode !== 'login' && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setRecoverySent(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0F233A] mb-5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar para o login
            </button>
          )}

          <div className="mb-6">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#0F233A]">
              {mode === 'login' && 'Entrar no portal'}
              {mode === 'register' && 'Criar conta'}
              {mode === 'forgot' && 'Recuperar senha'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {mode === 'login' &&
                'Acesse com seu e-mail cadastrado ou continue com sua conta Google.'}
              {mode === 'register' &&
                'Use o mesmo e-mail informado ao síndico para vincular sua unidade automaticamente.'}
              {mode === 'forgot' &&
                'Informe seu e-mail de acesso para receber as instruções de redefinição.'}
            </p>
          </div>

          {mode === 'login' && (
            <>
              <button
                type="button"
                onClick={() =>
                  onLoginEmail('poliana.freesz@email.com', 'Poliana P Freesz')
                }
                className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] text-sm font-medium text-[#111827] transition-colors"
              >
                <span className="w-5 h-5 rounded-full bg-[#0F233A] text-white text-[11px] font-bold flex items-center justify-center">
                  G
                </span>
                Continuar com Google
              </button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E5E7EB]" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-slate-400">
                    ou acesse com e-mail e senha
                  </span>
                </div>
              </div>
            </>
          )}

          {recoverySent ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-medium text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Instruções enviadas
              </div>
              <p className="text-xs text-emerald-700 leading-relaxed">
                Se o endereço <span className="font-semibold">{email}</span>{' '}
                estiver cadastrado no portal, você receberá um link para criar
                uma nova senha.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Nome completo
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Maria Clara Souza"
                    className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  E-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu.email@exemplo.com"
                    className="w-full rounded-xl border border-[#E5E7EB] pl-10 pr-3.5 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Senha
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setError('');
                        }}
                        className="text-xs font-medium text-[#0F233A] hover:underline"
                      >
                        Esqueci minha senha
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-[#E5E7EB] pl-10 pr-3.5 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F233A]/20 focus:border-[#0F233A]"
                    />
                  </div>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F233A] hover:bg-[#173454] text-white text-sm font-semibold transition-colors"
              >
                {mode === 'login' && 'Entrar'}
                {mode === 'register' && (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Criar conta
                  </>
                )}
                {mode === 'forgot' && (
                  <>
                    <KeyRound className="w-4 h-4" />
                    Enviar link de recuperação
                  </>
                )}
              </button>
            </form>
          )}

          {mode === 'login' && (
            <div className="mt-5 text-center">
              <p className="text-xs text-slate-500">
                Ainda não possui acesso?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className="font-semibold text-[#0F233A] hover:underline"
                >
                  Criar conta
                </button>
              </p>
            </div>
          )}

          {/* Quick Stage 1 Test Access */}
          <div className="mt-7 pt-5 border-t border-[#E5E7EB]">
            <p className="text-xs font-medium text-slate-500 mb-2.5">
              Acesso rápido para demonstração (Etapa 1):
            </p>
            <div className="grid grid-cols-1 gap-2">
              {TEST_USERS.map((preset) => (
                <button
                  key={preset.email}
                  type="button"
                  onClick={() => onLoginEmail(preset.email, preset.name)}
                  className="flex items-center justify-between px-3.5 py-2 rounded-xl border border-[#E5E7EB] hover:border-[#0F233A]/40 hover:bg-[#F8F9FA] text-left transition-colors"
                >
                  <span className="text-xs font-semibold text-[#0F233A]">
                    {preset.label}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {preset.subtitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Condomínio Pedro I e II — Gestão Condominial',
  description:
    'Sistema completo de gestão condominial com controle financeiro, prestação de contas, unidades, avisos, chamados, assembleias online e documentos.',
  openGraph: {
    title: 'Condomínio Pedro I e II — Gestão Condominial',
    description:
      'Sistema completo de gestão condominial com controle financeiro, prestação de contas, unidades, avisos, chamados, assembleias online e documentos.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Condomínio Pedro I e II — Gestão Condominial',
    description:
      'Sistema completo de gestão condominial com controle financeiro, prestação de contas, unidades, avisos, chamados, assembleias online e documentos.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning
        className="font-sans bg-[#F8F9FA] text-[#111827] antialiased selection:bg-[#0F233A] selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}

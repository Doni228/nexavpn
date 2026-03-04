import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import './globals.css';

export const metadata: Metadata = {
  title: 'NexaVPN — Защита нового уровня',
  description: 'Быстрый, безопасный VPN без логов. Защитите свои данные и свободно пользуйтесь интернетом.',
  keywords: 'vpn, безопасность, конфиденциальность, защита',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="bg-bg min-h-screen">
        <div className="bg-orbs" />
        <div className="relative z-10">
          {children}
        </div>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0e1420',
              color: '#f0f4ff',
              border: '1px solid rgba(91,110,245,0.3)',
              fontFamily: 'DM Sans, sans-serif',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#0e1420' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#0e1420' } },
          }}
        />
      </body>
    </html>
  );
}

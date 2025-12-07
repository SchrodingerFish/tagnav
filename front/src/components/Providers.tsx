'use client';

import { Toaster } from 'react-hot-toast';
import { I18nextProvider } from 'react-i18next';
import '../lib/i18n';
import i18n from '../lib/i18n';
import { GlobalModal } from './GlobalModal';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      {children}
      <Toaster 
        position="top-center"
        toastOptions={{
          style: {
            background: 'var(--card-bg)',
            color: 'var(--foreground)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          },
        }}
      />
      <GlobalModal />
    </I18nextProvider>
  );
}

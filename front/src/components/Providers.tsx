'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { Fragment, useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../lib/i18n';
import { AuthProvider, useAuth } from './AuthProvider';
import { GlobalModal } from './GlobalModal';
import { ProfileModal } from './ProfileModal';
import { UserManagementModal } from './UserManagementModal';

function SessionDialogs() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <Fragment key={user.id}>
      <GlobalModal />
      <ProfileModal />
      <UserManagementModal />
    </Fragment>
  );
}

export function Providers({
  children,
  initialHasToken = false,
}: {
  children: React.ReactNode;
  initialHasToken?: boolean;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <AuthProvider initialHasToken={initialHasToken}>
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 2500,
              style: {
                background: 'var(--card-bg)',
                color: 'var(--foreground)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
              },
            }}
          />
          <SessionDialogs />
        </AuthProvider>
      </I18nextProvider>
    </QueryClientProvider>
  );
}

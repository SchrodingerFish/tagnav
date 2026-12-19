'use client';

import { AuthScreen } from '@/components/AuthScreen';
import { useAuth } from '@/components/AuthProvider';
import { HomeClient } from '@/components/HomeClient';
import type { InitialData } from '@/components/HomeClient';

export function HomeShell({ initialData }: { initialData: InitialData | null }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="min-h-screen pt-24 pb-12 px-4 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--foreground)]" />
      </main>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return <HomeClient initialData={initialData} />;
}

'use client';

import { AuthScreen } from '@/components/AuthScreen';
import { useAuth } from '@/components/AuthProvider';
import { HomeClient } from '@/components/HomeClient';
import type { InitialData } from '@/components/HomeClient';
import { subscribeAuthToken } from '@/lib/auth';
import { useEffect, useState } from 'react';

export function HomeShell({ initialData }: { initialData: InitialData | null }) {
  const { user, loading } = useAuth();
  // The page survives logout. Its server data belongs only to the original session.
  const [seed, setSeed] = useState(initialData);
  useEffect(() => subscribeAuthToken(() => setSeed(null)), []);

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

  return <HomeClient key={user.id} initialData={seed} />;
}

'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { onAuthChange } from '@/lib/firebase-utils';
import { signOutUser } from '@/lib/firebase-utils';
import { Header } from '@/components/header';
import { BottomNav } from '@/components/bottom-nav';
import { LoadingScreen } from '@/components/loading-screen';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<{ displayName: string; email: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthChange((firebaseUser) => {
      if (firebaseUser) {
        setUser({
          displayName: firebaseUser.displayName || 'Admin',
          email: firebaseUser.email || '',
        });
      } else {
        setUser(null);
        router.push('/login');
      }
      setIsLoading(false);
    });
    return unsubscribe;
  }, [router]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries();
    setIsRefreshing(false);
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      router.push('/login');
    } catch (e) {
      console.error(e);
    }
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header
        userName={user.displayName}
        userEmail={user.email}
        onRefresh={handleRefresh}
        onSignOut={handleSignOut}
        isRefreshing={isRefreshing}
      />
      <main className="pt-16 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}

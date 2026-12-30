'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import type { UserRole } from '@/generated/prisma/client';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { usePreferences } from '@/providers/PreferencesProvider';
import { themeAttribute } from '@/lib/preferences';


export function AppShell({
  children,
  role,
  user,
}: {
  children: React.ReactNode;
  role?: UserRole;
  user?: { name?: string | null; email?: string | null; role?: string } | null;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const { preferences } = usePreferences();

  return (
    <div
      data-workspace="cobalt"
      data-app-shell="cobalt"
      data-theme={themeAttribute(preferences.theme)}
      data-reduce-motion={preferences.reduceMotion ? 'true' : 'false'}
      data-contrast={preferences.highContrast ? 'high' : 'standard'}
      className="bg-paper text-ink min-h-screen"
    >
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        role={role}
      />

      <div
        className={`relative min-h-screen transition-[padding] duration-300 ${
          preferences.compactSidebar ? 'lg:pl-[5rem]' : 'lg:pl-[17rem]'
        }`}
      >
        <Header
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
          sidebarOpen={sidebarOpen}
          user={user}
        />

        <main className="px-3 pb-12 sm:px-5 lg:px-8 lg:pb-16">
          <div
            key={pathname}
            data-page-content
            className="page-enter mx-auto w-full max-w-[96rem] pt-4 lg:pt-6"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

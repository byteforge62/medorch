import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { auth } from '@/auth';
import { getUserPreferences } from '@/server/services/preferences.service';
import {
  DEFAULT_PREFERENCES,
  themeAttribute,
} from '@/lib/preferences';


const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-jakarta',
});

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: {
    default: 'MedOrch — Intelligent Hospital Operations',
    template: '%s · MedOrch',
  },
  description:
    'MedOrch is the orchestration layer for the operating theatre: schedules, rooms, clinical teams, equipment and patients in one controlled record.',
  applicationName: 'MedOrch',
  icons: {
    icon: [{ url: '/brand/medorch-favicon.svg?v=2', type: 'image/svg+xml' }],
    shortcut: ['/brand/medorch-favicon.svg?v=2'],
  },
};

import { ToastProvider } from '@/components/ui/ToastProvider';

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // One saved theme follows the user across every page, including landing,
  // auth screens and documentation.
  let preferences = DEFAULT_PREFERENCES;
  try {
    const session = await auth();
    if (session?.user?.id) {
      preferences = await getUserPreferences(session.user.id);
    }
  } catch {
    preferences = DEFAULT_PREFERENCES;
  }

  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${inter.variable}`}
      data-scroll-behavior="smooth"
      data-theme={themeAttribute(preferences.theme)}
      data-contrast={preferences.highContrast ? 'high' : 'standard'}
      data-reduce-motion={preferences.reduceMotion ? 'true' : 'false'}
      suppressHydrationWarning
    >
      <body className="bg-paper text-ink font-sans antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

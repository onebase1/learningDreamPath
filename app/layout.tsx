import '@uploadthing/react/styles.css';
import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import { ToastProvider } from '@/components/providers/toaster-provider';
import { ConfettiProvider } from '@/components/providers/confetti-provider';
import { DisplayDebug } from '@/components/DisplayDebug';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: true,
  fallback: ['system-ui', 'arial', 'sans-serif'],
  variable: '--font-inter'
});

export const metadata: Metadata = {
  title: 'DreamPath Learning | OET Preparation Platform',
  description: 'Specialized OET preparation courses and AI speaking practice for healthcare professionals.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider waitlistUrl="/beta" afterSignOutUrl="/">
      <html lang="en">
        <body className={inter.className}>
          {process.env.NODE_ENV === 'development' && <DisplayDebug />}
          <ConfettiProvider />
          <ToastProvider />
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}

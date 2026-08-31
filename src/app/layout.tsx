import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Real-Time Anonymous Auction',
  description: 'A DSA-powered, real-time anonymous auction platform.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-neutral-950 text-white min-h-screen flex flex-col">
        {/* Navigation could go here, but for now we keep it minimal */}
        <main className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}

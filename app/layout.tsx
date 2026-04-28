import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SignSpeak',
  description: 'AI sign-language translator',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

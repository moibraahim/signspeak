import './globals.css';
import type { Metadata } from 'next';
import { Tajawal } from 'next/font/google';

const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'إشارة | مترجم لغة الإشارة',
  description: 'مترجم لغة الإشارة بالذكاء الاصطناعي — لأصحاب الهمم',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={tajawal.className}>
      <body className="antialiased">{children}</body>
    </html>
  );
}

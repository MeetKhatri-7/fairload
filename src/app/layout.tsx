import type { Metadata } from 'next';
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from 'next/font/google';
import { Nav } from '@/components/nav';
import './globals.css';

const display = Bricolage_Grotesque({ variable: '--font-bricolage', subsets: ['latin'], weight: ['500', '700', '800'] });
const body = Atkinson_Hyperlegible({ variable: '--font-atkinson', subsets: ['latin'], weight: ['400', '700'] });

export const metadata: Metadata = {
  title: 'FairLoad: fair work for every student team',
  description:
    'Describe your project, let AI break it into tasks, and give each one to the right teammate based on skills and free time. Re-plan in one click when someone gets busy.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} antialiased`}>
      <body className="min-h-dvh flex flex-col">
        <Nav />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pb-16">{children}</main>
        <footer className="text-center text-sm text-ink-soft py-6">
          Built for the ATLAS Hackathon 2026 by a solo Grade 11–12 student.
        </footer>
      </body>
    </html>
  );
}

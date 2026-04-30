import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import Navbar from '@/components/Navbar';

const inter = Inter({ subsets: ['latin'] });

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#07071a',
};

export const metadata: Metadata = {
  title: 'Tech Meridian Academy',
  description: 'Modern Secure Learning Management System',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-[#07071a] text-white flex flex-col min-h-screen overflow-x-hidden`}>
        <Navbar />
        <div className="flex-1 w-full max-w-full">
          {children}
        </div>
      </body>
    </html>
  );
}

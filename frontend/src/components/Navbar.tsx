"use client";

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { FiPhone, FiMail, FiClock, FiUser, FiMenu, FiX } from 'react-icons/fi';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const hiddenRoutes = ['/login', '/register', '/teacher', '/admin', '/student', '/admin-login', '/teachers'];
  const isHiddenPage = hiddenRoutes.some(route => pathname === route || pathname.startsWith(route + '/'));

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  if (isHiddenPage) return null;

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '#features', label: 'Why Us' },
    { href: '#courses', label: 'Courses' },
  ];

  return (
    <header className="w-full bg-white flex flex-col shadow-md relative z-50 font-sans">

      {/* ── Top Info Bar ── */}
      <div className="bg-[#2d3b8e] text-white py-2 px-4 sm:px-8 flex items-center justify-between text-[11px] sm:text-xs font-medium">
        <div className="flex items-center gap-4 sm:gap-6">
          <span className="flex items-center gap-1.5">
            <FiPhone size={12} className="text-blue-300 shrink-0" />
            <span>+91 8075371321</span>
          </span>
          <span className="hidden sm:flex items-center gap-1.5 border-l border-white/20 pl-5">
            <FiMail size={12} className="text-blue-300 shrink-0" />
            techmeridianacademy@gmail.com
          </span>
        </div>
        <div className="flex items-center gap-4 sm:gap-6">
          <span className="hidden lg:flex items-center gap-1.5 opacity-75">
            <FiClock size={11} /> Mon – Sat: 9:00 – 18:00
          </span>
          <Link
            href="/login"
            className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 px-3 py-1 rounded-md font-bold transition-colors"
          >
            <FiUser size={12} />
            <span>Student Portal</span>
          </Link>
        </div>
      </div>

      {/* ── Main Nav ── */}
      <div className="w-full bg-white border-b border-slate-100 overflow-hidden">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 flex items-center justify-between" style={{ height: '64px' }}>

          {/* ── Logo ── */}
          <Link href="/" className="flex-shrink-0 flex items-center" style={{ lineHeight: 0 }}>
            <img
              src="/logo.png"
              alt="Tech Meridian Academy"
              style={{ height: '36px', width: 'auto', maxWidth: '180px', objectFit: 'contain', display: 'block' }}
              className="h-9 sm:h-10 w-auto max-w-[160px] sm:max-w-[180px] object-contain"
            />
          </Link>

          {/* ── Desktop Links ── */}
          <nav className="hidden md:flex items-center gap-8 font-semibold text-slate-700 text-[15px]">
            {navLinks.map(l => (
              <Link
                key={l.href}
                href={l.href}
                className="hover:text-[#2d3b8e] transition-colors pb-0.5 border-b-2 border-transparent hover:border-[#2d3b8e]"
              >
                {l.label}
              </Link>
            ))}
          </nav>

          {/* ── Right: CTA + Hamburger ── */}
          <div className="flex items-center gap-3">
            <Link
              href="/register"
              className="hidden sm:flex items-center bg-[#a86db4] hover:bg-[#8e5c98] text-white font-bold px-5 py-2.5 rounded-full text-sm transition-all shadow hover:shadow-md active:scale-95 whitespace-nowrap"
            >
              GET STARTED
            </Link>
            <button
              onClick={() => setMobileOpen(p => !p)}
              className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <FiX size={20} /> : <FiMenu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile Drawer ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-40 md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="absolute top-full left-0 right-0 z-50 bg-white border-b border-slate-200 shadow-xl md:hidden"
            >
              <div className="flex flex-col px-4 py-3 gap-1">
                {navLinks.map(l => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMobileOpen(false)}
                    className="text-slate-700 hover:text-[#2d3b8e] hover:bg-slate-50 font-semibold text-[15px] px-4 py-3 rounded-xl transition-colors"
                  >
                    {l.label}
                  </Link>
                ))}
                <div className="mt-2 pt-3 border-t border-slate-100 flex flex-col gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="text-center border-2 border-[#2d3b8e] text-[#2d3b8e] font-bold py-3 rounded-xl text-sm hover:bg-[#2d3b8e] hover:text-white transition-all"
                  >
                    Student Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="text-center bg-[#a86db4] text-white font-bold py-3 rounded-xl text-sm hover:bg-[#8e5c98] transition-all"
                  >
                    Get Started
                  </Link>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}

"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import {
  FiUser, FiLock, FiBook, FiHash, FiLogIn, FiUserPlus,
  FiEye, FiEyeOff, FiAlertCircle, FiCheck, FiArrowLeft, FiInfo
} from 'react-icons/fi';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const BRANCHES = ['HSE Engineering', 'General Duty Assistant', 'Hospital Administration', 'Ethical Hacking', 'SOC Analyst'];

export default function TeacherAuthPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Pre-warm backend on page mount
  useEffect(() => {
    fetch(`${API}/health`).catch(() => {});
  }, []);

  const [loginForm, setLoginForm] = useState({ tokenCode: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    name: '', tokenCode: '', password: '', confirmPassword: '', branch: BRANCHES[0]
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      if (data.role !== 'Teacher') throw new Error('Access denied. Teachers only.');
      localStorage.setItem('tma_token', data.token);
      localStorage.setItem('tma_user', JSON.stringify({
        _id: data._id, name: data.name, role: data.role, branch: data.branch
      }));
      router.push('/teacher');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (registerForm.password !== registerForm.confirmPassword) {
      setError('Passwords do not match.'); return;
    }
    if (registerForm.password.length < 6) {
      setError('Password must be at least 6 characters.'); return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: registerForm.name,
          tokenCode: registerForm.tokenCode,
          password: registerForm.password,
          branch: registerForm.branch,
          role: 'Teacher',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');
      setSuccess('Account created successfully! You can now log in.');
      setTab('login');
      setLoginForm({ tokenCode: registerForm.tokenCode, password: '' });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (t: 'login' | 'register') => {
    setTab(t); setError(''); setSuccess('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0d1b5e] via-[#1a2d8f] to-[#2d3b8e] flex items-start justify-center p-4 py-8 relative overflow-x-hidden">
      {/* Background blobs */}
      <div className="absolute top-[-100px] right-[-100px] w-[300px] sm:w-[400px] h-[300px] sm:h-[400px] bg-[#00d4ff]/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-100px] left-[-100px] w-[300px] sm:w-[400px] h-[300px] sm:h-[400px] bg-[#a86db4]/10 rounded-full blur-[100px] pointer-events-none" />
      {/* Grid overlay */}
      <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Back to Home */}
        <Link href="/" className="inline-flex items-center gap-2 text-white/50 hover:text-white/80 transition-colors text-sm font-medium mb-6">
          <FiArrowLeft size={14} /> Back to Home
        </Link>

        {/* Logo Card */}
        <div className="flex justify-center mb-6">
          <div className="bg-white rounded-2xl px-5 py-2.5 shadow-2xl flex items-center justify-center">
            <img src="/logo.png" alt="Tech Meridian Academy" style={{ mixBlendMode: 'multiply', height: '36px', width: 'auto', maxWidth: '170px' }} className="h-9 w-auto max-w-[170px] object-contain" />
          </div>
        </div>

        <div className="bg-white/[0.08] backdrop-blur-xl border border-white/15 rounded-3xl overflow-hidden shadow-2xl">
          {/* Tab Header */}
          <div className="flex border-b border-white/10">
            <button
              onClick={() => switchTab('login')}
              className={`flex-1 py-4 text-xs sm:text-sm font-black tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 ${tab === 'login' ? 'bg-white/10 text-white border-b-2 border-[#00d4ff]' : 'text-white/40 hover:text-white/70 hover:bg-white/5'}`}
            >
              <FiLogIn size={14} /> Login
            </button>
            <button
              onClick={() => switchTab('register')}
              className={`flex-1 py-4 text-xs sm:text-sm font-black tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 ${tab === 'register' ? 'bg-white/10 text-white border-b-2 border-[#a86db4]' : 'text-white/40 hover:text-white/70 hover:bg-white/5'}`}
            >
              <FiUserPlus size={14} /> Register
            </button>
          </div>

          <div className="p-5 sm:p-7">
            {/* Error / Success */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div key="err" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="flex items-start gap-3 bg-red-500/15 border border-red-500/30 text-red-300 rounded-2xl px-4 py-3 mb-5 text-sm font-medium">
                  <FiAlertCircle className="shrink-0 mt-0.5" size={16} /> <span>{error}</span>
                </motion.div>
              )}
              {success && (
                <motion.div key="ok" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="flex items-start gap-3 bg-green-500/15 border border-green-500/30 text-green-300 rounded-2xl px-4 py-3 mb-5 text-sm font-medium">
                  <FiCheck className="shrink-0 mt-0.5" size={16} /> <span>{success}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {/* ── LOGIN TAB ── */}
              {tab === 'login' && (
                <motion.form key="login" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.22 }} onSubmit={handleLogin} className="flex flex-col gap-4">

                  <div>
                    <label className="text-[10px] font-black text-white/40 tracking-widest uppercase mb-2 block">Token Code</label>
                    <div className="flex items-center bg-white/[0.08] border border-white/10 rounded-xl px-4 py-3.5 focus-within:border-[#00d4ff]/60 transition-colors">
                      <FiHash size={15} className="text-white/30 mr-3 shrink-0" />
                      <input
                        type="text"
                        placeholder="e.g. TCH001"
                        required
                        autoComplete="username"
                        value={loginForm.tokenCode}
                        onChange={e => setLoginForm(p => ({ ...p, tokenCode: e.target.value }))}
                        className="w-full bg-transparent outline-none text-white placeholder:text-white/20 text-sm font-medium min-w-0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-white/40 tracking-widest uppercase mb-2 block">Password</label>
                    <div className="flex items-center bg-white/[0.08] border border-white/10 rounded-xl px-4 py-3.5 focus-within:border-[#00d4ff]/60 transition-colors">
                      <FiLock size={15} className="text-white/30 mr-3 shrink-0" />
                      <input
                        type={showPw ? 'text' : 'password'}
                        placeholder="••••••••"
                        required
                        autoComplete="current-password"
                        value={loginForm.password}
                        onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))}
                        className="w-full bg-transparent outline-none text-white placeholder:text-white/20 text-sm font-medium min-w-0"
                      />
                      <button type="button" onClick={() => setShowPw(!showPw)} className="text-white/30 hover:text-white/70 ml-2 shrink-0 transition-colors">
                        {showPw ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                      </button>
                    </div>
                  </div>

                  <motion.button whileTap={{ scale: 0.97 }} type="submit" disabled={loading}
                    className="mt-1 w-full bg-gradient-to-r from-[#00d4ff] to-[#0095b3] text-[#0d1b5e] font-black py-4 rounded-xl text-sm tracking-widest uppercase shadow-lg hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer">
                    {loading
                      ? <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                      : <><FiLogIn size={15} /> Sign In as Instructor</>
                    }
                  </motion.button>
                </motion.form>
              )}

              {/* ── REGISTER TAB ── */}
              {tab === 'register' && (
                <motion.form key="register" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.22 }} onSubmit={handleRegister} className="flex flex-col gap-4">

                  {/* Admin token notice */}
                  <div className="flex items-start gap-3 bg-[#00d4ff]/10 border border-[#00d4ff]/25 text-[#00d4ff]/80 rounded-xl px-4 py-3 text-xs font-medium">
                    <FiInfo className="shrink-0 mt-0.5" size={14} />
                    <span>Registration requires an <strong className="text-[#00d4ff]">admin-issued Token Code</strong>. Contact your academy admin to get one before registering.</span>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-white/40 tracking-widest uppercase mb-2 block">Full Name</label>
                    <div className="flex items-center bg-white/[0.08] border border-white/10 rounded-xl px-4 py-3.5 focus-within:border-[#a86db4]/60 transition-colors">
                      <FiUser size={15} className="text-white/30 mr-3 shrink-0" />
                      <input
                        type="text"
                        placeholder="Your full name"
                        required
                        autoComplete="name"
                        value={registerForm.name}
                        onChange={e => setRegisterForm(p => ({ ...p, name: e.target.value }))}
                        className="w-full bg-transparent outline-none text-white placeholder:text-white/20 text-sm font-medium min-w-0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-white/40 tracking-widest uppercase mb-2 block">Admin Token Code</label>
                    <div className="flex items-center bg-white/[0.08] border border-white/10 rounded-xl px-4 py-3.5 focus-within:border-[#a86db4]/60 transition-colors">
                      <FiHash size={15} className="text-white/30 mr-3 shrink-0" />
                      <input
                        type="text"
                        placeholder="Code provided by admin"
                        required
                        autoComplete="off"
                        value={registerForm.tokenCode}
                        onChange={e => setRegisterForm(p => ({ ...p, tokenCode: e.target.value }))}
                        className="w-full bg-transparent outline-none text-white placeholder:text-white/20 text-sm font-medium min-w-0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-white/40 tracking-widest uppercase mb-2 block">Branch / Subject</label>
                    <div className="flex items-center bg-white/[0.08] border border-white/10 rounded-xl px-4 py-3.5 focus-within:border-[#a86db4]/60 transition-colors">
                      <FiBook size={15} className="text-white/30 mr-3 shrink-0" />
                      <select
                        value={registerForm.branch}
                        onChange={e => setRegisterForm(p => ({ ...p, branch: e.target.value }))}
                        className="w-full bg-transparent outline-none text-white text-sm font-medium min-w-0 [&>option]:bg-[#1a2d8f] [&>option]:text-white cursor-pointer"
                      >
                        {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-white/40 tracking-widest uppercase mb-2 block">Password</label>
                    <div className="flex items-center bg-white/[0.08] border border-white/10 rounded-xl px-4 py-3.5 focus-within:border-[#a86db4]/60 transition-colors">
                      <FiLock size={15} className="text-white/30 mr-3 shrink-0" />
                      <input
                        type={showPw ? 'text' : 'password'}
                        placeholder="Min 6 characters"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={registerForm.password}
                        onChange={e => setRegisterForm(p => ({ ...p, password: e.target.value }))}
                        className="w-full bg-transparent outline-none text-white placeholder:text-white/20 text-sm font-medium min-w-0"
                      />
                      <button type="button" onClick={() => setShowPw(!showPw)} className="text-white/30 hover:text-white/70 ml-2 shrink-0 transition-colors">
                        {showPw ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-white/40 tracking-widest uppercase mb-2 block">Confirm Password</label>
                    <div className="flex items-center bg-white/[0.08] border border-white/10 rounded-xl px-4 py-3.5 focus-within:border-[#a86db4]/60 transition-colors">
                      <FiLock size={15} className="text-white/30 mr-3 shrink-0" />
                      <input
                        type={showConfirmPw ? 'text' : 'password'}
                        placeholder="Re-enter password"
                        required
                        autoComplete="new-password"
                        value={registerForm.confirmPassword}
                        onChange={e => setRegisterForm(p => ({ ...p, confirmPassword: e.target.value }))}
                        className="w-full bg-transparent outline-none text-white placeholder:text-white/20 text-sm font-medium min-w-0"
                      />
                      <button type="button" onClick={() => setShowConfirmPw(!showConfirmPw)} className="text-white/30 hover:text-white/70 ml-2 shrink-0 transition-colors">
                        {showConfirmPw ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                      </button>
                    </div>
                  </div>

                  <motion.button whileTap={{ scale: 0.97 }} type="submit" disabled={loading}
                    className="mt-1 w-full bg-gradient-to-r from-[#a86db4] to-[#8e5c98] text-white font-black py-4 rounded-xl text-sm tracking-widest uppercase shadow-lg hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer">
                    {loading
                      ? <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                      : <><FiUserPlus size={15} /> Create Instructor Account</>
                    }
                  </motion.button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>

        <p className="text-center text-white/25 text-xs mt-6 px-2">
          This portal is for <span className="text-white/50 font-bold">Instructors only</span>.{' '}
          Students use the{' '}
          <Link href="/login" className="text-[#00d4ff]/60 hover:text-[#00d4ff] underline transition-colors">
            Student Portal
          </Link>.
        </p>
      </motion.div>
    </div>
  );
}

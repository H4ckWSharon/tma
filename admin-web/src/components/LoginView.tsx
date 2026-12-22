import React, { useState } from 'react';
import { Lock, Mail, ShieldAlert, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface LoginViewProps {
  externalError?: string | null;
}

export function LoginView({ externalError }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayError = error || externalError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your Admin email and password.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) throw signInErr;
      if (!data.user) throw new Error('Authentication failed.');
    } catch (err: any) {
      setError(err?.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07071A] flex items-center justify-center p-6 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-36 -left-36 h-96 w-96 rounded-full bg-[#7C3AED]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-36 -right-36 h-96 w-96 rounded-full bg-[#00E5D1]/15 blur-3xl" />

      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0F0F2B]/90 backdrop-blur-xl p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <img src="/logo-white.png" alt="TMA Connect" className="h-9 object-contain" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00E5D1]/30 bg-[#00E5D1]/10 px-3 py-1 text-xs font-semibold text-[#00E5D1]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Panel
          </span>
        </div>

        <h1 className="text-2xl font-bold text-white">Administrator Sign In</h1>
        <p className="text-sm text-slate-400 mt-1 mb-6">
          Restricted to verified Tech Meridian Academy administrators.
        </p>

        {displayError && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@techmeridian.edu"
                className="w-full rounded-xl border border-white/10 bg-[#07071A] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#08BDBD] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/10 bg-[#07071A] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#08BDBD] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#08BDBD] py-3 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/25 hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? 'Verifying Admin...' : 'Sign In to Admin Panel'}
          </button>
        </form>
      </div>
    </div>
  );
}

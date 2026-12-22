import { useMemo, useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import { BRANCHES, supabase, TokenRow } from '../lib/supabase';

interface TokensTabProps {
  tokens: TokenRow[];
  onRefresh: () => Promise<void>;
}

export function TokensTab({ tokens, onRefresh }: TokensTabProps) {
  const [role, setRole] = useState<'Student' | 'Teacher'>('Student');
  const [count, setCount] = useState(5);
  const [branch, setBranch] = useState<string>(BRANCHES[0]);
  const [onlyUnused, setOnlyUnused] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleTokens = useMemo(
    () => (onlyUnused ? tokens.filter((t) => !t.is_used) : tokens),
    [tokens, onlyUnused]
  );

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_create_tokens', {
        p_role: role,
        p_count: Math.max(1, Math.min(100, count)),
        p_branch: branch || null,
      });
      if (rpcErr) throw rpcErr;
      await onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to generate tokens.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async (token: TokenRow) => {
    await navigator.clipboard.writeText(token.code);
    setCopiedId(token.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDelete = async (id: string) => {
    setError(null);
    const { error: delErr } = await supabase.from('registration_tokens').delete().eq('id', id);
    if (delErr) {
      setError(delErr.message);
      return;
    }
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-[#0F0F2B] p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-lg font-bold text-white">Bulk Token Generator</h2>
            <p className="text-xs text-slate-400">
              Generates <span className="text-[#00E5D1]">TMAS-</span> tokens for Students and{' '}
              <span className="text-[#C4B5FD]">TMA-</span> tokens for Teachers.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyUnused}
              onChange={(e) => setOnlyUnused(e.target.checked)}
              className="accent-[#00E5D1]"
            />
            Show unused only
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'Student' | 'Teacher')}
            className="rounded-xl border border-white/10 bg-[#07071A] px-3 py-2.5 text-sm text-white focus:border-[#08BDBD] focus:outline-none"
          >
            <option value="Student">Student (TMAS-)</option>
            <option value="Teacher">Teacher (TMA-)</option>
          </select>

          <select
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#07071A] px-3 py-2.5 text-sm text-white focus:border-[#08BDBD] focus:outline-none"
          >
            {BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
            <option value="All">All</option>
          </select>

          <input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Number(e.target.value) || 1)}
            className="rounded-xl border border-white/10 bg-[#07071A] px-3 py-2.5 text-sm text-white focus:border-[#08BDBD] focus:outline-none"
            placeholder="Count (1-100)"
          />

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#08BDBD] px-4 py-2.5 text-sm font-bold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {generating ? 'Generating...' : 'Generate Tokens'}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
            {error}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0F0F2B] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-[#07071A]/60 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Token Code</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Branch</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {visibleTokens.map((t) => (
                <tr key={t.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono font-semibold text-white">{t.code}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        t.role === 'Teacher'
                          ? 'bg-[#7C3AED]/20 text-[#C4B5FD]'
                          : 'bg-[#00E5D1]/15 text-[#00E5D1]'
                      }`}
                    >
                      {t.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{t.branch || 'Any'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-semibold ${
                        t.is_used ? 'text-slate-500' : 'text-emerald-400'
                      }`}
                    >
                      {t.is_used ? 'Used' : 'Unused'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => handleCopy(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#07071A] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#00E5D1] cursor-pointer"
                    >
                      {copiedId === t.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#00E5D1]" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(t.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {visibleTokens.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    No tokens match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

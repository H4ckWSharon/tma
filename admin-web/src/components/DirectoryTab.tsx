import { useMemo, useState } from 'react';
import { Ban, CheckCircle2, Search, Trash2 } from 'lucide-react';
import { BRANCHES, ProfileRow, supabase } from '../lib/supabase';

interface DirectoryTabProps {
  profiles: ProfileRow[];
  onRefresh: () => Promise<void>;
}

export function DirectoryTab({ profiles, onRefresh }: DirectoryTabProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | 'Student' | 'Teacher'>('All');
  const [branchFilter, setBranchFilter] = useState<string>('All');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles
      .filter((p) => p.role !== 'Admin')
      .filter((p) => (roleFilter === 'All' ? true : p.role === roleFilter))
      .filter((p) => (branchFilter === 'All' ? true : p.branch === branchFilter))
      .filter((p) =>
        !q
          ? true
          : p.name.toLowerCase().includes(q) ||
            p.token_code.toLowerCase().includes(q) ||
            p.branch.toLowerCase().includes(q)
      );
  }, [profiles, search, roleFilter, branchFilter]);

  const handleToggleBlock = async (p: ProfileRow) => {
    setError(null);
    setBusyId(p.id);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_toggle_user_block', {
        p_user_id: p.id,
        p_is_active: !p.is_active,
      });
      if (rpcErr) throw rpcErr;
      await onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to update user status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (p: ProfileRow) => {
    if (!window.confirm(`Permanently delete ${p.name} (${p.token_code})?`)) return;
    setError(null);
    setBusyId(p.id);
    try {
      const { error: rpcErr } = await supabase.rpc('admin_delete_user', {
        p_user_id: p.id,
      });
      if (rpcErr) throw rpcErr;
      await onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete user.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-[#0F0F2B] p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, token ID, or branch..."
            className="w-full rounded-xl border border-white/10 bg-[#07071A] pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:border-[#08BDBD] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['All', 'Student', 'Teacher'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                roleFilter === r
                  ? 'border-[#00E5D1] bg-[#00E5D1]/15 text-[#00E5D1]'
                  : 'border-white/10 bg-[#07071A] text-slate-400 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}

          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#07071A] px-3 py-2 text-xs font-semibold text-slate-200 focus:border-[#08BDBD] focus:outline-none"
          >
            <option value="All">All Branches</option>
            {BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-[#0F0F2B] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-[#07071A]/60 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Name</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Token ID</th>
                <th className="px-4 py-3.5">Branch</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-semibold text-white">{p.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.role === 'Teacher'
                          ? 'bg-[#7C3AED]/20 text-[#C4B5FD]'
                          : 'bg-[#00E5D1]/15 text-[#00E5D1]'
                      }`}
                    >
                      {p.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-300">{p.token_code}</td>
                  <td className="px-4 py-3 text-slate-300">{p.branch}</td>
                  <td className="px-4 py-3">
                    {p.is_active ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-400">
                        <Ban className="h-3.5 w-3.5" /> Blocked
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      disabled={busyId === p.id}
                      onClick={() => handleToggleBlock(p)}
                      className="rounded-lg border border-white/10 bg-[#07071A] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#08BDBD] disabled:opacity-50 cursor-pointer"
                    >
                      {p.is_active ? 'Block' : 'Activate'}
                    </button>
                    <button
                      disabled={busyId === p.id}
                      onClick={() => handleDelete(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    No matching students or teachers found.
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

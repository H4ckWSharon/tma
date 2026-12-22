import React, { useState } from 'react';
import { Megaphone, Send, Trash2 } from 'lucide-react';
import { AnnouncementRow, BRANCHES, supabase } from '../lib/supabase';

interface AnnouncementsTabProps {
  adminId: string;
  announcements: AnnouncementRow[];
  onRefresh: () => Promise<void>;
}

export function AnnouncementsTab({
  adminId,
  announcements,
  onRefresh,
}: AnnouncementsTabProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [branch, setBranch] = useState<string>('All');
  const [priority, setPriority] = useState<'normal' | 'important' | 'urgent'>('normal');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !body.trim()) {
      setError('Title and message body are required.');
      return;
    }

    setSending(true);
    try {
      const { error: insErr } = await supabase.from('announcements').insert({
        title: title.trim(),
        body: body.trim(),
        branch,
        priority,
        created_by: adminId,
      });
      if (insErr) throw insErr;
      setTitle('');
      setBody('');
      await onRefresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to publish announcement.');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { error: delErr } = await supabase.from('announcements').delete().eq('id', id);
    if (delErr) {
      setError(delErr.message);
      return;
    }
    await onRefresh();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <form
        onSubmit={handlePublish}
        className="rounded-2xl border border-white/10 bg-[#0F0F2B] p-5 space-y-4 h-fit"
      >
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-[#00E5D1]" />
          <h2 className="text-lg font-bold text-white">Broadcast Announcement</h2>
        </div>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Announcement title"
          className="w-full rounded-xl border border-white/10 bg-[#07071A] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#08BDBD] focus:outline-none"
        />

        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          placeholder="Write your academy-wide or branch announcement..."
          className="w-full rounded-xl border border-white/10 bg-[#07071A] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#08BDBD] focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-3">
          <select
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#07071A] px-3 py-2 text-xs font-semibold text-white focus:border-[#08BDBD] focus:outline-none"
          >
            <option value="All">All Branches</option>
            {BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as 'normal' | 'important' | 'urgent')}
            className="rounded-xl border border-white/10 bg-[#07071A] px-3 py-2 text-xs font-semibold text-white focus:border-[#08BDBD] focus:outline-none"
          >
            <option value="normal">Normal</option>
            <option value="important">Important</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={sending}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#08BDBD] py-2.5 text-sm font-bold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
        >
          <Send className="h-4 w-4" />
          {sending ? 'Publishing...' : 'Publish Broadcast'}
        </button>
      </form>

      <div className="lg:col-span-2 space-y-3">
        {announcements.map((a) => (
          <div
            key={a.id}
            className="rounded-2xl border border-white/10 bg-[#0F0F2B] p-5 flex items-start justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                    a.priority === 'urgent'
                      ? 'bg-red-500/20 text-red-300'
                      : a.priority === 'important'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-[#08BDBD]/15 text-[#00E5D1]'
                  }`}
                >
                  {a.priority}
                </span>
                <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
                  {a.branch}
                </span>
                <span className="text-xs text-slate-500">
                  {new Date(a.created_at).toLocaleString()}
                </span>
              </div>
              <h3 className="text-base font-bold text-white">{a.title}</h3>
              <p className="text-sm text-slate-300 whitespace-pre-line">{a.body}</p>
            </div>

            <button
              onClick={() => handleDelete(a.id)}
              className="rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20 shrink-0 cursor-pointer"
              title="Delete announcement"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}

        {announcements.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#0F0F2B] p-10 text-center text-sm text-slate-400">
            No announcements published yet.
          </div>
        )}
      </div>
    </div>
  );
}

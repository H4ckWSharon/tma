import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight, Layers, Trash2, Video } from 'lucide-react';
import { CourseRow, ModuleRow, supabase, VideoRow } from '../lib/supabase';

interface CoursesTabProps {
  courses: CourseRow[];
  modules: ModuleRow[];
  videos: VideoRow[];
  onRefresh: () => Promise<void>;
}

export function CoursesTab({ courses, modules, videos, onRefresh }: CoursesTabProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const deleteCourse = async (c: CourseRow) => {
    if (!window.confirm(`Delete course "${c.title}" and all its modules/videos?`)) return;
    setError(null);
    const { error: delErr } = await supabase.from('courses').delete().eq('id', c.id);
    if (delErr) {
      setError(delErr.message);
      return;
    }
    await onRefresh();
  };

  const deleteModule = async (m: ModuleRow) => {
    if (!window.confirm(`Delete module "${m.title}"?`)) return;
    setError(null);
    const { error: delErr } = await supabase.from('modules').delete().eq('id', m.id);
    if (delErr) {
      setError(delErr.message);
      return;
    }
    await onRefresh();
  };

  const deleteVideo = async (v: VideoRow) => {
    if (!window.confirm(`Delete video "${v.title}"?`)) return;
    setError(null);
    if (v.storage_path) {
      await supabase.storage.from('videos').remove([v.storage_path]).catch(() => {});
    }
    const { error: delErr } = await supabase.from('videos').delete().eq('id', v.id);
    if (delErr) {
      setError(delErr.message);
      return;
    }
    await onRefresh();
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {courses.map((course) => {
        const cModules = modules.filter((m) => m.course_id === course.id);
        const cVideos = videos.filter((v) => v.course_id === course.id);
        const isOpen = expandedId === course.id;

        return (
          <div
            key={course.id}
            className="rounded-2xl border border-white/10 bg-[#0F0F2B] overflow-hidden"
          >
            <div className="p-4 flex items-center justify-between gap-4">
              <button
                onClick={() => setExpandedId(isOpen ? null : course.id)}
                className="flex items-center gap-3 text-left flex-1 cursor-pointer"
              >
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 text-[#00E5D1] shrink-0" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                )}
                <div className="h-10 w-10 rounded-xl bg-[#7C3AED]/15 border border-[#7C3AED]/30 flex items-center justify-center shrink-0">
                  <BookOpen className="h-5 w-5 text-[#C4B5FD]" />
                </div>
                <div>
                  <h3 className="font-bold text-white">{course.title}</h3>
                  <p className="text-xs text-slate-400">
                    {course.branch} • Instructor: {course.teacher?.name || 'Teacher'} •{' '}
                    {cModules.length} modules • {cVideos.length} videos
                  </p>
                </div>
              </button>

              <button
                onClick={() => deleteCourse(course)}
                className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Course
              </button>
            </div>

            {isOpen && (
              <div className="border-t border-white/10 bg-[#07071A]/50 p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#7C3AED]" /> Modules ({cModules.length})
                  </p>
                  {cModules.length === 0 ? (
                    <p className="text-xs text-slate-500">No modules created.</p>
                  ) : (
                    cModules.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0F0F2B] px-3 py-2 text-xs"
                      >
                        <span className="text-slate-200 font-medium">{m.title}</span>
                        <button
                          onClick={() => deleteModule(m)}
                          className="text-red-400 hover:text-red-300 cursor-pointer"
                          title="Delete module"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Video className="h-3.5 w-3.5 text-[#00E5D1]" /> Recorded Videos ({cVideos.length})
                  </p>
                  {cVideos.length === 0 ? (
                    <p className="text-xs text-slate-500">No videos uploaded.</p>
                  ) : (
                    cVideos.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0F0F2B] px-3 py-2 text-xs"
                      >
                        <span className="text-slate-200 font-medium truncate pr-2">{v.title}</span>
                        <button
                          onClick={() => deleteVideo(v)}
                          className="text-red-400 hover:text-red-300 shrink-0 cursor-pointer"
                          title="Delete video"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {courses.length === 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#0F0F2B] p-10 text-center text-sm text-slate-400">
          No courses created yet.
        </div>
      )}
    </div>
  );
}

import { BookOpen, GraduationCap, Users, Video } from 'lucide-react';
import { BRANCHES, CourseRow, ProfileRow, VideoRow } from '../lib/supabase';

interface DashboardTabProps {
  profiles: ProfileRow[];
  courses: CourseRow[];
  videos: VideoRow[];
}

export function DashboardTab({ profiles, courses, videos }: DashboardTabProps) {
  const students = profiles.filter((p) => p.role === 'Student');
  const teachers = profiles.filter((p) => p.role === 'Teacher');
  const activeStudents = students.filter((s) => s.is_active).length;

  const kpis = [
    {
      label: 'Students',
      value: students.length,
      sub: `${activeStudents} active`,
      icon: GraduationCap,
      accent: 'text-[#00E5D1] bg-[#00E5D1]/10 border-[#00E5D1]/25',
    },
    {
      label: 'Teachers',
      value: teachers.length,
      sub: 'Verified faculty',
      icon: Users,
      accent: 'text-[#7C3AED] bg-[#7C3AED]/15 border-[#7C3AED]/30',
    },
    {
      label: 'Courses',
      value: courses.length,
      sub: `${courses.filter((c) => c.is_published).length} published`,
      icon: BookOpen,
      accent: 'text-[#08BDBD] bg-[#08BDBD]/10 border-[#08BDBD]/25',
    },
    {
      label: 'Videos',
      value: videos.length,
      sub: 'Private Storage',
      icon: Video,
      accent: 'text-amber-400 bg-amber-400/10 border-amber-400/25',
    },
  ];

  const maxBranchCount = Math.max(
    1,
    ...BRANCHES.map((b) => students.filter((s) => s.branch === b).length)
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-white/10 bg-[#0F0F2B] p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {item.label}
                </p>
                <p className="text-3xl font-extrabold text-white mt-1">{item.value}</p>
                <p className="text-xs text-slate-400 mt-1">{item.sub}</p>
              </div>
              <div className={`h-12 w-12 rounded-xl border flex items-center justify-center ${item.accent}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0F0F2B] p-6">
        <h2 className="text-lg font-bold text-white mb-1">Branch Enrollment Breakdown</h2>
        <p className="text-sm text-slate-400 mb-5">
          Registered students and published courses across academy programs.
        </p>

        <div className="space-y-4">
          {BRANCHES.map((branch) => {
            const studentCount = students.filter((s) => s.branch === branch).length;
            const courseCount = courses.filter((c) => c.branch === branch).length;
            const pct = Math.round((studentCount / maxBranchCount) * 100);
            return (
              <div key={branch} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-200">{branch}</span>
                  <span className="text-slate-400">
                    <strong className="text-[#00E5D1]">{studentCount}</strong> students •{' '}
                    <strong className="text-slate-200">{courseCount}</strong> courses
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#07071A] overflow-hidden border border-white/5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#00E5D1]"
                    style={{ width: `${Math.max(pct, studentCount > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

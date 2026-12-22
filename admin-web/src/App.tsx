import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  AnnouncementRow,
  CourseRow,
  ModuleRow,
  ProfileRow,
  supabase,
  TokenRow,
  VideoRow,
} from './lib/supabase';
import { LoginView } from './components/LoginView';
import { DashboardTab } from './components/DashboardTab';
import { DirectoryTab } from './components/DirectoryTab';
import { TokensTab } from './components/TokensTab';
import { CoursesTab } from './components/CoursesTab';
import { AnnouncementsTab } from './components/AnnouncementsTab';

type TabKey = 'dashboard' | 'directory' | 'tokens' | 'courses' | 'announcements';

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'directory', label: 'Directory', icon: Users },
  { key: 'tokens', label: 'Tokens', icon: KeyRound },
  { key: 'courses', label: 'Courses & Videos', icon: BookOpen },
  { key: 'announcements', label: 'Announcements', icon: Megaphone },
];

export function App() {
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [adminProfile, setAdminProfile] = useState<ProfileRow | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [refreshing, setRefreshing] = useState(false);

  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [tokens, setTokens] = useState<TokenRow[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);

  const loadAllData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [profRes, tokRes, crsRes, modRes, vidRes, annRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase
          .from('registration_tokens')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('courses')
          .select('*, teacher:profiles!courses_teacher_id_fkey(name)')
          .order('created_at', { ascending: false }),
        supabase.from('modules').select('id, course_id, title, sort_order'),
        supabase
          .from('videos')
          .select('id, course_id, module_id, title, storage_path, duration_seconds, created_at')
          .order('created_at', { ascending: false }),
        supabase
          .from('announcements')
          .select('*, author:profiles!announcements_created_by_fkey(name, role)')
          .order('created_at', { ascending: false }),
      ]);

      setProfiles((profRes.data as ProfileRow[]) || []);
      setTokens((tokRes.data as TokenRow[]) || []);
      setCourses((crsRes.data as CourseRow[]) || []);
      setModules((modRes.data as ModuleRow[]) || []);
      setVideos((vidRes.data as VideoRow[]) || []);
      setAnnouncements((annRes.data as AnnouncementRow[]) || []);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const verifySession = useCallback(
    async (userId: string | null) => {
      if (!userId) {
        setAdminProfile(null);
        setAuthChecked(true);
        return;
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error || !profile || profile.role !== 'Admin' || !profile.is_active) {
        setAuthError(
          !profile || profile.role !== 'Admin'
            ? 'Unauthorized: Admin privileges are required.'
            : 'This Admin account is deactivated.'
        );
        await supabase.auth.signOut().catch(() => {});
        setAdminProfile(null);
        setAuthChecked(true);
        return;
      }

      setAuthError(null);
      setAdminProfile(profile as ProfileRow);
      setAuthChecked(true);
      await loadAllData();
    },
    [loadAllData]
  );

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setAuthUserId(data.session?.user?.id ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) setAuthUserId(session?.user?.id ?? null);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    verifySession(authUserId);
  }, [authUserId, verifySession]);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#07071A] flex items-center justify-center text-slate-400 text-sm">
        Loading TMA Admin Panel...
      </div>
    );
  }

  if (!adminProfile) {
    return <LoginView externalError={authError} />;
  }

  return (
    <div className="min-h-screen bg-[#07071A] text-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-white/10 bg-[#0B0B22] p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <img src="/logo-white.png" alt="TMA Connect" className="h-8 object-contain" />
            <span className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED]/20 border border-[#7C3AED]/40 px-2 py-0.5 text-[10px] font-bold text-[#C4B5FD]">
              <ShieldCheck className="h-3 w-3" /> ADMIN
            </span>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#7C3AED]/25 to-[#08BDBD]/15 text-white border border-[#08BDBD]/40'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-[#00E5D1]' : ''}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 mt-6 border-t border-white/10 space-y-3">
          <div>
            <p className="text-xs font-bold text-white truncate">{adminProfile.name}</p>
            <p className="text-[11px] text-slate-400 font-mono">{adminProfile.token_code}</p>
          </div>
          <button
            onClick={() => supabase.auth.signOut()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 py-2 text-xs font-bold text-red-300 hover:bg-red-500/20 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto space-y-6">
        <header className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-white">
              {NAV_ITEMS.find((n) => n.key === activeTab)?.label}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Tech Meridian Academy • Supabase Control Plane
            </p>
          </div>

          <button
            onClick={loadAllData}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0F0F2B] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-[#00E5D1] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#00E5D1]' : ''}`} />
            {refreshing ? 'Syncing...' : 'Refresh Data'}
          </button>
        </header>

        {activeTab === 'dashboard' && (
          <DashboardTab profiles={profiles} courses={courses} videos={videos} />
        )}
        {activeTab === 'directory' && (
          <DirectoryTab profiles={profiles} onRefresh={loadAllData} />
        )}
        {activeTab === 'tokens' && <TokensTab tokens={tokens} onRefresh={loadAllData} />}
        {activeTab === 'courses' && (
          <CoursesTab
            courses={courses}
            modules={modules}
            videos={videos}
            onRefresh={loadAllData}
          />
        )}
        {activeTab === 'announcements' && (
          <AnnouncementsTab
            adminId={adminProfile.id}
            announcements={announcements}
            onRefresh={loadAllData}
          />
        )}
      </main>
    </div>
  );
}

export default App;

import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://rpqeugmokoxuzgmjupmd.supabase.co';
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_D18Ml8SZegj_gbzwGEah1w_4M40BHP_';

export const supabase = createClient(supabaseUrl, supabaseKey);

export const BRANCHES = [
  'HSE Engineering',
  'General Duty Assistant',
  'Hospital Administration',
  'Ethical Hacking',
  'SOC Analyst',
] as const;

export interface ProfileRow {
  id: string;
  role: 'Student' | 'Teacher' | 'Admin';
  token_code: string;
  branch: string;
  name: string;
  phone: string;
  is_active: boolean;
  portal_verified: boolean;
  streak_days: number;
  created_at: string;
}

export interface TokenRow {
  id: string;
  code: string;
  role: 'Student' | 'Teacher';
  branch: string | null;
  is_used: boolean;
  assigned_user_id: string | null;
  used_at: string | null;
  created_at: string;
}

export interface CourseRow {
  id: string;
  title: string;
  description: string;
  branch: string;
  teacher_id: string;
  duration_label: string;
  is_published: boolean;
  created_at: string;
  teacher?: { name: string } | null;
}

export interface ModuleRow {
  id: string;
  course_id: string;
  title: string;
  sort_order: number;
}

export interface VideoRow {
  id: string;
  course_id: string;
  module_id: string | null;
  title: string;
  storage_path: string;
  duration_seconds: number | null;
  created_at: string;
}

export interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  branch: string;
  priority: 'normal' | 'important' | 'urgent';
  created_at: string;
  author?: { name: string; role: string } | null;
}

export const Colors = {
  // Core dark navy / charcoal surfaces (matching TMA web #07071a + brand kit)
  bg: '#07071A',
  bgElevated: '#0C0F24',
  bgCard: '#11152E',
  surface: '#11152E',
  surfaceRaised: '#171C3B',
  surfaceGlass: 'rgba(255, 255, 255, 0.055)',
  surfaceGlassStrong: 'rgba(255, 255, 255, 0.09)',

  // Borders
  border: 'rgba(255, 255, 255, 0.09)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  borderAccent: 'rgba(8, 189, 189, 0.35)',

  // Brand accents
  primary: '#7C3AED',       // TMA violet/purple
  primarySoft: '#A86DB4',   // Original web TMA purple
  primaryLight: '#C084FC',
  royalBlue: '#2D3B8E',     // Original TMA royal blue
  royalBright: '#3B6FD4',   // Brand kit wordmark blue
  cyan: '#00E5D1',          // Original TMA neon cyan
  teal: '#08BDBD',          // Brand kit Shield-T teal
  tealDark: '#057A7A',

  // Semantic / completion tracking
  completed: '#22C55E',     // GREEN
  completedBg: 'rgba(34, 197, 94, 0.14)',
  inProgress: '#F59E0B',    // YELLOW / AMBER
  inProgressBg: 'rgba(245, 158, 11, 0.15)',
  notStarted: '#64748B',    // GREY
  notStartedBg: 'rgba(100, 116, 139, 0.18)',

  // Status
  danger: '#EF4444',
  dangerBg: 'rgba(239, 68, 68, 0.14)',
  info: '#38BDF8',
  infoBg: 'rgba(56, 189, 248, 0.14)',
  warning: '#FBBF24',
  gold: '#F5C518',

  // Text
  text: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.72)',
  textMuted: 'rgba(255, 255, 255, 0.48)',
  textSubtle: 'rgba(255, 255, 255, 0.32)',
  textDark: '#07071A',
} as const;

export const Gradients = {
  brand: ['#7C3AED', '#2D3B8E'] as const,
  hero: ['#0D1233', '#07071A'] as const,
  cyanTeal: ['#00E5D1', '#08BDBD'] as const,
  purpleCyan: ['#A86DB4', '#00E5D1'] as const,
  teacher: ['#2D3B8E', '#08BDBD'] as const,
  admin: ['#DC2626', '#EA580C'] as const,
  card: ['rgba(23, 28, 59, 0.95)', 'rgba(12, 15, 36, 0.95)'] as const,
  success: ['#16A34A', '#059669'] as const,
  amber: ['#D97706', '#F59E0B'] as const,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const Typography = {
  display: { fontSize: 30, fontWeight: '800' as const, letterSpacing: -0.6, lineHeight: 36 },
  h1: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.4, lineHeight: 30 },
  h2: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.3, lineHeight: 26 },
  h3: { fontSize: 16, fontWeight: '700' as const, letterSpacing: -0.1, lineHeight: 22 },
  body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  bodyMedium: { fontSize: 14, fontWeight: '500' as const, lineHeight: 20 },
  bodySemibold: { fontSize: 14, fontWeight: '600' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
  micro: { fontSize: 10, fontWeight: '700' as const, letterSpacing: 0.9, textTransform: 'uppercase' as const },
};

export const Shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 6,
  },
  glowCyan: {
    shadowColor: '#00E5D1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 8,
  },
  glowPurple: {
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.34,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const Motion = {
  spring: { damping: 18, stiffness: 210, mass: 0.9 },
  springSnappy: { damping: 20, stiffness: 320, mass: 0.8 },
  timingFast: 180,
  timingBase: 280,
  timingSlow: 480,
} as const;

export const BRANCHES = [
  'HSE Engineering',
  'General Duty Assistant',
  'Hospital Administration',
  'Ethical Hacking',
  'SOC Analyst',
] as const;

export type BranchName = (typeof BRANCHES)[number] | 'All';

export const COURSE_COVERS: Record<string, number> = {
  'HSE Engineering': require('@/assets/courses/hse.jpg'),
  'General Duty Assistant': require('@/assets/courses/gda-general.jpg'),
  'GDA NCVET': require('@/assets/courses/gda-ncvet.jpg'),
  'Hospital Administration': require('@/assets/courses/hospital-admin.jpg'),
  'Ethical Hacking': require('@/assets/courses/ethical-hacking.jpg'),
  'SOC Analyst': require('@/assets/courses/soc-analyst.jpg'),
};

export const getCourseCover = (branch: string, title = ''): number => {
  const lower = title.toLowerCase();
  if (lower.includes('ncvet')) return COURSE_COVERS['GDA NCVET'];
  if (COURSE_COVERS[branch]) return COURSE_COVERS[branch];
  if (lower.includes('hse') || lower.includes('safety')) return COURSE_COVERS['HSE Engineering'];
  if (lower.includes('hospital')) return COURSE_COVERS['Hospital Administration'];
  if (lower.includes('hack') || lower.includes('ceh')) return COURSE_COVERS['Ethical Hacking'];
  if (lower.includes('soc')) return COURSE_COVERS['SOC Analyst'];
  return COURSE_COVERS['General Duty Assistant'];
};

export const BRANCH_ACCENTS: Record<string, string> = {
  'HSE Engineering': '#F5C518',
  'General Duty Assistant': '#FF6B35',
  'Hospital Administration': '#38BDF8',
  'Ethical Hacking': '#4ADE80',
  'SOC Analyst': '#A78BFA',
  All: '#00E5D1',
};

export const BrandAssets = {
  logoWhite: require('@/assets/brand/logo-white.png'),
  logoBlue: require('@/assets/brand/logo-blue.png'),
  shieldMark: require('@/assets/brand/shield-mark.png'),
};

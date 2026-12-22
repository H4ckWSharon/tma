export type UserRole = 'Student' | 'Teacher' | 'Admin';
export type LessonStatus = 'not_started' | 'in_progress' | 'completed';

export interface UserProfile {
  _id: string;
  name: string;
  role: UserRole;
  branch: string;
  tokenCode: string;
  hasFaceCaptured?: boolean;
  isActive?: boolean;
  phone?: string;
  bio?: string;
  avatarUrl?: string;
  streakDays?: number;
  createdAt?: string;
}

export interface AuthResponse extends UserProfile {
  token: string;
}

export interface Course {
  _id: string;
  title: string;
  description?: string;
  branch: string;
  teacherId: { _id: string; name: string; branch?: string } | string;
  thumbnailUrl?: string;
  category?: string;
  durationLabel?: string;
  createdAt?: string;
}

export interface CourseModule {
  _id: string;
  courseId: string;
  title: string;
  description?: string;
  order: number;
  createdAt?: string;
}

export interface VideoLesson {
  _id: string;
  title: string;
  description?: string;
  courseId: string;
  moduleId?: string | null;
  order?: number;
  s3Key: string;
  duration?: number;
  teacherId: { _id: string; name: string } | string;
  requireQuizToComplete?: boolean;
  createdAt?: string;
}

export type MaterialType = 'pdf' | 'notes' | 'questions' | 'guide';

export interface MaterialItem {
  _id: string;
  courseId: string | { _id: string; title: string; branch: string };
  moduleId?: string | null;
  videoId?: string | null;
  title: string;
  type: MaterialType;
  description?: string;
  s3Key?: string;
  mimeType?: string;
  sizeBytes?: number;
  contentText?: string;
  createdAt?: string;
}

export interface QuizQuestionInput {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface QuizQuestionSafe {
  index: number;
  prompt: string;
  options: string[];
  correctIndex?: number;
  explanation?: string;
}

export interface QuizSummary {
  _id: string;
  title: string;
  description?: string;
  videoId: string | { _id: string; title: string };
  courseId: string | { _id: string; title: string; branch: string };
  passPercentage: number;
  questionCount: number;
  bestAttempt?: {
    percentage: number;
    passed: boolean;
    score: number;
    totalQuestions: number;
  } | null;
}

export interface QuizAttemptSummary {
  _id: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  createdAt: string;
}

export interface QuizDetail {
  _id: string;
  title: string;
  description?: string;
  videoId: string | { _id: string; title: string };
  courseId: string | { _id: string; title: string; branch: string };
  passPercentage: number;
  questions: QuizQuestionSafe[];
  attempts: QuizAttemptSummary[];
}

export interface QuizResultBreakdown {
  questionIndex: number;
  prompt: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation?: string;
}

export interface QuizSubmitResult {
  attemptId: string;
  score: number;
  wrongCount: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  passPercentage: number;
  autoSubmitted?: boolean;
  breakdown: QuizResultBreakdown[];
}

export interface AssessmentSummary {
  _id: string;
  title: string;
  description?: string;
  courseId: string | { _id: string; title: string; branch: string };
  moduleId?: string | { _id: string; title: string; order?: number } | null;
  durationMinutes: number;
  passPercentage: number;
  questionCount: number;
  stats?: {
    attemptsCount: number;
    bestPercentage: number;
    passed: boolean;
    latestScore: number;
    totalQuestions: number;
  } | null;
}

export interface AssessmentSession {
  attemptId: string;
  assessmentId: string;
  title: string;
  description?: string;
  courseTitle: string;
  moduleTitle: string;
  durationMinutes: number;
  passPercentage: number;
  startedAt: string;
  expiresAt: string;
  questions: QuizQuestionSafe[];
}

export interface VideoProgressEntry {
  watchDuration: number;
  completionPercentage: number;
  lastPositionSeconds: number;
  status: LessonStatus;
  lastWatchedAt: string;
}

export interface CourseProgressEntry {
  courseId: string;
  title: string;
  totalClasses: number;
  completedClasses: number;
  inProgressClasses: number;
  notStartedClasses: number;
  completionPercentage: number;
  lastWatchedVideo: {
    videoId: string;
    title: string;
    lastPositionSeconds: number;
    completionPercentage: number;
  } | null;
}

export interface RecentActivityItem {
  videoId: string;
  courseId: string | null;
  title: string;
  completionPercentage: number;
  lastPositionSeconds: number;
  status: LessonStatus;
  lastWatchedAt: string;
}

export interface MyProgressResponse {
  overallCompletion: number;
  totalClasses: number;
  completedClasses: number;
  inProgressClasses: number;
  streakDays: number;
  courseProgress: CourseProgressEntry[];
  videoProgress: Record<string, VideoProgressEntry>;
  recentActivity: RecentActivityItem[];
}

export interface AnnouncementItem {
  _id: string;
  title: string;
  body: string;
  branch: string;
  priority: 'normal' | 'important' | 'urgent';
  createdBy?: { name: string; role: string };
  createdAt: string;
}

export interface CourseDetailResponse {
  course: Course;
  videos: VideoLesson[];
  modules: CourseModule[];
  materials: MaterialItem[];
  quizzes: QuizSummary[];
  assessments: AssessmentSummary[];
}

export interface VideoDetailResponse {
  video: VideoLesson;
  course: { _id: string; title: string; branch: string } | null;
  materials: MaterialItem[];
  quiz: { _id: string; title: string; questionCount: number; passPercentage: number } | null;
  progress: VideoProgressEntry | null;
}

export interface TokenItem {
  _id: string;
  code: string;
  role: 'Student' | 'Teacher';
  branch?: string;
  isUsed: boolean;
  assignedUser?: { name: string };
  createdAt: string;
}

export interface AdminStats {
  students: number;
  teachers: number;
  courses: number;
  videos: number;
}

export interface AdminAnalyticsResponse extends AdminStats {
  activeStudents: number;
  branchBreakdown: { _id: string; count: number }[];
}

export interface VideoAnalyticsRecord {
  _id: string;
  studentId: { _id: string; name: string; branch: string; tokenCode?: string };
  watchDuration: number;
  completionPercentage: number;
  lastWatchedAt?: string;
}

export interface CourseStudentStat {
  studentId: string;
  name: string;
  tokenCode: string;
  branch: string;
  isActive: boolean;
  completedClasses: number;
  totalClasses: number;
  completionPercentage: number;
  totalWatchSeconds: number;
}

export interface CourseAnalyticsResponse {
  courseId: string;
  title: string;
  totalClasses: number;
  totalStudents: number;
  students: CourseStudentStat[];
}

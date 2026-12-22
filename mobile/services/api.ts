import { supabase } from './supabase';
import { secureStorage } from './storage';
import { uploadToPresignedUrl } from './mediaTransfer';
import type {
  AnnouncementItem,
  AssessmentSession,
  AssessmentSummary,
  Course,
  CourseAnalyticsResponse,
  CourseDetailResponse,
  CourseModule,
  CourseProgressEntry,
  LessonStatus,
  MaterialItem,
  MyProgressResponse,
  QuizDetail,
  QuizQuestionInput,
  QuizResultBreakdown,
  QuizSubmitResult,
  QuizSummary,
  RecentActivityItem,
  UserProfile,
  VideoAnalyticsRecord,
  VideoDetailResponse,
  VideoLesson,
  VideoProgressEntry,
} from '@/types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requireUid(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new ApiError('Session expired. Please sign in again.', 401);
  }
  return data.user.id;
}

function mapProfile(row: any): UserProfile {
  return {
    _id: row.id,
    name: row.name,
    role: row.role,
    branch: row.branch,
    tokenCode: row.token_code,
    hasFaceCaptured: Boolean(row.has_face_captured),
    isActive: row.is_active !== false,
    phone: row.phone || '',
    bio: row.bio || '',
    avatarUrl: row.avatar_url || '',
    streakDays: row.streak_days ?? 0,
    createdAt: row.created_at,
  };
}

function mapCourse(row: any): Course {
  return {
    _id: row.id,
    title: row.title,
    description: row.description || '',
    branch: row.branch,
    teacherId: row.teacher
      ? { _id: row.teacher.id, name: row.teacher.name, branch: row.teacher.branch }
      : row.teacher_id,
    thumbnailUrl: row.thumbnail_url || '',
    category: row.category || '',
    durationLabel: row.duration_label || '',
    createdAt: row.created_at,
  };
}

function mapModule(row: any): CourseModule {
  return {
    _id: row.id,
    courseId: row.course_id,
    title: row.title,
    description: row.description || '',
    order: row.sort_order ?? 0,
    createdAt: row.created_at,
  };
}

function mapVideo(row: any): VideoLesson {
  return {
    _id: row.id,
    title: row.title,
    description: row.description || '',
    courseId: row.course_id,
    moduleId: row.module_id ?? null,
    order: row.sort_order ?? 0,
    s3Key: row.storage_path,
    duration: row.duration_seconds ?? undefined,
    teacherId: row.teacher
      ? { _id: row.teacher.id, name: row.teacher.name }
      : row.teacher_id,
    requireQuizToComplete: Boolean(row.require_quiz_to_complete),
    createdAt: row.created_at,
  };
}

function mapMaterial(row: any): MaterialItem {
  return {
    _id: row.id,
    courseId: row.course
      ? { _id: row.course.id, title: row.course.title, branch: row.course.branch }
      : row.course_id,
    moduleId: row.module_id ?? null,
    videoId: row.video_id ?? null,
    title: row.title,
    type: row.type,
    description: row.description || '',
    s3Key: row.storage_path || '',
    mimeType: row.mime_type || '',
    sizeBytes: row.size_bytes ?? 0,
    contentText: row.content_text || '',
    createdAt: row.created_at,
  };
}

function mapProgress(row: any): VideoProgressEntry {
  return {
    watchDuration: row.watch_duration_seconds ?? 0,
    completionPercentage: Number(row.completion_percentage ?? 0),
    lastPositionSeconds: row.last_position_seconds ?? 0,
    status: (row.status as LessonStatus) || 'not_started',
    lastWatchedAt: row.last_watched_at || row.updated_at,
  };
}

export const authApi = {
  me: async (): Promise<UserProfile> => {
    const uid = await requireUid();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .single();
    if (error || !data) throw new ApiError(error?.message || 'Profile not found', 404);
    return mapProfile(data);
  },

  updateProfile: async (payload: {
    name?: string;
    phone?: string;
    bio?: string;
  }): Promise<UserProfile> => {
    const uid = await requireUid();
    const updates: Record<string, unknown> = {};
    if (payload.name !== undefined) updates.name = payload.name.trim();
    if (payload.phone !== undefined) updates.phone = payload.phone.trim();
    if (payload.bio !== undefined) updates.bio = payload.bio.trim();

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', uid)
      .select('*')
      .single();
    if (error || !data) throw new ApiError(error?.message || 'Failed to update profile');
    const mapped = mapProfile(data);
    await secureStorage.saveUser(mapped).catch(() => {});
    return mapped;
  },

  registerPushToken: async (pushToken: string): Promise<{ message: string }> => {
    const uid = await requireUid();
    const { error } = await supabase
      .from('profiles')
      .update({ push_token: pushToken })
      .eq('id', uid);
    if (error) throw new ApiError(error.message);
    return { message: 'Push token registered' };
  },

  uploadAvatar: async (fileUri: string, mimeType = 'image/jpeg'): Promise<UserProfile> => {
    const uid = await requireUid();
    const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
    const path = `${uid}/avatar-${Date.now()}.${ext}`;
    const { data: signed, error: signErr } = await supabase.storage
      .from('avatars')
      .createSignedUploadUrl(path);
    if (signErr || !signed?.signedUrl) {
      throw new ApiError(signErr?.message || 'Failed to prepare avatar upload');
    }

    const handle = uploadToPresignedUrl(signed.signedUrl, fileUri, mimeType);
    await handle.promise;

    const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
    const avatarUrl = pub.publicUrl;

    const { data, error } = await supabase
      .from('profiles')
      .update({ avatar_url: avatarUrl })
      .eq('id', uid)
      .select('*')
      .single();
    if (error || !data) throw new ApiError(error?.message || 'Failed to save avatar');
    const mapped = mapProfile(data);
    await secureStorage.saveUser(mapped).catch(() => {});
    return mapped;
  },
};

export const courseApi = {
  list: async (): Promise<Course[]> => {
    const { data, error } = await supabase
      .from('courses')
      .select('*, teacher:profiles!courses_teacher_id_fkey(id, name, branch)')
      .order('created_at', { ascending: false });
    if (error) throw new ApiError(error.message);
    return (data || []).map(mapCourse);
  },

  detail: async (id: string): Promise<CourseDetailResponse> => {
    const uid = await requireUid();
    const [courseRes, modulesRes, videosRes, materialsRes, quizzesRes, assessmentsRes] =
      await Promise.all([
        supabase
          .from('courses')
          .select('*, teacher:profiles!courses_teacher_id_fkey(id, name, branch)')
          .eq('id', id)
          .single(),
        supabase
          .from('modules')
          .select('*')
          .eq('course_id', id)
          .order('sort_order', { ascending: true }),
        supabase
          .from('videos')
          .select('*, teacher:profiles!videos_teacher_id_fkey(id, name)')
          .eq('course_id', id)
          .order('sort_order', { ascending: true }),
        supabase
          .from('materials')
          .select('*, course:courses(id, title, branch)')
          .eq('course_id', id)
          .order('created_at', { ascending: false }),
        supabase
          .from('quizzes')
          .select('*, video:videos(id, title), course:courses(id, title, branch)')
          .eq('course_id', id)
          .order('created_at', { ascending: false }),
        supabase
          .from('assessments')
          .select('*, course:courses(id, title, branch), module:modules(id, title, sort_order)')
          .eq('course_id', id)
          .order('created_at', { ascending: false }),
      ]);

    if (courseRes.error || !courseRes.data) {
      throw new ApiError(courseRes.error?.message || 'Course not found', 404);
    }

    const quizIds = (quizzesRes.data || []).map((q: any) => q.id);
    const assessmentIds = (assessmentsRes.data || []).map((a: any) => a.id);

    const [quizAttemptsRes, assessmentAttemptsRes] = await Promise.all([
      quizIds.length
        ? supabase
            .from('quiz_attempts')
            .select('quiz_id, percentage, passed, score, total_questions')
            .eq('student_id', uid)
            .in('quiz_id', quizIds)
        : Promise.resolve({ data: [] as any[], error: null }),
      assessmentIds.length
        ? supabase
            .from('assessment_attempts')
            .select('assessment_id, percentage, passed, score, total_questions, created_at')
            .eq('student_id', uid)
            .eq('status', 'submitted')
            .in('assessment_id', assessmentIds)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] as any[], error: null }),
    ]);

    const bestQuizMap = new Map<string, any>();
    for (const att of quizAttemptsRes.data || []) {
      const prev = bestQuizMap.get(att.quiz_id);
      if (!prev || Number(att.percentage) > prev.percentage) {
        bestQuizMap.set(att.quiz_id, {
          percentage: Number(att.percentage),
          passed: Boolean(att.passed),
          score: att.score,
          totalQuestions: att.total_questions,
        });
      }
    }

    const assessStatsMap = new Map<string, any>();
    for (const att of assessmentAttemptsRes.data || []) {
      const prev = assessStatsMap.get(att.assessment_id);
      const pct = Number(att.percentage);
      if (!prev) {
        assessStatsMap.set(att.assessment_id, {
          attemptsCount: 1,
          bestPercentage: pct,
          passed: Boolean(att.passed),
          latestScore: att.score,
          totalQuestions: att.total_questions,
        });
      } else {
        prev.attemptsCount += 1;
        if (pct > prev.bestPercentage) prev.bestPercentage = pct;
        if (att.passed) prev.passed = true;
      }
    }

    return {
      course: mapCourse(courseRes.data),
      modules: (modulesRes.data || []).map(mapModule),
      videos: (videosRes.data || []).map(mapVideo),
      materials: (materialsRes.data || []).map(mapMaterial),
      quizzes: (quizzesRes.data || []).map((q: any) => ({
        _id: q.id,
        title: q.title,
        description: q.description || '',
        videoId: q.video ? { _id: q.video.id, title: q.video.title } : q.video_id,
        courseId: q.course
          ? { _id: q.course.id, title: q.course.title, branch: q.course.branch }
          : q.course_id,
        passPercentage: q.pass_percentage ?? 60,
        questionCount: q.question_count ?? (q.questions?.length || 0),
        bestAttempt: bestQuizMap.get(q.id) || null,
      })),
      assessments: (assessmentsRes.data || []).map((a: any) => ({
        _id: a.id,
        title: a.title,
        description: a.description || '',
        courseId: a.course
          ? { _id: a.course.id, title: a.course.title, branch: a.course.branch }
          : a.course_id,
        moduleId: a.module
          ? { _id: a.module.id, title: a.module.title, order: a.module.sort_order }
          : a.module_id,
        durationMinutes: a.duration_minutes ?? 20,
        passPercentage: a.pass_percentage ?? 60,
        questionCount: a.question_count ?? (a.questions?.length || 0),
        stats: assessStatsMap.get(a.id) || null,
      })),
    };
  },

  create: async (payload: {
    title: string;
    description?: string;
    branch: string;
    durationLabel?: string;
  }): Promise<Course> => {
    const uid = await requireUid();
    const { data, error } = await supabase
      .from('courses')
      .insert({
        title: payload.title.trim(),
        description: payload.description?.trim() || '',
        branch: payload.branch,
        duration_label: payload.durationLabel?.trim() || '',
        teacher_id: uid,
        is_published: true,
      })
      .select('*, teacher:profiles!courses_teacher_id_fkey(id, name, branch)')
      .single();
    if (error || !data) throw new ApiError(error?.message || 'Failed to create course');
    return mapCourse(data);
  },

  remove: async (id: string): Promise<{ message: string }> => {
    const { error } = await supabase.from('courses').delete().eq('id', id);
    if (error) throw new ApiError(error.message);
    return { message: 'Course deleted' };
  },
};

export const moduleApi = {
  listByCourse: async (courseId: string): Promise<CourseModule[]> => {
    const { data, error } = await supabase
      .from('modules')
      .select('*')
      .eq('course_id', courseId)
      .order('sort_order', { ascending: true });
    if (error) throw new ApiError(error.message);
    return (data || []).map(mapModule);
  },

  create: async (payload: {
    courseId: string;
    title: string;
    description?: string;
    order?: number;
  }): Promise<CourseModule> => {
    const uid = await requireUid();
    const { data, error } = await supabase
      .from('modules')
      .insert({
        course_id: payload.courseId,
        title: payload.title.trim(),
        description: payload.description?.trim() || '',
        sort_order: payload.order ?? 0,
        created_by: uid,
      })
      .select('*')
      .single();
    if (error || !data) throw new ApiError(error?.message || 'Failed to create module');
    return mapModule(data);
  },

  remove: async (id: string): Promise<{ message: string }> => {
    const { error } = await supabase.from('modules').delete().eq('id', id);
    if (error) throw new ApiError(error.message);
    return { message: 'Module deleted' };
  },
};

export const videoApi = {
  detail: async (id: string): Promise<VideoDetailResponse> => {
    const uid = await requireUid();
    const [videoRes, materialsRes, quizRes, progressRes] = await Promise.all([
      supabase
        .from('videos')
        .select(
          '*, teacher:profiles!videos_teacher_id_fkey(id, name), course:courses(id, title, branch)'
        )
        .eq('id', id)
        .single(),
      supabase
        .from('materials')
        .select('*, course:courses(id, title, branch)')
        .eq('video_id', id)
        .order('created_at', { ascending: false }),
      supabase
        .from('quizzes')
        .select('id, title, question_count, pass_percentage')
        .eq('video_id', id)
        .eq('is_published', true)
        .limit(1)
        .maybeSingle(),
      supabase
        .from('video_progress')
        .select('*')
        .eq('video_id', id)
        .eq('student_id', uid)
        .maybeSingle(),
    ]);

    if (videoRes.error || !videoRes.data) {
      throw new ApiError(videoRes.error?.message || 'Video not found', 404);
    }

    const row: any = videoRes.data;
    return {
      video: mapVideo(row),
      course: row.course
        ? { _id: row.course.id, title: row.course.title, branch: row.course.branch }
        : null,
      materials: (materialsRes.data || []).map(mapMaterial),
      quiz: quizRes.data
        ? {
            _id: quizRes.data.id,
            title: quizRes.data.title,
            questionCount: quizRes.data.question_count ?? 0,
            passPercentage: quizRes.data.pass_percentage ?? 60,
          }
        : null,
      progress: progressRes.data ? mapProgress(progressRes.data) : null,
    };
  },

  streamUrl: async (
    id: string
  ): Promise<{ videoUrl: string; title: string; duration?: number }> => {
    const { data: video, error } = await supabase
      .from('videos')
      .select('storage_path, title, duration_seconds')
      .eq('id', id)
      .single();
    if (error || !video) throw new ApiError(error?.message || 'Video not found', 404);

    const { data: signed, error: signErr } = await supabase.storage
      .from('videos')
      .createSignedUrl(video.storage_path, 3600);
    if (signErr || !signed?.signedUrl) {
      throw new ApiError(signErr?.message || 'Failed to generate signed video URL');
    }

    return {
      videoUrl: signed.signedUrl,
      title: video.title,
      duration: video.duration_seconds ?? undefined,
    };
  },

  getUploadUrl: async (
    filename: string,
    _contentType: string
  ): Promise<{ uploadUrl: string; key: string }> => {
    const uid = await requireUid();
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'lesson.mp4';
    const path = `${uid}/${Date.now()}-${safeName}`;
    const { data, error } = await supabase.storage
      .from('videos')
      .createSignedUploadUrl(path);
    if (error || !data?.signedUrl) {
      throw new ApiError(error?.message || 'Failed to create upload URL');
    }
    return { uploadUrl: data.signedUrl, key: data.path };
  },

  createRecord: async (payload: {
    title: string;
    description?: string;
    courseId: string;
    moduleId?: string | null;
    duration?: number;
    s3Key: string;
    requireQuizToComplete?: boolean;
  }): Promise<VideoLesson> => {
    const uid = await requireUid();
    const { data, error } = await supabase
      .from('videos')
      .insert({
        title: payload.title.trim(),
        description: payload.description?.trim() || '',
        course_id: payload.courseId,
        module_id: payload.moduleId || null,
        duration_seconds: payload.duration ?? null,
        storage_path: payload.s3Key,
        require_quiz_to_complete: Boolean(payload.requireQuizToComplete),
        teacher_id: uid,
      })
      .select('*, teacher:profiles!videos_teacher_id_fkey(id, name)')
      .single();
    if (error || !data) throw new ApiError(error?.message || 'Failed to save video record');
    return mapVideo(data);
  },

  remove: async (id: string): Promise<{ message: string }> => {
    const { data: video } = await supabase
      .from('videos')
      .select('storage_path')
      .eq('id', id)
      .maybeSingle();
    if (video?.storage_path) {
      await supabase.storage.from('videos').remove([video.storage_path]).catch(() => {});
    }
    const { error } = await supabase.from('videos').delete().eq('id', id);
    if (error) throw new ApiError(error.message);
    return { message: 'Video deleted' };
  },
};

export const materialApi = {
  list: async (params?: {
    courseId?: string;
    videoId?: string;
    moduleId?: string;
  }): Promise<MaterialItem[]> => {
    let query = supabase
      .from('materials')
      .select('*, course:courses(id, title, branch)')
      .order('created_at', { ascending: false });

    if (params?.courseId) query = query.eq('course_id', params.courseId);
    if (params?.videoId) query = query.eq('video_id', params.videoId);
    if (params?.moduleId) query = query.eq('module_id', params.moduleId);

    const { data, error } = await query;
    if (error) throw new ApiError(error.message);
    return (data || []).map(mapMaterial);
  },

  getUploadUrl: async (
    filename: string,
    _contentType: string
  ): Promise<{ uploadUrl: string; key: string }> => {
    const uid = await requireUid();
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'material.pdf';
    const path = `${uid}/${Date.now()}-${safeName}`;
    const { data, error } = await supabase.storage
      .from('materials')
      .createSignedUploadUrl(path);
    if (error || !data?.signedUrl) {
      throw new ApiError(error?.message || 'Failed to create material upload URL');
    }
    return { uploadUrl: data.signedUrl, key: data.path };
  },

  create: async (payload: {
    courseId: string;
    moduleId?: string | null;
    videoId?: string | null;
    title: string;
    type: 'pdf' | 'notes' | 'questions' | 'guide';
    description?: string;
    s3Key?: string;
    mimeType?: string;
    sizeBytes?: number;
    contentText?: string;
  }): Promise<MaterialItem> => {
    const uid = await requireUid();
    const { data, error } = await supabase
      .from('materials')
      .insert({
        course_id: payload.courseId,
        module_id: payload.moduleId || null,
        video_id: payload.videoId || null,
        title: payload.title.trim(),
        type: payload.type,
        description: payload.description?.trim() || '',
        storage_path: payload.s3Key || '',
        mime_type: payload.mimeType || '',
        size_bytes: payload.sizeBytes ?? 0,
        content_text: payload.contentText || '',
        uploaded_by: uid,
      })
      .select('*, course:courses(id, title, branch)')
      .single();
    if (error || !data) throw new ApiError(error?.message || 'Failed to save material');
    return mapMaterial(data);
  },

  getDownloadUrl: async (
    id: string
  ): Promise<{
    url: string | null;
    contentText?: string;
    title: string;
    mimeType?: string;
    type: string;
  }> => {
    const { data: mat, error } = await supabase
      .from('materials')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !mat) throw new ApiError(error?.message || 'Material not found', 404);

    let signedUrl: string | null = null;
    if (mat.storage_path) {
      const { data: signed, error: signErr } = await supabase.storage
        .from('materials')
        .createSignedUrl(mat.storage_path, 3600);
      if (signErr) throw new ApiError(signErr.message);
      signedUrl = signed?.signedUrl || null;
    }

    return {
      url: signedUrl,
      contentText: mat.content_text || '',
      title: mat.title,
      mimeType: mat.mime_type || '',
      type: mat.type,
    };
  },

  remove: async (id: string): Promise<{ message: string }> => {
    const { data: mat } = await supabase
      .from('materials')
      .select('storage_path')
      .eq('id', id)
      .maybeSingle();
    if (mat?.storage_path) {
      await supabase.storage.from('materials').remove([mat.storage_path]).catch(() => {});
    }
    const { error } = await supabase.from('materials').delete().eq('id', id);
    if (error) throw new ApiError(error.message);
    return { message: 'Material deleted' };
  },
};

export const analyticsApi = {
  myProgress: async (): Promise<MyProgressResponse> => {
    const uid = await requireUid();
    const [profileRes, coursesRes, videosRes, progressRes] = await Promise.all([
      supabase.from('profiles').select('streak_days').eq('id', uid).single(),
      supabase.from('courses').select('id, title').order('created_at', { ascending: false }),
      supabase.from('videos').select('id, title, course_id'),
      supabase.from('video_progress').select('*').eq('student_id', uid),
    ]);

    const courses = coursesRes.data || [];
    const videos = videosRes.data || [];
    const progressRows = progressRes.data || [];

    const videoProgressMap: Record<string, VideoProgressEntry> = {};
    for (const row of progressRows) {
      videoProgressMap[row.video_id] = mapProgress(row);
    }

    const videosByCourse = new Map<string, any[]>();
    const videoById = new Map<string, any>();
    for (const v of videos) {
      videoById.set(v.id, v);
      const list = videosByCourse.get(v.course_id) || [];
      list.push(v);
      videosByCourse.set(v.course_id, list);
    }

    let completedClasses = 0;
    let inProgressClasses = 0;

    const courseProgress: CourseProgressEntry[] = courses.map((c: any) => {
      const cVideos = videosByCourse.get(c.id) || [];
      let completed = 0;
      let inProgress = 0;
      let notStarted = 0;
      let latestProg: {
        videoId: string;
        title: string;
        lastPositionSeconds: number;
        completionPercentage: number;
        ts: number;
      } | null = null;

      for (const v of cVideos) {
        const p = videoProgressMap[v.id];
        if (!p || p.status === 'not_started') {
          notStarted += 1;
        } else if (p.status === 'completed') {
          completed += 1;
        } else {
          inProgress += 1;
        }

        if (p) {
          const ts = new Date(p.lastWatchedAt).getTime();
          if (!latestProg || ts > latestProg.ts) {
            latestProg = {
              videoId: v.id,
              title: v.title,
              lastPositionSeconds: p.lastPositionSeconds,
              completionPercentage: p.completionPercentage,
              ts,
            };
          }
        }
      }

      completedClasses += completed;
      inProgressClasses += inProgress;
      const total = cVideos.length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

      return {
        courseId: c.id,
        title: c.title,
        totalClasses: total,
        completedClasses: completed,
        inProgressClasses: inProgress,
        notStartedClasses: notStarted,
        completionPercentage: pct,
        lastWatchedVideo: latestProg
          ? {
              videoId: latestProg.videoId,
              title: latestProg.title,
              lastPositionSeconds: latestProg.lastPositionSeconds,
              completionPercentage: latestProg.completionPercentage,
            }
          : null,
      };
    });

    const totalClasses = videos.length;
    const overallCompletion =
      totalClasses > 0 ? Math.round((completedClasses / totalClasses) * 100) : 0;

    const recentActivity: RecentActivityItem[] = progressRows
      .slice()
      .sort(
        (a: any, b: any) =>
          new Date(b.last_watched_at).getTime() - new Date(a.last_watched_at).getTime()
      )
      .slice(0, 10)
      .map((row: any) => {
        const v = videoById.get(row.video_id);
        return {
          videoId: row.video_id,
          courseId: v?.course_id || null,
          title: v?.title || 'Recorded Lesson',
          completionPercentage: Number(row.completion_percentage ?? 0),
          lastPositionSeconds: row.last_position_seconds ?? 0,
          status: (row.status as LessonStatus) || 'not_started',
          lastWatchedAt: row.last_watched_at,
        };
      });

    return {
      overallCompletion,
      totalClasses,
      completedClasses,
      inProgressClasses,
      streakDays: profileRes.data?.streak_days ?? 0,
      courseProgress,
      videoProgress: videoProgressMap,
      recentActivity,
    };
  },

  updateWatchTime: async (payload: {
    videoId: string;
    watchDuration: number;
    completionPercentage: number;
    lastPositionSeconds: number;
  }): Promise<void> => {
    const pct = Math.max(0, Math.min(100, Number(payload.completionPercentage || 0)));
    const { error } = await supabase.rpc('update_video_progress', {
      p_video_id: payload.videoId,
      p_watch_duration_seconds: Math.max(0, Math.round(payload.watchDuration)),
      p_completion_percentage: pct,
      p_last_position_seconds: Math.max(0, Math.round(payload.lastPositionSeconds)),
    });
    if (error) throw new ApiError(error.message);
  },

  byVideo: async (videoId: string): Promise<VideoAnalyticsRecord[]> => {
    const { data, error } = await supabase
      .from('video_progress')
      .select('*, student:profiles!video_progress_student_id_fkey(id, name, branch, token_code)')
      .eq('video_id', videoId)
      .order('last_watched_at', { ascending: false });
    if (error) throw new ApiError(error.message);
    return (data || []).map((row: any) => ({
      _id: row.id,
      studentId: {
        _id: row.student?.id || row.student_id,
        name: row.student?.name || 'Student',
        branch: row.student?.branch || '',
        tokenCode: row.student?.token_code || '',
      },
      watchDuration: row.watch_duration_seconds ?? 0,
      completionPercentage: Number(row.completion_percentage ?? 0),
      lastWatchedAt: row.last_watched_at,
    }));
  },

  byCourse: async (courseId: string): Promise<CourseAnalyticsResponse> => {
    const [courseRes, videosRes, studentsRes] = await Promise.all([
      supabase.from('courses').select('id, title, branch').eq('id', courseId).single(),
      supabase.from('videos').select('id').eq('course_id', courseId),
      supabase
        .from('profiles')
        .select('id, name, token_code, branch, is_active')
        .eq('role', 'Student'),
    ]);

    if (courseRes.error || !courseRes.data) {
      throw new ApiError(courseRes.error?.message || 'Course not found', 404);
    }

    const videoIds = (videosRes.data || []).map((v: any) => v.id);
    const totalClasses = videoIds.length;
    const branch = courseRes.data.branch;
    const eligibleStudents = (studentsRes.data || []).filter(
      (s: any) => branch === 'All' || s.branch === branch || s.branch === 'All'
    );

    const progressRes = videoIds.length
      ? await supabase
          .from('video_progress')
          .select('student_id, status, watch_duration_seconds')
          .in('video_id', videoIds)
      : { data: [] as any[], error: null };

    const byStudent = new Map<string, { completed: number; watchSec: number }>();
    for (const row of progressRes.data || []) {
      const entry = byStudent.get(row.student_id) || { completed: 0, watchSec: 0 };
      if (row.status === 'completed') entry.completed += 1;
      entry.watchSec += row.watch_duration_seconds ?? 0;
      byStudent.set(row.student_id, entry);
    }

    return {
      courseId: courseRes.data.id,
      title: courseRes.data.title,
      totalClasses,
      totalStudents: eligibleStudents.length,
      students: eligibleStudents.map((s: any) => {
        const stat = byStudent.get(s.id) || { completed: 0, watchSec: 0 };
        return {
          studentId: s.id,
          name: s.name,
          tokenCode: s.token_code,
          branch: s.branch,
          isActive: s.is_active !== false,
          completedClasses: stat.completed,
          totalClasses,
          completionPercentage:
            totalClasses > 0 ? Math.round((stat.completed / totalClasses) * 100) : 0,
          totalWatchSeconds: stat.watchSec,
        };
      }),
    };
  },
};

export const quizApi = {
  list: async (params?: { courseId?: string; videoId?: string }): Promise<QuizSummary[]> => {
    const uid = await requireUid();
    let query = supabase
      .from('quizzes')
      .select('*, video:videos(id, title), course:courses(id, title, branch)')
      .order('created_at', { ascending: false });

    if (params?.courseId) query = query.eq('course_id', params.courseId);
    if (params?.videoId) query = query.eq('video_id', params.videoId);

    const { data, error } = await query;
    if (error) throw new ApiError(error.message);

    const quizIds = (data || []).map((q: any) => q.id);
    const { data: attempts } = quizIds.length
      ? await supabase
          .from('quiz_attempts')
          .select('quiz_id, percentage, passed, score, total_questions')
          .eq('student_id', uid)
          .in('quiz_id', quizIds)
      : { data: [] as any[] };

    const bestMap = new Map<string, any>();
    for (const att of attempts || []) {
      const prev = bestMap.get(att.quiz_id);
      if (!prev || Number(att.percentage) > prev.percentage) {
        bestMap.set(att.quiz_id, {
          percentage: Number(att.percentage),
          passed: Boolean(att.passed),
          score: att.score,
          totalQuestions: att.total_questions,
        });
      }
    }

    return (data || []).map((q: any) => ({
      _id: q.id,
      title: q.title,
      description: q.description || '',
      videoId: q.video ? { _id: q.video.id, title: q.video.title } : q.video_id,
      courseId: q.course
        ? { _id: q.course.id, title: q.course.title, branch: q.course.branch }
        : q.course_id,
      passPercentage: q.pass_percentage ?? 60,
      questionCount: q.question_count ?? (q.questions?.length || 0),
      bestAttempt: bestMap.get(q.id) || null,
    }));
  },

  detail: async (id: string): Promise<QuizDetail> => {
    const uid = await requireUid();
    const [quizRes, attemptsRes] = await Promise.all([
      supabase
        .from('quizzes')
        .select('*, video:videos(id, title), course:courses(id, title, branch)')
        .eq('id', id)
        .single(),
      supabase
        .from('quiz_attempts')
        .select('id, score, total_questions, percentage, passed, created_at')
        .eq('quiz_id', id)
        .eq('student_id', uid)
        .order('created_at', { ascending: false }),
    ]);

    if (quizRes.error || !quizRes.data) {
      throw new ApiError(quizRes.error?.message || 'Quiz not found', 404);
    }

    const q: any = quizRes.data;
    const rawQuestions = Array.isArray(q.questions) ? q.questions : [];
    return {
      _id: q.id,
      title: q.title,
      description: q.description || '',
      videoId: q.video ? { _id: q.video.id, title: q.video.title } : q.video_id,
      courseId: q.course
        ? { _id: q.course.id, title: q.course.title, branch: q.course.branch }
        : q.course_id,
      passPercentage: q.pass_percentage ?? 60,
      questions: rawQuestions.map((item: any, index: number) => ({
        index,
        prompt: item.prompt,
        options: item.options || [],
      })),
      attempts: (attemptsRes.data || []).map((a: any) => ({
        _id: a.id,
        score: a.score,
        totalQuestions: a.total_questions,
        percentage: Number(a.percentage),
        passed: Boolean(a.passed),
        createdAt: a.created_at,
      })),
    };
  },

  create: async (payload: {
    title: string;
    description?: string;
    videoId: string;
    courseId: string;
    moduleId?: string | null;
    passPercentage?: number;
    questions: QuizQuestionInput[];
  }): Promise<{ _id: string }> => {
    const { data, error } = await supabase.rpc('teacher_create_quiz', {
      p_course_id: payload.courseId,
      p_video_id: payload.videoId,
      p_title: payload.title,
      p_questions: payload.questions,
      p_description: payload.description || '',
      p_module_id: payload.moduleId || null,
      p_pass_percentage: payload.passPercentage ?? 60,
      p_is_published: true,
    });
    if (error) throw new ApiError(error.message);
    return { _id: String(data) };
  },

  submit: async (id: string, answers: number[]): Promise<QuizSubmitResult> => {
    const [quizRes, rpcRes] = await Promise.all([
      supabase.from('quizzes').select('questions, pass_percentage').eq('id', id).single(),
      supabase.rpc('submit_quiz_attempt', {
        p_quiz_id: id,
        p_selected_indices: answers,
      }),
    ]);

    if (rpcRes.error || !rpcRes.data) {
      throw new ApiError(rpcRes.error?.message || 'Failed to submit quiz');
    }

    const res: any = rpcRes.data;
    const rawQuestions = Array.isArray(quizRes.data?.questions) ? quizRes.data.questions : [];
    const gradedAnswers: any[] = Array.isArray(res.answers) ? res.answers : [];
    const breakdown: QuizResultBreakdown[] = gradedAnswers.map((a: any, idx: number) => {
      const q = rawQuestions[a.questionIndex ?? idx] || {};
      return {
        questionIndex: a.questionIndex ?? idx,
        prompt: q.prompt || `Question ${idx + 1}`,
        options: q.options || [],
        selectedIndex: a.selectedIndex ?? -1,
        correctIndex: a.correctIndex ?? 0,
        isCorrect: Boolean(a.isCorrect),
        explanation: a.explanation || '',
      };
    });

    const totalQuestions = res.total_questions ?? breakdown.length;
    const score = res.score ?? 0;

    return {
      attemptId: res.attempt_id,
      score,
      wrongCount: Math.max(0, totalQuestions - score),
      totalQuestions,
      percentage: Number(res.percentage ?? 0),
      passed: Boolean(res.passed),
      passPercentage: quizRes.data?.pass_percentage ?? 60,
      breakdown,
    };
  },

  remove: async (id: string): Promise<{ message: string }> => {
    const { error } = await supabase.from('quizzes').delete().eq('id', id);
    if (error) throw new ApiError(error.message);
    return { message: 'Quiz deleted' };
  },
};

export const assessmentApi = {
  list: async (params?: { courseId?: string; moduleId?: string }): Promise<AssessmentSummary[]> => {
    const uid = await requireUid();
    let query = supabase
      .from('assessments')
      .select('*, course:courses(id, title, branch), module:modules(id, title, sort_order)')
      .order('created_at', { ascending: false });

    if (params?.courseId) query = query.eq('course_id', params.courseId);
    if (params?.moduleId) query = query.eq('module_id', params.moduleId);

    const { data, error } = await query;
    if (error) throw new ApiError(error.message);

    const ids = (data || []).map((a: any) => a.id);
    const { data: attempts } = ids.length
      ? await supabase
          .from('assessment_attempts')
          .select('assessment_id, percentage, passed, score, total_questions, created_at')
          .eq('student_id', uid)
          .eq('status', 'submitted')
          .in('assessment_id', ids)
          .order('created_at', { ascending: false })
      : { data: [] as any[] };

    const statsMap = new Map<string, any>();
    for (const att of attempts || []) {
      const prev = statsMap.get(att.assessment_id);
      const pct = Number(att.percentage);
      if (!prev) {
        statsMap.set(att.assessment_id, {
          attemptsCount: 1,
          bestPercentage: pct,
          passed: Boolean(att.passed),
          latestScore: att.score,
          totalQuestions: att.total_questions,
        });
      } else {
        prev.attemptsCount += 1;
        if (pct > prev.bestPercentage) prev.bestPercentage = pct;
        if (att.passed) prev.passed = true;
      }
    }

    return (data || []).map((a: any) => ({
      _id: a.id,
      title: a.title,
      description: a.description || '',
      courseId: a.course
        ? { _id: a.course.id, title: a.course.title, branch: a.course.branch }
        : a.course_id,
      moduleId: a.module
        ? { _id: a.module.id, title: a.module.title, order: a.module.sort_order }
        : a.module_id,
      durationMinutes: a.duration_minutes ?? 20,
      passPercentage: a.pass_percentage ?? 60,
      questionCount: a.question_count ?? (a.questions?.length || 0),
      stats: statsMap.get(a.id) || null,
    }));
  },

  start: async (id: string): Promise<AssessmentSession> => {
    const [assessRes, rpcRes] = await Promise.all([
      supabase
        .from('assessments')
        .select('*, course:courses(id, title), module:modules(id, title)')
        .eq('id', id)
        .single(),
      supabase.rpc('start_assessment_attempt', { p_assessment_id: id }),
    ]);

    if (assessRes.error || !assessRes.data) {
      throw new ApiError(assessRes.error?.message || 'Assessment not found', 404);
    }
    if (rpcRes.error || !rpcRes.data) {
      throw new ApiError(rpcRes.error?.message || 'Failed to start assessment');
    }

    const a: any = assessRes.data;
    const session: any = rpcRes.data;
    const rawQuestions = Array.isArray(a.questions) ? a.questions : [];

    return {
      attemptId: session.attempt_id,
      assessmentId: a.id,
      title: a.title,
      description: a.description || '',
      courseTitle: a.course?.title || 'Course',
      moduleTitle: a.module?.title || 'Module Assessment',
      durationMinutes: session.duration_minutes ?? a.duration_minutes ?? 20,
      passPercentage: a.pass_percentage ?? 60,
      startedAt: session.started_at,
      expiresAt: session.expires_at,
      questions: rawQuestions.map((q: any, index: number) => ({
        index,
        prompt: q.prompt,
        options: q.options || [],
      })),
    };
  },

  submit: async (
    id: string,
    payload: { attemptId: string; answers: number[]; autoSubmitted?: boolean }
  ): Promise<QuizSubmitResult> => {
    const [assessRes, rpcRes] = await Promise.all([
      supabase.from('assessments').select('questions, pass_percentage').eq('id', id).single(),
      supabase.rpc('submit_assessment_attempt', {
        p_attempt_id: payload.attemptId,
        p_selected_indices: payload.answers,
        p_auto_submitted: Boolean(payload.autoSubmitted),
      }),
    ]);

    if (rpcRes.error || !rpcRes.data) {
      throw new ApiError(rpcRes.error?.message || 'Failed to submit assessment');
    }

    const res: any = rpcRes.data;
    const rawQuestions = Array.isArray(assessRes.data?.questions) ? assessRes.data.questions : [];
    const gradedAnswers: any[] = Array.isArray(res.answers) ? res.answers : [];
    const breakdown: QuizResultBreakdown[] = gradedAnswers.map((a: any, idx: number) => {
      const q = rawQuestions[a.questionIndex ?? idx] || {};
      return {
        questionIndex: a.questionIndex ?? idx,
        prompt: q.prompt || `Question ${idx + 1}`,
        options: q.options || [],
        selectedIndex: a.selectedIndex ?? -1,
        correctIndex: a.correctIndex ?? 0,
        isCorrect: Boolean(a.isCorrect),
        explanation: a.explanation || '',
      };
    });

    const totalQuestions = res.total_questions ?? breakdown.length;
    const score = res.score ?? 0;

    return {
      attemptId: res.attempt_id,
      score,
      wrongCount: Math.max(0, totalQuestions - score),
      totalQuestions,
      percentage: Number(res.percentage ?? 0),
      passed: Boolean(res.passed),
      passPercentage: assessRes.data?.pass_percentage ?? 60,
      autoSubmitted: Boolean(res.auto_submitted),
      breakdown,
    };
  },

  history: async (id: string): Promise<any[]> => {
    const uid = await requireUid();
    const { data, error } = await supabase
      .from('assessment_attempts')
      .select('id, score, total_questions, percentage, passed, submitted_at, created_at')
      .eq('assessment_id', id)
      .eq('student_id', uid)
      .eq('status', 'submitted')
      .order('created_at', { ascending: false });
    if (error) throw new ApiError(error.message);
    return (data || []).map((a: any) => ({
      _id: a.id,
      score: a.score,
      totalQuestions: a.total_questions,
      percentage: Number(a.percentage),
      passed: Boolean(a.passed),
      submittedAt: a.submitted_at,
      createdAt: a.created_at,
    }));
  },

  create: async (payload: {
    title: string;
    description?: string;
    courseId: string;
    moduleId?: string | null;
    durationMinutes: number;
    passPercentage?: number;
    questions: QuizQuestionInput[];
  }): Promise<{ _id: string }> => {
    const { data, error } = await supabase.rpc('teacher_create_assessment', {
      p_course_id: payload.courseId,
      p_title: payload.title,
      p_questions: payload.questions,
      p_description: payload.description || '',
      p_module_id: payload.moduleId || null,
      p_duration_minutes: payload.durationMinutes,
      p_pass_percentage: payload.passPercentage ?? 60,
      p_is_published: true,
    });
    if (error) throw new ApiError(error.message);
    return { _id: String(data) };
  },

  remove: async (id: string): Promise<{ message: string }> => {
    const { error } = await supabase.from('assessments').delete().eq('id', id);
    if (error) throw new ApiError(error.message);
    return { message: 'Assessment deleted' };
  },
};

export const announcementApi = {
  list: async (): Promise<AnnouncementItem[]> => {
    const { data, error } = await supabase
      .from('announcements')
      .select('*, author:profiles!announcements_created_by_fkey(name, role)')
      .order('created_at', { ascending: false });
    if (error) throw new ApiError(error.message);
    return (data || []).map((row: any) => ({
      _id: row.id,
      title: row.title,
      body: row.body,
      branch: row.branch,
      priority: row.priority || 'normal',
      createdBy: row.author ? { name: row.author.name, role: row.author.role } : undefined,
      createdAt: row.created_at,
    }));
  },

  create: async (payload: {
    title: string;
    body: string;
    branch?: string;
    courseId?: string | null;
    priority?: 'normal' | 'important' | 'urgent';
  }): Promise<AnnouncementItem> => {
    const uid = await requireUid();
    const { data, error } = await supabase
      .from('announcements')
      .insert({
        title: payload.title.trim(),
        body: payload.body.trim(),
        branch: payload.branch || 'All',
        course_id: payload.courseId || null,
        priority: payload.priority || 'normal',
        created_by: uid,
      })
      .select('*, author:profiles!announcements_created_by_fkey(name, role)')
      .single();
    if (error || !data) throw new ApiError(error?.message || 'Failed to post announcement');
    supabase.functions
      .invoke('send-announcement-push', { body: { announcement_id: data.id } })
      .catch(() => {});
    return {
      _id: data.id,
      title: data.title,
      body: data.body,
      branch: data.branch,
      priority: data.priority || 'normal',
      createdBy: data.author ? { name: data.author.name, role: data.author.role } : undefined,
      createdAt: data.created_at,
    };
  },

  update: async (
    id: string,
    payload: {
      title?: string;
      body?: string;
      branch?: string;
      priority?: 'normal' | 'important' | 'urgent';
    }
  ): Promise<AnnouncementItem> => {
    const updates: Record<string, unknown> = {};
    if (payload.title !== undefined) updates.title = payload.title.trim();
    if (payload.body !== undefined) updates.body = payload.body.trim();
    if (payload.branch !== undefined) updates.branch = payload.branch;
    if (payload.priority !== undefined) updates.priority = payload.priority;

    const { data, error } = await supabase
      .from('announcements')
      .update(updates)
      .eq('id', id)
      .select('*, author:profiles!announcements_created_by_fkey(name, role)')
      .single();
    if (error || !data) throw new ApiError(error?.message || 'Failed to update announcement');
    supabase.functions
      .invoke('send-announcement-push', { body: { announcement_id: data.id } })
      .catch(() => {});
    return {
      _id: data.id,
      title: data.title,
      body: data.body,
      branch: data.branch,
      priority: data.priority || 'normal',
      createdBy: data.author ? { name: data.author.name, role: data.author.role } : undefined,
      createdAt: data.created_at,
    };
  },

  remove: async (id: string): Promise<{ message: string }> => {
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) throw new ApiError(error.message);
    return { message: 'Announcement deleted' };
  },
};

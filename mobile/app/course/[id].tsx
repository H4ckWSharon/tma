import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  Award,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  FileText,
  HelpCircle,
  Layers,
  Play,
  PlayCircle,
  User,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { AnimatedButton } from '@/components/AnimatedButton';
import { ProgressRing } from '@/components/ProgressRing';
import { ProgressBar } from '@/components/ProgressBar';
import { LessonStatusBadge, PillBadge } from '@/components/StatusBadge';
import { EmptyState } from '@/components/EmptyState';
import { DashboardSkeleton } from '@/components/Shimmer';
import { analyticsApi, courseApi } from '@/services/api';
import {
  CourseDetailResponse,
  LessonStatus,
  MyProgressResponse,
  VideoLesson,
} from '@/types';
import {
  BRANCH_ACCENTS,
  Colors,
  getCourseCover,
  Radius,
} from '@/theme/tokens';
import { formatDuration, formatFileSize } from '@/utils/format';

interface ModuleGroup {
  id: string;
  title: string;
  description?: string;
  videos: VideoLesson[];
}

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [detail, setDetail] = useState<CourseDetailResponse | null>(null);
  const [progress, setProgress] = useState<MyProgressResponse | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCourse = useCallback(
    async (isRefresh = false) => {
      if (!id) return;
      if (isRefresh) setRefreshing(true);
      else if (!detail) setLoading(true);
      setError(null);

      try {
        const [d, prog] = await Promise.all([
          courseApi.detail(id),
          analyticsApi.myProgress(),
        ]);
        setDetail(d);
        setProgress(prog);

        // Expand all modules by default on initial load
        setExpandedModules((prev) => {
          if (Object.keys(prev).length > 0) return prev;
          const init: Record<string, boolean> = { unassigned: true };
          for (const m of d.modules || []) init[m._id] = true;
          return init;
        });
      } catch (err: any) {
        setError(err?.message || 'Unable to load course details.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useFocusEffect(
    useCallback(() => {
      loadCourse();
    }, [loadCourse])
  );

  const moduleGroups: ModuleGroup[] = useMemo(() => {
    if (!detail) return [];
    const sortedModules = [...(detail.modules || [])].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    );
    const knownModuleIds = new Set(sortedModules.map((m) => m._id));

    const groups: ModuleGroup[] = sortedModules.map((m, idx) => ({
      id: m._id,
      title: `Module ${String(idx + 1).padStart(2, '0')} · ${m.title}`,
      description: m.description,
      videos: (detail.videos || [])
        .filter((v) => v.moduleId === m._id)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    }));

    const unassignedVideos = (detail.videos || [])
      .filter((v) => !v.moduleId || !knownModuleIds.has(v.moduleId))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    if (unassignedVideos.length > 0 || groups.length === 0) {
      groups.push({
        id: 'unassigned',
        title: groups.length === 0 ? 'Recorded Classes' : 'Additional Classes',
        videos: unassignedVideos,
      });
    }

    return groups;
  }, [detail]);

  const videoProgressMap = progress?.videoProgress || {};

  const getVideoStatus = (videoId: string): { status: LessonStatus; pct: number } => {
    const vp = videoProgressMap[videoId];
    if (!vp) return { status: 'not_started', pct: 0 };
    return { status: vp.status, pct: vp.completionPercentage || 0 };
  };

  const courseStats = useMemo(() => {
    const videos = detail?.videos || [];
    let completed = 0;
    let inProgress = 0;
    let notStarted = 0;

    for (const v of videos) {
      const st = getVideoStatus(v._id).status;
      if (st === 'completed') completed++;
      else if (st === 'in_progress') inProgress++;
      else notStarted++;
    }

    const total = videos.length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, notStarted, pct };
  }, [detail, videoProgressMap]);

  const courseProgEntry = progress?.courseProgress?.find((c) => c.courseId === id);
  const resumeTarget =
    courseProgEntry?.lastWatchedVideo?.videoId || detail?.videos?.[0]?._id || null;

  const toggleModule = (modId: string) => {
    Haptics.selectionAsync().catch(() => {});
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const course = detail?.course;
  const accent = BRANCH_ACCENTS[course?.branch || 'All'] || Colors.cyan;
  const instructor =
    course && typeof course.teacherId === 'object'
      ? course.teacherId?.name
      : 'Instructor';

  return (
    <ScreenWrapper accentOrb={accent}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadCourse(true)}
            tintColor={Colors.cyan}
          />
        }
      >
        {/* Top Navigation Row */}
        <View style={styles.navBar}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={Colors.text} />
          </Pressable>
          <Text numberOfLines={1} style={styles.navTitle}>
            {course?.title || 'Course Curriculum'}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        {loading ? (
          <View style={{ paddingHorizontal: 18 }}>
            <DashboardSkeleton />
          </View>
        ) : error || !course ? (
          <View style={{ paddingHorizontal: 18, paddingTop: 12 }}>
            <EmptyState
              icon={<BookOpen size={28} color={Colors.danger} />}
              title="Could Not Load Course"
              subtitle={error || 'This course may have been removed or belongs to another branch.'}
              actionLabel="Retry"
              onAction={() => loadCourse()}
            />
          </View>
        ) : (
          <View style={styles.content}>
            {/* Hero Cover Card */}
            <AnimatedCard style={styles.heroCard}>
              <View style={styles.heroCoverWrap}>
                <Image
                  source={getCourseCover(course.branch, course.title)}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
                <LinearGradient
                  colors={['rgba(7,7,26,0.2)', 'rgba(12,15,36,0.96)']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.heroOverlay}>
                  <PillBadge label={course.branch} color={accent} />
                  <Text style={styles.heroTitle}>{course.title}</Text>
                  <View style={styles.instructorRow}>
                    <User size={14} color={Colors.cyan} />
                    <Text style={styles.instructorText}>Uploaded by {instructor}</Text>
                    <Text style={styles.dotSep}>•</Text>
                    <Layers size={14} color={Colors.primaryLight} />
                    <Text style={styles.instructorText}>
                      {Math.max(detail?.modules?.length || 0, moduleGroups.length)} Modules
                    </Text>
                  </View>
                </View>
              </View>

              {course.description ? (
                <Text style={styles.description}>{course.description}</Text>
              ) : null}

              {/* Completion Ring & Legend */}
              <View style={styles.progressPanel}>
                <ProgressRing
                  progress={courseStats.pct}
                  size={84}
                  strokeWidth={8}
                  label="Course"
                />
                <View style={{ flex: 1, gap: 8 }}>
                  <Text style={styles.progressHeadline}>
                    {courseStats.completed} / {courseStats.total} Classes Completed
                  </Text>
                  <View style={styles.legendRow}>
                    <View style={[styles.statusPill, { backgroundColor: Colors.completedBg }]}>
                      <View style={[styles.statusDot, { backgroundColor: Colors.completed }]} />
                      <Text style={[styles.statusText, { color: Colors.completed }]}>
                        {courseStats.completed} Done
                      </Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: Colors.inProgressBg }]}>
                      <View style={[styles.statusDot, { backgroundColor: Colors.inProgress }]} />
                      <Text style={[styles.statusText, { color: Colors.inProgress }]}>
                        {courseStats.inProgress} Active
                      </Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: Colors.notStartedBg }]}>
                      <View style={[styles.statusDot, { backgroundColor: Colors.notStarted }]} />
                      <Text style={[styles.statusText, { color: Colors.notStarted }]}>
                        {courseStats.notStarted} Pending
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {resumeTarget ? (
                <AnimatedButton
                  title={
                    courseProgEntry?.lastWatchedVideo
                      ? `Resume: ${courseProgEntry.lastWatchedVideo.title}`
                      : 'Start First Class'
                  }
                  variant="cyan"
                  icon={<Play size={16} color={Colors.textDark} fill={Colors.textDark} />}
                  onPress={() => router.push(`/lesson/${resumeTarget}`)}
                />
              ) : null}
            </AnimatedCard>

            {/* Curriculum Modules & Classes */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Curriculum & Classes</Text>
              {moduleGroups.map((group, gIdx) => {
                const isOpen = expandedModules[group.id] ?? true;
                const total = group.videos.length;
                const done = group.videos.filter(
                  (v) => getVideoStatus(v._id).status === 'completed'
                ).length;
                const modPct = total > 0 ? Math.round((done / total) * 100) : 0;

                return (
                  <AnimatedCard
                    key={group.id}
                    delay={50 + gIdx * 40}
                    style={styles.moduleCard}
                  >
                    <Pressable
                      onPress={() => toggleModule(group.id)}
                      style={styles.moduleHeader}
                    >
                      <View style={{ flex: 1, gap: 6 }}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.moduleTitle}>{group.title}</Text>
                          {isOpen ? (
                            <ChevronUp size={18} color={Colors.textMuted} />
                          ) : (
                            <ChevronDown size={18} color={Colors.textMuted} />
                          )}
                        </View>
                        {group.description ? (
                          <Text style={styles.moduleDesc}>{group.description}</Text>
                        ) : null}
                        <View style={styles.rowBetween}>
                          <Text style={styles.moduleMeta}>
                            Module Progress: {modPct}% ({done} / {total} Classes Completed)
                          </Text>
                        </View>
                        <ProgressBar progress={modPct} height={6} />
                      </View>
                    </Pressable>

                    {isOpen && (
                      <View style={styles.lessonList}>
                        {group.videos.length === 0 ? (
                          <Text style={styles.emptyModText}>
                            No recorded classes added to this module yet.
                          </Text>
                        ) : (
                          group.videos.map((video, vIdx) => {
                            const { status, pct } = getVideoStatus(video._id);
                            const linkedQuiz = (detail.quizzes || []).find((q) => {
                              const qVid =
                                typeof q.videoId === 'object' ? q.videoId._id : q.videoId;
                              return qVid === video._id;
                            });

                            return (
                              <Pressable
                                key={video._id}
                                onPress={() => router.push(`/lesson/${video._id}`)}
                                style={({ pressed }) => [
                                  styles.lessonRow,
                                  pressed && { backgroundColor: Colors.surfaceRaised },
                                ]}
                              >
                                <View
                                  style={[
                                    styles.lessonIndex,
                                    {
                                      borderColor:
                                        status === 'completed'
                                          ? Colors.completed
                                          : status === 'in_progress'
                                          ? Colors.inProgress
                                          : Colors.borderStrong,
                                    },
                                  ]}
                                >
                                  <Text style={styles.lessonIndexText}>{vIdx + 1}</Text>
                                </View>

                                <View style={{ flex: 1, gap: 5 }}>
                                  <Text style={styles.lessonTitle}>{video.title}</Text>
                                  <View style={styles.lessonMetaRow}>
                                    <LessonStatusBadge status={status} />
                                    {video.duration ? (
                                      <View style={styles.durationPill}>
                                        <Clock size={11} color={Colors.textMuted} />
                                        <Text style={styles.durationText}>
                                          {formatDuration(video.duration)}
                                        </Text>
                                      </View>
                                    ) : null}
                                    {linkedQuiz ? (
                                      <View style={styles.quizChip}>
                                        <HelpCircle size={11} color={Colors.primaryLight} />
                                        <Text style={styles.quizChipText}>
                                          {linkedQuiz.questionCount}Q Quiz
                                        </Text>
                                      </View>
                                    ) : null}
                                    {pct > 0 && pct < 100 ? (
                                      <Text style={styles.pctSmall}>{pct}%</Text>
                                    ) : null}
                                  </View>
                                </View>

                                <PlayCircle size={22} color={Colors.cyan} />
                              </Pressable>
                            );
                          })
                        )}
                      </View>
                    )}
                  </AnimatedCard>
                );
              })}
            </View>

            {/* Course Study Materials */}
            {(detail.materials?.length ?? 0) > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  Study Materials & PDFs ({detail.materials.length})
                </Text>
                {detail.materials.map((mat, idx) => (
                  <AnimatedCard
                    key={mat._id}
                    delay={idx * 40}
                    onPress={() => router.push(`/material/${mat._id}`)}
                    style={styles.resourceRow}
                  >
                    <View style={styles.docBox}>
                      <FileText size={19} color={Colors.cyan} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <PillBadge label={mat.type} color={Colors.primaryLight} />
                      <Text style={styles.resourceTitle}>{mat.title}</Text>
                      {mat.sizeBytes ? (
                        <Text style={styles.resourceMeta}>
                          {formatFileSize(mat.sizeBytes)}
                        </Text>
                      ) : null}
                    </View>
                    <ChevronRight size={18} color={Colors.textMuted} />
                  </AnimatedCard>
                ))}
              </View>
            )}

            {/* Module Assessments */}
            {(detail.assessments?.length ?? 0) > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  Module Assessments ({detail.assessments.length})
                </Text>
                {detail.assessments.map((exam, idx) => (
                  <AnimatedCard
                    key={exam._id}
                    delay={idx * 40}
                    onPress={() => router.push(`/module-test/${exam._id}`)}
                    style={styles.resourceRow}
                  >
                    <View
                      style={[
                        styles.docBox,
                        { backgroundColor: 'rgba(124,58,237,0.18)' },
                      ]}
                    >
                      <Award size={19} color={Colors.primaryLight} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={styles.resourceTitle}>{exam.title}</Text>
                      <Text style={styles.resourceMeta}>
                        {exam.questionCount} Questions • {exam.durationMinutes} min timer • Pass{' '}
                        {exam.passPercentage}%
                      </Text>
                    </View>
                    <PillBadge label="Start" color={Colors.cyan} />
                  </AnimatedCard>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: 48,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    flex: 1,
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: 18,
    gap: 20,
  },
  heroCard: {
    padding: 0,
    overflow: 'hidden',
    gap: 14,
    paddingBottom: 16,
  },
  heroCoverWrap: {
    height: 185,
    justifyContent: 'flex-end',
  },
  heroOverlay: {
    padding: 16,
    gap: 8,
  },
  heroTitle: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  instructorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  instructorText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  dotSep: {
    color: Colors.textMuted,
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  progressPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 16,
    padding: 14,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  progressHeadline: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  moduleCard: {
    padding: 0,
    overflow: 'hidden',
  },
  moduleHeader: {
    padding: 16,
    backgroundColor: Colors.surfaceRaised,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  moduleTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
  },
  moduleDesc: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  moduleMeta: {
    color: Colors.cyan,
    fontSize: 11,
    fontWeight: '700',
  },
  lessonList: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  emptyModText: {
    color: Colors.textMuted,
    fontSize: 12,
    padding: 16,
    textAlign: 'center',
  },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  lessonIndex: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    backgroundColor: Colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonIndexText: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  lessonTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  lessonMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: Colors.bgElevated,
  },
  durationText: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  quizChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(124,58,237,0.18)',
  },
  quizChipText: {
    color: Colors.primaryLight,
    fontSize: 10,
    fontWeight: '700',
  },
  pctSmall: {
    color: Colors.inProgress,
    fontSize: 11,
    fontWeight: '800',
  },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  docBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(8,189,189,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resourceTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  resourceMeta: {
    color: Colors.textMuted,
    fontSize: 11,
  },
});

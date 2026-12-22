import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Award,
  Bell,
  BookOpen,
  ChevronRight,
  ClipboardList,
  FileText,
  Flame,
  Play,
  Sparkles,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { ProgressRing } from '@/components/ProgressRing';
import { ProgressBar } from '@/components/ProgressBar';
import { DashboardSkeleton } from '@/components/Shimmer';
import { EmptyState } from '@/components/EmptyState';
import { LessonStatusBadge, PillBadge } from '@/components/StatusBadge';
import {
  analyticsApi,
  announcementApi,
  assessmentApi,
  courseApi,
  materialApi,
} from '@/services/api';
import { prefsStorage } from '@/services/storage';
import { useAuth } from '@/store/AuthContext';
import { useLiveSync, useNotifications } from '@/store/NotificationContext';
import {
  AnnouncementItem,
  AssessmentSummary,
  Course,
  MaterialItem,
  MyProgressResponse,
} from '@/types';
import {
  BRANCH_ACCENTS,
  BrandAssets,
  Colors,
  getCourseCover,
  Radius,
} from '@/theme/tokens';
import { formatRelativeDate, getGreeting, getInitials } from '@/utils/format';

export default function StudentHomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { unreadCount, markAnnouncementsRead } = useNotifications();

  const [courses, setCourses] = useState<Course[]>([]);
  const [progress, setProgress] = useState<MyProgressResponse | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [cList, prog, ann, mat, assm] = await Promise.all([
        courseApi.list(),
        analyticsApi.myProgress(),
        announcementApi.list(),
        materialApi.list(),
        assessmentApi.list(),
      ]);
      setCourses(cList);
      setProgress(prog);
      setAnnouncements(ann.slice(0, 3));
      setMaterials(mat.slice(0, 4));
      setAssessments(assm.slice(0, 3));
      prefsStorage.cacheJson('tma_student_courses_cache', cList);
    } catch (err: any) {
      const cached = await prefsStorage.readCachedJson<Course[]>('tma_student_courses_cache');
      if (cached) setCourses(cached);
      setError(err?.message || 'Unable to sync dashboard right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const initialLoaded = React.useRef(false);
  const syncDashboard = useCallback(() => {
    const isInitial = !initialLoaded.current;
    initialLoaded.current = true;
    loadDashboard(!isInitial);
  }, [loadDashboard]);

  useLiveSync(
    ['courses', 'modules', 'videos', 'materials', 'assessments', 'announcements'],
    syncDashboard
  );

  const branchAccent = BRANCH_ACCENTS[user?.branch || 'All'] || Colors.cyan;
  const continueItem = progress?.recentActivity?.[0] || null;
  const streak = progress?.streakDays || user?.streakDays || 0;

  return (
    <ScreenWrapper accentOrb={branchAccent}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadDashboard(true)}
            tintColor={Colors.cyan}
          />
        }
      >
        {/* Top Brand & Profile Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Image source={BrandAssets.logoWhite} style={styles.logo} contentFit="contain" />
            <Text style={styles.greeting}>
              {getGreeting()}, {user?.name?.split(' ')[0] || 'Student'}
            </Text>
            <PillBadge label={user?.branch || 'Enrolled Scholar'} color={branchAccent} />
          </View>

          <View style={styles.rightCluster}>
            <Pressable
              onPress={() => {
                markAnnouncementsRead();
                loadDashboard(true);
              }}
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: Colors.surface,
                borderWidth: 1,
                borderColor: unreadCount > 0 ? 'rgba(239,68,68,0.5)' : Colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Notifications"
            >
              <Bell size={17} color={unreadCount > 0 ? Colors.text : Colors.textSecondary} />
              {unreadCount > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    minWidth: 18,
                    height: 18,
                    borderRadius: 9,
                    paddingHorizontal: 4,
                    backgroundColor: '#EF4444',
                    borderWidth: 1.5,
                    borderColor: Colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 9.5, fontWeight: '800' }}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
            <View style={styles.streakPill}>
              <Flame size={15} color={Colors.gold} />
              <Text style={styles.streakText}>{streak}d</Text>
            </View>
            <Pressable
              onPress={() => router.push('/(student)/profile')}
              style={styles.avatar}
              accessibilityLabel="Open profile"
            >
              {user?.avatarUrl ? (
                <Image
                  source={{ uri: user.avatarUrl }}
                  style={{ width: 42, height: 42, borderRadius: 21 }}
                  contentFit="cover"
                />
              ) : (
                <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
              )}
            </Pressable>
          </View>
        </View>

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {error ? (
              <AnimatedCard highlight="rgba(239,68,68,0.4)" style={styles.errCard}>
                <Text style={styles.errText}>{error}</Text>
                <Pressable onPress={() => loadDashboard()}>
                  <Text style={styles.retryLink}>Retry</Text>
                </Pressable>
              </AnimatedCard>
            ) : null}

            {/* Overall Completion Hero Card */}
            <AnimatedCard delay={40} style={styles.heroCard}>
              <LinearGradient
                colors={['rgba(45,59,142,0.5)', 'rgba(17,21,46,0.95)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.heroRow}>
                <View style={{ flex: 1, gap: 10 }}>
                  <View style={styles.heroBadge}>
                    <Sparkles size={12} color={Colors.cyan} />
                    <Text style={styles.heroBadgeText}>OVERALL PROGRESS</Text>
                  </View>
                  <Text style={styles.heroTitle}>
                    {progress?.completedClasses ?? 0} / {progress?.totalClasses ?? 0} Classes Completed
                  </Text>
                  <View style={styles.statusBreakdown}>
                    <View style={styles.legendItem}>
                      <View style={[styles.dot, { backgroundColor: Colors.completed }]} />
                      <Text style={styles.legendText}>{progress?.completedClasses ?? 0} Done</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.dot, { backgroundColor: Colors.inProgress }]} />
                      <Text style={styles.legendText}>{progress?.inProgressClasses ?? 0} Active</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.dot, { backgroundColor: Colors.notStarted }]} />
                      <Text style={styles.legendText}>
                        {Math.max(
                          0,
                          (progress?.totalClasses ?? 0) -
                            (progress?.completedClasses ?? 0) -
                            (progress?.inProgressClasses ?? 0)
                        )}{' '}
                        Pending
                      </Text>
                    </View>
                  </View>
                </View>

                <ProgressRing
                  progress={progress?.overallCompletion ?? 0}
                  size={92}
                  strokeWidth={9}
                  label="Done"
                />
              </View>
            </AnimatedCard>

            {/* Continue Learning */}
            {continueItem ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Continue Learning</Text>
                <AnimatedCard
                  delay={80}
                  highlight={Colors.borderAccent}
                  onPress={() => router.push(`/lesson/${continueItem.videoId}`)}
                  style={styles.continueCard}
                >
                  <View style={styles.playCircle}>
                    <Play size={20} color={Colors.textDark} fill={Colors.textDark} />
                  </View>
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={styles.rowBetween}>
                      <LessonStatusBadge status={continueItem.status} />
                      <Text style={styles.timeMeta}>
                        {formatRelativeDate(continueItem.lastWatchedAt)}
                      </Text>
                    </View>
                    <Text numberOfLines={1} style={styles.continueTitle}>
                      {continueItem.title}
                    </Text>
                    <ProgressBar progress={continueItem.completionPercentage} height={6} />
                  </View>
                </AnimatedCard>
              </View>
            ) : null}

            {/* Enrolled Courses */}
            <View style={styles.section}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Enrolled Courses ({courses.length})</Text>
                <Pressable onPress={() => router.push('/(student)/courses')}>
                  <Text style={styles.seeAll}>See All</Text>
                </Pressable>
              </View>

              {courses.length === 0 ? (
                <EmptyState
                  icon={<BookOpen size={26} color={Colors.cyan} />}
                  title="No Courses Published Yet"
                  subtitle={`Your instructor hasn't published courses for ${user?.branch || 'your branch'} yet.`}
                />
              ) : (
                <View style={{ gap: 12 }}>
                  {courses.slice(0, 3).map((course, idx) => {
                    const cp = progress?.courseProgress?.find(
                      (c) => c.courseId === course._id
                    );
                    const pct = cp?.completionPercentage ?? 0;
                    const teacherName =
                      typeof course.teacherId === 'object'
                        ? course.teacherId?.name
                        : 'TMA Instructor';
                    return (
                      <AnimatedCard
                        key={course._id}
                        delay={100 + idx * 50}
                        onPress={() => router.push(`/course/${course._id}`)}
                        style={styles.courseCard}
                      >
                        <Image
                          source={getCourseCover(course.branch, course.title)}
                          style={styles.courseThumb}
                          contentFit="cover"
                        />
                        <View style={styles.courseBody}>
                          <Text numberOfLines={1} style={styles.courseTitle}>
                            {course.title}
                          </Text>
                          <Text numberOfLines={1} style={styles.courseTeacher}>
                            By {teacherName} • {cp?.totalClasses ?? 0} Classes
                          </Text>
                          <View style={{ gap: 5, marginTop: 4 }}>
                            <View style={styles.rowBetween}>
                              <Text style={styles.pctLabel}>
                                {cp?.completedClasses ?? 0}/{cp?.totalClasses ?? 0} completed
                              </Text>
                              <Text style={styles.pctVal}>{pct}%</Text>
                            </View>
                            <ProgressBar progress={pct} height={6} />
                          </View>
                        </View>
                        <ChevronRight size={18} color={Colors.textMuted} />
                      </AnimatedCard>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Upcoming Assessments */}
            <View style={styles.section}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Module Assessments</Text>
                <Pressable onPress={() => router.push('/(student)/assessments')}>
                  <Text style={styles.seeAll}>View All</Text>
                </Pressable>
              </View>
              {assessments.length === 0 ? (
                <AnimatedCard style={styles.compactInfo}>
                  <ClipboardList size={18} color={Colors.primaryLight} />
                  <Text style={styles.compactInfoText}>
                    No timed module assessments scheduled right now.
                  </Text>
                </AnimatedCard>
              ) : (
                assessments.map((a) => (
                  <AnimatedCard
                    key={a._id}
                    onPress={() => router.push(`/module-test/${a._id}`)}
                    style={styles.rowCard}
                  >
                    <View style={[styles.iconBox, { backgroundColor: 'rgba(124,58,237,0.18)' }]}>
                      <Award size={18} color={Colors.primaryLight} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={styles.itemTitle}>
                        {a.title}
                      </Text>
                      <Text style={styles.itemSub}>
                        {a.questionCount} Questions • {a.durationMinutes} mins
                      </Text>
                    </View>
                    <PillBadge
                      label={a.stats?.passed ? `Passed ${a.stats.bestPercentage}%` : 'Start'}
                      color={a.stats?.passed ? Colors.completed : Colors.cyan}
                    />
                  </AnimatedCard>
                ))
              )}
            </View>

            {/* Announcements */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Academy Announcements</Text>
              {announcements.length === 0 ? (
                <AnimatedCard style={styles.compactInfo}>
                  <Bell size={18} color={Colors.cyan} />
                  <Text style={styles.compactInfoText}>
                    No new announcements for {user?.branch || 'your branch'}.
                  </Text>
                </AnimatedCard>
              ) : (
                announcements.map((ann) => (
                  <AnimatedCard key={ann._id} style={{ gap: 6 }}>
                    <View style={styles.rowBetween}>
                      <PillBadge
                        label={ann.priority}
                        color={
                          ann.priority === 'urgent'
                            ? Colors.danger
                            : ann.priority === 'important'
                            ? Colors.inProgress
                            : Colors.cyan
                        }
                      />
                      <Text style={styles.timeMeta}>{formatRelativeDate(ann.createdAt)}</Text>
                    </View>
                    <Text style={styles.itemTitle}>{ann.title}</Text>
                    <Text style={styles.annBody}>{ann.body}</Text>
                  </AnimatedCard>
                ))
              )}
            </View>

            {/* Recently Uploaded Study Materials */}
            {materials.length > 0 && (
              <View style={styles.section}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionTitle}>Recent Study Materials</Text>
                  <Pressable onPress={() => router.push('/(student)/learning')}>
                    <Text style={styles.seeAll}>Library</Text>
                  </Pressable>
                </View>
                {materials.map((m) => (
                  <AnimatedCard
                    key={m._id}
                    onPress={() => router.push(`/material/${m._id}`)}
                    style={styles.rowCard}
                  >
                    <View style={[styles.iconBox, { backgroundColor: 'rgba(8,189,189,0.14)' }]}>
                      <FileText size={18} color={Colors.cyan} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={styles.itemTitle}>
                        {m.title}
                      </Text>
                      <Text style={styles.itemSub}>
                        {m.type.toUpperCase()} • {formatRelativeDate(m.createdAt)}
                      </Text>
                    </View>
                    <ChevronRight size={17} color={Colors.textMuted} />
                  </AnimatedCard>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 112,
    gap: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  logo: {
    width: 132,
    height: 32,
    marginLeft: -4,
  },
  greeting: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(245,197,24,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245,197,24,0.35)',
  },
  streakText: {
    color: Colors.gold,
    fontSize: 12,
    fontWeight: '800',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.cyan,
  },
  avatarText: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  errCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  errText: { color: '#FCA5A5', fontSize: 12, flex: 1, marginRight: 8 },
  retryLink: { color: Colors.cyan, fontSize: 12, fontWeight: '700' },
  heroCard: {
    overflow: 'hidden',
    padding: 18,
    borderColor: Colors.borderStrong,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroBadgeText: {
    color: Colors.cyan,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statusBreakdown: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { color: Colors.textSecondary, fontSize: 11, fontWeight: '600' },
  section: { gap: 10 },
  sectionTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  seeAll: { color: Colors.cyan, fontSize: 12, fontWeight: '700' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  continueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  playCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  timeMeta: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  courseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  courseThumb: {
    width: 76,
    height: 76,
    borderRadius: Radius.md,
  },
  courseBody: {
    flex: 1,
    gap: 3,
  },
  courseTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  courseTeacher: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  pctLabel: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  pctVal: {
    color: Colors.cyan,
    fontSize: 11,
    fontWeight: '800',
  },
  compactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
  },
  compactInfoText: {
    color: Colors.textMuted,
    fontSize: 12,
    flex: 1,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  itemSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  annBody: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
});

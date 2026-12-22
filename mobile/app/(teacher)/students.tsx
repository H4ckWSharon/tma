import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BarChart3, Clock, PlayCircle, Users } from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { ProgressBar } from '@/components/ProgressBar';
import { PillBadge } from '@/components/StatusBadge';
import { EmptyState } from '@/components/EmptyState';
import { DashboardSkeleton } from '@/components/Shimmer';
import { analyticsApi, courseApi } from '@/services/api';
import {
  Course,
  CourseAnalyticsResponse,
  VideoAnalyticsRecord,
  VideoLesson,
} from '@/types';
import { Colors, Radius } from '@/theme/tokens';
import { formatDurationLabel, formatRelativeDate, getInitials } from '@/utils/format';

export default function TeacherStudentsScreen() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [viewMode, setViewMode] = useState<'students' | 'videos'>('students');
  const [courseAnalytics, setCourseAnalytics] = useState<CourseAnalyticsResponse | null>(null);
  const [videos, setVideos] = useState<VideoLesson[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string>('');
  const [videoLogs, setVideoLogs] = useState<VideoAnalyticsRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCourses = useCallback(async () => {
    try {
      const list = await courseApi.list();
      setCourses(list);
      if (list.length > 0) {
        setSelectedCourseId((prev) => prev || list[0]._id);
      } else {
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  }, []);

  const loadCourseStats = useCallback(async (courseId: string) => {
    if (!courseId) return;
    try {
      const [stats, detail] = await Promise.all([
        analyticsApi.byCourse(courseId).catch(() => null),
        courseApi.detail(courseId).catch(() => null),
      ]);
      setCourseAnalytics(stats);
      const vids = detail?.videos || [];
      setVideos(vids);
      setSelectedVideoId(vids[0]?._id || '');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  useEffect(() => {
    if (selectedCourseId) loadCourseStats(selectedCourseId);
  }, [selectedCourseId, loadCourseStats]);

  useEffect(() => {
    if (viewMode === 'videos' && selectedVideoId) {
      analyticsApi
        .byVideo(selectedVideoId)
        .then(setVideoLogs)
        .catch(() => setVideoLogs([]));
    }
  }, [viewMode, selectedVideoId]);

  const onRefresh = () => {
    setRefreshing(true);
    if (selectedCourseId) loadCourseStats(selectedCourseId);
    else loadCourses();
  };

  const avgCompletion = courseAnalytics?.students.length
    ? Math.round(
        courseAnalytics.students.reduce((s, st) => s + st.completionPercentage, 0) /
          courseAnalytics.students.length
      )
    : 0;

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.cyan} />
        }
      >
        <View>
          <Text style={styles.heading}>Student Analytics</Text>
          <Text style={styles.sub}>Track class completion & recorded video watch performance</Text>
        </View>

        {loading ? (
          <DashboardSkeleton />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={<Users size={26} color={Colors.cyan} />}
            title="No Assigned Courses"
            subtitle="Create a course first to monitor student progress and watch-time analytics."
          />
        ) : (
          <>
            {/* Course Selector */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {courses.map((c) => (
                <Pressable
                  key={c._id}
                  onPress={() => setSelectedCourseId(c._id)}
                  style={[styles.chip, selectedCourseId === c._id && styles.chipActive]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.chipText, selectedCourseId === c._id && styles.chipTextActive]}
                  >
                    {c.title}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Summary Metrics */}
            <View style={styles.statsRow}>
              <AnimatedCard style={styles.statBox}>
                <Users size={16} color={Colors.cyan} />
                <Text style={styles.statVal}>{courseAnalytics?.totalStudents ?? 0}</Text>
                <Text style={styles.statLbl}>Students</Text>
              </AnimatedCard>
              <AnimatedCard style={styles.statBox}>
                <BarChart3 size={16} color={Colors.completed} />
                <Text style={styles.statVal}>{avgCompletion}%</Text>
                <Text style={styles.statLbl}>Avg Completion</Text>
              </AnimatedCard>
              <AnimatedCard style={styles.statBox}>
                <PlayCircle size={16} color={Colors.primaryLight} />
                <Text style={styles.statVal}>{courseAnalytics?.totalClasses ?? videos.length}</Text>
                <Text style={styles.statLbl}>Classes</Text>
              </AnimatedCard>
            </View>

            {/* Mode Switch */}
            <View style={styles.segment}>
              <Pressable
                onPress={() => setViewMode('students')}
                style={[styles.segBtn, viewMode === 'students' && styles.segBtnActive]}
              >
                <Text style={[styles.segText, viewMode === 'students' && styles.segTextActive]}>
                  Student Progress
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setViewMode('videos')}
                style={[styles.segBtn, viewMode === 'videos' && styles.segBtnActive]}
              >
                <Text style={[styles.segText, viewMode === 'videos' && styles.segTextActive]}>
                  Video Watch Logs
                </Text>
              </Pressable>
            </View>

            {/* Student Progress Mode */}
            {viewMode === 'students' ? (
              courseAnalytics && courseAnalytics.students.length > 0 ? (
                <View style={{ gap: 10 }}>
                  {courseAnalytics.students.map((st) => {
                    const barColor =
                      st.completionPercentage >= 80
                        ? Colors.completed
                        : st.completionPercentage > 0
                        ? Colors.inProgress
                        : Colors.notStarted;
                    return (
                      <AnimatedCard key={st.studentId} style={{ gap: 10, padding: 14 }}>
                        <View style={styles.row}>
                          <View style={styles.avatar}>
                            <Text style={styles.avatarText}>{getInitials(st.name)}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.studentName}>{st.name}</Text>
                            <Text style={styles.studentMeta}>
                              {st.tokenCode} • {st.branch}
                            </Text>
                          </View>
                          <PillBadge label={`${st.completionPercentage}%`} color={barColor} />
                        </View>
                        <ProgressBar progress={st.completionPercentage} color={barColor} height={6} />
                        <View style={styles.metaFooter}>
                          <Text style={styles.footerText}>
                            {st.completedClasses} / {st.totalClasses} Classes Completed
                          </Text>
                          <View style={styles.timeBadge}>
                            <Clock size={12} color={Colors.textMuted} />
                            <Text style={styles.footerText}>
                              {formatDurationLabel(st.totalWatchSeconds)}
                            </Text>
                          </View>
                        </View>
                      </AnimatedCard>
                    );
                  })}
                </View>
              ) : (
                <EmptyState
                  icon={<Users size={24} color={Colors.textMuted} />}
                  title="No Enrolled Students Yet"
                  subtitle="Students in this course's branch will appear here once registered."
                />
              )
            ) : (
              /* Video Watch Logs Mode */
              <View style={{ gap: 12 }}>
                {videos.length === 0 ? (
                  <EmptyState
                    icon={<PlayCircle size={24} color={Colors.textMuted} />}
                    title="No Recorded Classes"
                    subtitle="Upload videos in Content Studio to view per-class watch analytics."
                  />
                ) : (
                  <>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                      {videos.map((v) => (
                        <Pressable
                          key={v._id}
                          onPress={() => setSelectedVideoId(v._id)}
                          style={[styles.chip, selectedVideoId === v._id && styles.chipActive]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[styles.chipText, selectedVideoId === v._id && styles.chipTextActive]}
                          >
                            {v.title}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>

                    {videoLogs.length === 0 ? (
                      <EmptyState
                        icon={<BarChart3 size={24} color={Colors.textMuted} />}
                        title="No Watch Activity Yet"
                        subtitle="No students have streamed this recorded class yet."
                      />
                    ) : (
                      videoLogs.map((log) => (
                        <AnimatedCard key={log._id} style={{ gap: 8, padding: 14 }}>
                          <View style={styles.row}>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.studentName}>
                                {log.studentId?.name || 'Student'}
                              </Text>
                              <Text style={styles.studentMeta}>
                                {log.studentId?.branch} • {formatRelativeDate(log.lastWatchedAt)}
                              </Text>
                            </View>
                            <PillBadge
                              label={`${Math.round(log.completionPercentage || 0)}%`}
                              color={
                                (log.completionPercentage || 0) >= 85
                                  ? Colors.completed
                                  : Colors.inProgress
                              }
                            />
                          </View>
                          <ProgressBar
                            progress={log.completionPercentage || 0}
                            color={
                              (log.completionPercentage || 0) >= 85
                                ? Colors.completed
                                : Colors.cyan
                            }
                            height={6}
                          />
                          <Text style={styles.footerText}>
                            Watch time: {formatDurationLabel(log.watchDuration || 0)}
                          </Text>
                        </AnimatedCard>
                      ))
                    )}
                  </>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 118, gap: 14 },
  heading: { color: Colors.text, fontSize: 22, fontWeight: '800' },
  sub: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
    maxWidth: 210,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primaryLight },
  chipText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  chipTextActive: { color: Colors.text, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 10 },
  statBox: { flex: 1, alignItems: 'center', gap: 4, padding: 12 },
  statVal: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  statLbl: { color: Colors.textMuted, fontSize: 11, fontWeight: '600' },
  segment: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 4,
    gap: 4,
  },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: Radius.sm, alignItems: 'center' },
  segBtnActive: { backgroundColor: 'rgba(8,189,189,0.18)' },
  segText: { color: Colors.textMuted, fontSize: 12, fontWeight: '700' },
  segTextActive: { color: Colors.cyan },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Colors.text, fontSize: 13, fontWeight: '800' },
  studentName: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  studentMeta: { color: Colors.textMuted, fontSize: 11, marginTop: 1 },
  metaFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerText: { color: Colors.textSecondary, fontSize: 11 },
  timeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});

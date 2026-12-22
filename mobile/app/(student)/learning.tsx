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
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Play,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { ProgressBar } from '@/components/ProgressBar';
import { LessonStatusBadge, PillBadge } from '@/components/StatusBadge';
import { EmptyState } from '@/components/EmptyState';
import { DashboardSkeleton } from '@/components/Shimmer';
import { analyticsApi, materialApi } from '@/services/api';
import { useAuth } from '@/store/AuthContext';
import { MaterialItem, MyProgressResponse } from '@/types';
import { Colors, Radius } from '@/theme/tokens';
import { formatFileSize, formatRelativeDate } from '@/utils/format';

type Segment = 'activity' | 'materials' | 'certificates';

export default function StudentLearningScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [segment, setSegment] = useState<Segment>('activity');
  const [progress, setProgress] = useState<MyProgressResponse | null>(null);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [prog, mats] = await Promise.all([
        analyticsApi.myProgress(),
        materialApi.list(),
      ]);
      setProgress(prog);
      setMaterials(mats);
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const completedCourses = (progress?.courseProgress || []).filter(
    (c) => c.totalClasses > 0 && c.completionPercentage >= 100
  );

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <Text style={styles.title}>Learning Hub</Text>
        <Text style={styles.sub}>
          Track lesson history, study PDFs & earned course certificates
        </Text>

        <View style={styles.segments}>
          {(
            [
              { id: 'activity', label: 'Watch History' },
              { id: 'materials', label: 'Study Materials' },
              { id: 'certificates', label: 'Certificates' },
            ] as { id: Segment; label: string }[]
          ).map((s) => {
            const active = segment === s.id;
            return (
              <Pressable
                key={s.id}
                onPress={() => setSegment(s.id)}
                style={[styles.segBtn, active && styles.segActive]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: active ? Colors.textDark : Colors.textSecondary },
                  ]}
                >
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={Colors.cyan}
          />
        }
      >
        {loading ? (
          <DashboardSkeleton />
        ) : segment === 'activity' ? (
          (progress?.recentActivity?.length ?? 0) === 0 ? (
            <EmptyState
              icon={<Clock size={26} color={Colors.cyan} />}
              title="No Watch Activity Yet"
              subtitle="Start watching any recorded class in My Courses to synchronize your progress across devices."
              actionLabel="Browse My Courses"
              onAction={() => router.push('/(student)/courses')}
            />
          ) : (
            progress!.recentActivity.map((item, idx) => (
              <AnimatedCard
                key={`${item.videoId}-${idx}`}
                delay={idx * 40}
                onPress={() => router.push(`/lesson/${item.videoId}`)}
                style={styles.activityCard}
              >
                <View style={styles.playBox}>
                  {item.status === 'completed' ? (
                    <CheckCircle2 size={20} color={Colors.completed} />
                  ) : (
                    <Play size={18} color={Colors.cyan} />
                  )}
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <LessonStatusBadge status={item.status} />
                    <Text style={styles.metaText}>
                      {formatRelativeDate(item.lastWatchedAt)}
                    </Text>
                  </View>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <ProgressBar
                    progress={item.completionPercentage}
                    height={6}
                    colors={
                      item.status === 'completed'
                        ? ['#22C55E', '#16A34A']
                        : ['#00E5D1', '#08BDBD']
                    }
                  />
                </View>
              </AnimatedCard>
            ))
          )
        ) : segment === 'materials' ? (
          materials.length === 0 ? (
            <EmptyState
              icon={<FileText size={26} color={Colors.cyan} />}
              title="No Study Materials Yet"
              subtitle="PDF notes, important questions, and practical guides uploaded by your instructor will appear here."
            />
          ) : (
            materials.map((mat, idx) => {
              const courseTitle =
                typeof mat.courseId === 'object' ? mat.courseId?.title : '';
              return (
                <AnimatedCard
                  key={mat._id}
                  delay={idx * 40}
                  onPress={() => router.push(`/material/${mat._id}`)}
                  style={styles.matCard}
                >
                  <View style={styles.docIcon}>
                    <FileText size={20} color={Colors.cyan} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <PillBadge label={mat.type} color={Colors.primaryLight} />
                    <Text style={styles.itemTitle}>{mat.title}</Text>
                    <Text style={styles.metaText}>
                      {courseTitle ? `${courseTitle} • ` : ''}
                      {formatFileSize(mat.sizeBytes) || formatRelativeDate(mat.createdAt)}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={Colors.textMuted} />
                </AnimatedCard>
              );
            })
          )
        ) : completedCourses.length === 0 ? (
          <EmptyState
            icon={<Award size={28} color={Colors.gold} />}
            title="No Certificates Unlocked Yet"
            subtitle="Complete 100% of all recorded classes in any enrolled course to unlock your verified Tech Meridian Academy completion certificate."
            actionLabel="Continue Learning"
            onAction={() => router.push('/(student)/courses')}
          />
        ) : (
          completedCourses.map((c, idx) => (
            <AnimatedCard
              key={c.courseId}
              delay={idx * 60}
              highlight="rgba(245,197,24,0.45)"
              style={styles.certCard}
            >
              <View style={styles.certTop}>
                <Award size={28} color={Colors.gold} />
                <PillBadge label="VERIFIED COMPLETION" color={Colors.gold} />
              </View>
              <Text style={styles.certAcademy}>TECH MERIDIAN ACADEMY</Text>
              <Text style={styles.certName}>{user?.name}</Text>
              <Text style={styles.certCourse}>
                has successfully completed all {c.totalClasses} classes in{' '}
                <Text style={{ color: Colors.text, fontWeight: '700' }}>{c.title}</Text>
              </Text>
              <View style={styles.certFooter}>
                <BookOpen size={13} color={Colors.cyan} />
                <Text style={styles.certId}>Scholar ID: {user?.tokenCode}</Text>
              </View>
            </AnimatedCard>
          ))
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 4,
  },
  title: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 13,
    marginBottom: 10,
  },
  segments: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: Radius.sm,
  },
  segActive: {
    backgroundColor: Colors.cyan,
  },
  segText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 112,
    gap: 12,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  playBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  metaText: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  matCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  docIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(8,189,189,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  certCard: {
    gap: 10,
    padding: 20,
    backgroundColor: '#13162F',
  },
  certTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  certAcademy: {
    color: Colors.cyan,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 4,
  },
  certName: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  certCourse: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  certFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  certId: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
});

import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { BookOpen, PlayCircle, Search, User } from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { ProgressBar } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { EmptyState } from '@/components/EmptyState';
import { PillBadge } from '@/components/StatusBadge';
import { DashboardSkeleton } from '@/components/Shimmer';
import { analyticsApi, courseApi } from '@/services/api';
import { useAuth } from '@/store/AuthContext';
import { useLiveSync } from '@/store/NotificationContext';
import { Course, MyProgressResponse } from '@/types';
import {
  BRANCH_ACCENTS,
  Colors,
  getCourseCover,
  Radius,
} from '@/theme/tokens';

export default function StudentCoursesScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [progress, setProgress] = useState<MyProgressResponse | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [cList, prog] = await Promise.all([
        courseApi.list(),
        analyticsApi.myProgress(),
      ]);
      setCourses(cList);
      setProgress(prog);
    } catch {
      // Keep current list on transient error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const initialLoaded = React.useRef(false);
  const syncCourses = useCallback(() => {
    const isInitial = !initialLoaded.current;
    initialLoaded.current = true;
    load(!isInitial);
  }, [load]);

  useLiveSync(['courses', 'videos'], syncCourses);

  const filtered = courses.filter(
    (c) =>
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      (c.description || '').toLowerCase().includes(query.toLowerCase())
  );

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <Text style={styles.title}>My Courses</Text>
        <Text style={styles.sub}>{user?.branch} Curriculum</Text>

        <View style={styles.searchBar}>
          <Search size={17} color={Colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search courses or topics..."
            placeholderTextColor={Colors.textSubtle}
            style={styles.searchInput}
          />
        </View>
      </View>

      {loading ? (
        <View style={{ paddingHorizontal: 18 }}>
          <DashboardSkeleton />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={Colors.cyan}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<BookOpen size={28} color={Colors.cyan} />}
              title={query ? 'No Matching Courses' : 'No Courses Available'}
              subtitle={
                query
                  ? 'Try adjusting your search keywords.'
                  : 'Courses uploaded by your branch instructor will appear here automatically.'
              }
            />
          }
          renderItem={({ item, index }) => {
            const cp = progress?.courseProgress?.find((p) => p.courseId === item._id);
            const pct = cp?.completionPercentage ?? 0;
            const accent = BRANCH_ACCENTS[item.branch] || Colors.cyan;
            const instructor =
              typeof item.teacherId === 'object' ? item.teacherId?.name : 'Instructor';

            return (
              <AnimatedCard
                delay={index * 55}
                onPress={() => router.push(`/course/${item._id}`)}
                style={styles.card}
              >
                <View style={styles.coverWrap}>
                  <Image
                    source={getCourseCover(item.branch, item.title)}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                  />
                  <LinearGradient
                    colors={['rgba(7,7,26,0.1)', 'rgba(17,21,46,0.95)']}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.coverTop}>
                    <PillBadge label={item.branch} color={accent} />
                    <View style={styles.classCountPill}>
                      <Text style={styles.classCountText}>
                        {cp?.totalClasses ?? 0} Classes
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.titleRow}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.courseTitle}>{item.title}</Text>
                      <View style={styles.instructorRow}>
                        <User size={13} color={Colors.cyan} />
                        <Text style={styles.instructorText}>Uploaded by {instructor}</Text>
                      </View>
                    </View>
                    <ProgressRing progress={pct} size={56} strokeWidth={6} />
                  </View>

                  {item.description ? (
                    <Text numberOfLines={2} style={styles.desc}>
                      {item.description}
                    </Text>
                  ) : null}

                  <View style={{ gap: 6, marginTop: 4 }}>
                    <View style={styles.progressHeader}>
                      <Text style={styles.progressMeta}>
                        {cp?.completedClasses ?? 0} of {cp?.totalClasses ?? 0} classes completed
                      </Text>
                      <Text style={styles.progressPct}>{pct}%</Text>
                    </View>
                    <ProgressBar progress={pct} height={7} />
                  </View>

                  {cp?.lastWatchedVideo ? (
                    <View style={styles.lastWatched}>
                      <PlayCircle size={14} color={Colors.cyan} />
                      <Text numberOfLines={1} style={styles.lastWatchedText}>
                        Last watched: {cp.lastWatchedVideo.title}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </AnimatedCard>
            );
          }}
        />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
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
    marginBottom: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 14,
  },
  list: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 112,
    gap: 16,
  },
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  coverWrap: {
    height: 150,
    padding: 14,
    justifyContent: 'space-between',
  },
  coverTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  classCountPill: {
    backgroundColor: 'rgba(7,7,26,0.75)',
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  classCountText: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  cardBody: {
    padding: 16,
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  courseTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  instructorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  instructorText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  desc: {
    color: Colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressMeta: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  progressPct: {
    color: Colors.cyan,
    fontSize: 12,
    fontWeight: '800',
  },
  lastWatched: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.bgElevated,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  lastWatchedText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
});

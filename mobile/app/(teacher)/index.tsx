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
import {
  Bell,
  BookOpen,
  ChevronRight,
  Plus,
  UploadCloud,
  Users,
  Video,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { PillBadge } from '@/components/StatusBadge';
import { DashboardSkeleton } from '@/components/Shimmer';
import { announcementApi, courseApi } from '@/services/api';
import { useAuth } from '@/store/AuthContext';
import { useLiveSync } from '@/store/NotificationContext';
import { AnnouncementItem, Course } from '@/types';
import { BrandAssets, Colors, Radius } from '@/theme/tokens';
import { formatRelativeDate, getGreeting, getInitials } from '@/utils/format';

export default function TeacherDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [cList, ann] = await Promise.all([
        courseApi.list(),
        announcementApi.list(),
      ]);
      setCourses(cList);
      setAnnouncements(ann.slice(0, 4));
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const initialLoaded = React.useRef(false);
  const syncTeacher = useCallback(() => {
    const isInitial = !initialLoaded.current;
    initialLoaded.current = true;
    load(!isInitial);
  }, [load]);

  useLiveSync(['courses', 'modules', 'videos', 'announcements'], syncTeacher);

  return (
    <ScreenWrapper accentOrb={Colors.teal}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={Colors.teal} />
        }
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Image source={BrandAssets.logoWhite} style={styles.logo} contentFit="contain" />
            <Text style={styles.greeting}>
              {getGreeting()}, {user?.name?.split(' ')[0] || 'Instructor'}
            </Text>
            <PillBadge label={`Faculty • ${user?.branch}`} color={Colors.teal} />
          </View>
          <Pressable
            onPress={() => router.push('/(teacher)/profile')}
            style={styles.avatar}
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

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* Quick Stat Cards */}
            <View style={styles.statsGrid}>
              <AnimatedCard style={styles.statCard}>
                <BookOpen size={20} color={Colors.cyan} />
                <Text style={styles.statVal}>{courses.length}</Text>
                <Text style={styles.statLbl}>Assigned Courses</Text>
              </AnimatedCard>
              <AnimatedCard style={styles.statCard}>
                <Bell size={20} color={Colors.primaryLight} />
                <Text style={styles.statVal}>{announcements.length}</Text>
                <Text style={styles.statLbl}>Announcements</Text>
              </AnimatedCard>
            </View>

            {/* Quick Studio Actions */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Teaching Studio</Text>
              <View style={styles.actionRow}>
                <AnimatedCard
                  onPress={() => router.push('/(teacher)/courses')}
                  style={styles.actionCard}
                >
                  <View style={[styles.actionIcon, { backgroundColor: 'rgba(8,189,189,0.16)' }]}>
                    <Plus size={19} color={Colors.cyan} />
                  </View>
                  <Text style={styles.actionText}>Manage Courses</Text>
                </AnimatedCard>
                <AnimatedCard
                  onPress={() => router.push('/(teacher)/uploads')}
                  style={styles.actionCard}
                >
                  <View style={[styles.actionIcon, { backgroundColor: 'rgba(124,58,237,0.18)' }]}>
                    <UploadCloud size={19} color={Colors.primaryLight} />
                  </View>
                  <Text style={styles.actionText}>Upload Video / PDF</Text>
                </AnimatedCard>
                <AnimatedCard
                  onPress={() => router.push('/(teacher)/students')}
                  style={styles.actionCard}
                >
                  <View style={[styles.actionIcon, { backgroundColor: Colors.completedBg }]}>
                    <Users size={19} color={Colors.completed} />
                  </View>
                  <Text style={styles.actionText}>Student Analytics</Text>
                </AnimatedCard>
              </View>
            </View>

            {/* Assigned Courses */}
            <View style={styles.section}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>My Assigned Courses</Text>
                <Pressable onPress={() => router.push('/(teacher)/courses')}>
                  <Text style={styles.seeAll}>Manage All</Text>
                </Pressable>
              </View>
              {courses.length === 0 ? (
                <AnimatedCard style={{ gap: 6 }}>
                  <Text style={styles.emptyTitle}>No Courses Created Yet</Text>
                  <Text style={styles.emptySub}>
                    Open the Courses tab to create your first course and start uploading recorded classes.
                  </Text>
                </AnimatedCard>
              ) : (
                courses.slice(0, 4).map((c, idx) => (
                  <AnimatedCard
                    key={c._id}
                    delay={idx * 45}
                    onPress={() => router.push(`/course/${c._id}`)}
                    style={styles.courseRow}
                  >
                    <View style={styles.courseIcon}>
                      <Video size={18} color={Colors.cyan} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text numberOfLines={1} style={styles.itemTitle}>
                        {c.title}
                      </Text>
                      <Text style={styles.itemSub}>{c.branch}</Text>
                    </View>
                    <ChevronRight size={18} color={Colors.textMuted} />
                  </AnimatedCard>
                ))
              )}
            </View>

            {/* Recent Announcements */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recent Announcements</Text>
              {announcements.length === 0 ? (
                <AnimatedCard>
                  <Text style={styles.emptySub}>
                    No announcements posted yet. Use the Uploads tab to broadcast to students.
                  </Text>
                </AnimatedCard>
              ) : (
                announcements.map((a) => (
                  <AnimatedCard key={a._id} style={{ gap: 5 }}>
                    <View style={styles.rowBetween}>
                      <PillBadge label={a.priority} color={Colors.cyan} />
                      <Text style={styles.itemSub}>{formatRelativeDate(a.createdAt)}</Text>
                    </View>
                    <Text style={styles.itemTitle}>{a.title}</Text>
                    <Text style={styles.annBody}>{a.body}</Text>
                  </AnimatedCard>
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 112, gap: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  logo: { width: 132, height: 32, marginLeft: -4 },
  greeting: { color: Colors.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.royalBlue,
    borderWidth: 1.5,
    borderColor: Colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Colors.text, fontSize: 15, fontWeight: '800' },
  statsGrid: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, gap: 6, padding: 16 },
  statVal: { color: Colors.text, fontSize: 26, fontWeight: '800' },
  statLbl: { color: Colors.textMuted, fontSize: 12, fontWeight: '600' },
  section: { gap: 10 },
  sectionTitle: { color: Colors.text, fontSize: 17, fontWeight: '800' },
  seeAll: { color: Colors.cyan, fontSize: 12, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionCard: { flex: 1, alignItems: 'center', padding: 12, gap: 8 },
  actionIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: Colors.text, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  courseRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  courseIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(8,189,189,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  itemSub: { color: Colors.textMuted, fontSize: 11 },
  emptyTitle: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  emptySub: { color: Colors.textMuted, fontSize: 12, lineHeight: 18 },
  annBody: { color: Colors.textSecondary, fontSize: 12, lineHeight: 18 },
});

import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  BookOpen,
  ChevronRight,
  Layers,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { AnimatedButton } from '@/components/AnimatedButton';
import { FormField } from '@/components/FormField';
import { PillBadge } from '@/components/StatusBadge';
import { EmptyState } from '@/components/EmptyState';
import { DashboardSkeleton } from '@/components/Shimmer';
import { courseApi, moduleApi } from '@/services/api';
import { useAuth } from '@/store/AuthContext';
import { useLiveSync } from '@/store/NotificationContext';
import { Course } from '@/types';
import { BRANCHES, Colors, Radius } from '@/theme/tokens';

export default function TeacherCoursesScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showCreateCourse, setShowCreateCourse] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationLabel, setDurationLabel] = useState('');
  const [branch, setBranch] = useState<string>(user?.branch || BRANCHES[0]);
  const [saving, setSaving] = useState(false);

  const [modCourse, setModCourse] = useState<Course | null>(null);
  const [modTitle, setModTitle] = useState('');
  const [modDesc, setModDesc] = useState('');
  const [modSaving, setModSaving] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const list = await courseApi.list();
      setCourses(list);
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const initialLoaded = React.useRef(false);
  const syncTeacherCourses = useCallback(() => {
    const isInitial = !initialLoaded.current;
    initialLoaded.current = true;
    load(!isInitial);
  }, [load]);

  useLiveSync(['courses', 'modules', 'videos'], syncTeacherCourses);

  const handleCreateCourse = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Title', 'Please enter a course title.');
      return;
    }
    setSaving(true);
    try {
      await courseApi.create({
        title: title.trim(),
        description: description.trim(),
        branch: branch || user?.branch || BRANCHES[0],
        durationLabel: durationLabel.trim() || undefined,
      });
      setTitle('');
      setDescription('');
      setDurationLabel('');
      setShowCreateCourse(false);
      load(true);
    } catch (err: any) {
      Alert.alert('Create Course Failed', err?.message || 'Could not create course.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = (course: Course) => {
    Alert.alert(
      'Delete Course',
      `Delete "${course.title}" and all its associated lessons?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await courseApi.remove(course._id);
              load(true);
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Could not delete course.');
            }
          },
        },
      ]
    );
  };

  const handleAddModule = async () => {
    if (!modCourse || !modTitle.trim()) return;
    setModSaving(true);
    try {
      await moduleApi.create({
        courseId: modCourse._id,
        title: modTitle.trim(),
        description: modDesc.trim(),
      });
      setModTitle('');
      setModDesc('');
      setModCourse(null);
      Alert.alert('Module Created', 'Students will now see this module inside the course.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not create module.');
    } finally {
      setModSaving(false);
    }
  };

  return (
    <ScreenWrapper accentOrb={Colors.teal}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Course Management</Text>
          <Text style={styles.sub}>{user?.branch} Courses & Modules</Text>
        </View>
        <AnimatedButton
          title="New"
          size="sm"
          variant="cyan"
          icon={<Plus size={15} color={Colors.textDark} />}
          onPress={() => setShowCreateCourse(true)}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={Colors.teal} />
        }
      >
        {loading ? (
          <DashboardSkeleton />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen size={28} color={Colors.cyan} />}
            title="No Courses Yet"
            subtitle="Create your first course to organize modules, recorded classes, PDFs, and quizzes."
            actionLabel="Create Course"
            onAction={() => setShowCreateCourse(true)}
          />
        ) : (
          courses.map((course, idx) => (
            <AnimatedCard key={course._id} delay={idx * 45} style={{ gap: 12 }}>
              <View style={styles.rowBetween}>
                <PillBadge label={course.branch} color={Colors.teal} />
                <Pressable onPress={() => handleDeleteCourse(course)} hitSlop={8}>
                  <Trash2 size={17} color={Colors.danger} />
                </Pressable>
              </View>
              <Text style={styles.courseTitle}>{course.title}</Text>
              {course.description ? (
                <Text numberOfLines={2} style={styles.desc}>
                  {course.description}
                </Text>
              ) : null}

              <View style={styles.cardActions}>
                <Pressable
                  onPress={() => setModCourse(course)}
                  style={styles.modBtn}
                >
                  <Layers size={14} color={Colors.primaryLight} />
                  <Text style={styles.modBtnText}>Module</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/(teacher)/uploads',
                      params: { courseId: course._id },
                    })
                  }
                  style={styles.uploadBtn}
                >
                  <Upload size={14} color={Colors.completed} />
                  <Text style={styles.uploadBtnText}>Upload</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push(`/course/${course._id}`)}
                  style={styles.openBtn}
                >
                  <Text style={styles.openBtnText}>Open</Text>
                  <ChevronRight size={15} color={Colors.cyan} />
                </Pressable>
              </View>
            </AnimatedCard>
          ))
        )}
      </ScrollView>

      {/* Create Course Modal */}
      <Modal
        visible={showCreateCourse}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreateCourse(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Create New Course</Text>
              <Pressable onPress={() => setShowCreateCourse(false)} hitSlop={10}>
                <X size={20} color={Colors.textMuted} />
              </Pressable>
            </View>
            <FormField
              label="Course Title"
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Clinical Vital Signs Mastery"
            />
            <FormField
              label="Description"
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder="What students will learn..."
            />
            <FormField
              label="Duration Label (Optional)"
              value={durationLabel}
              onChangeText={setDurationLabel}
              placeholder="e.g., 6 Weeks"
            />
            <View style={{ gap: 6 }}>
              <Text style={styles.branchLabel}>Program Branch</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {[...BRANCHES, 'All'].map((b) => {
                  const active = branch === b;
                  return (
                    <Pressable
                      key={b}
                      onPress={() => setBranch(b)}
                      style={[
                        styles.branchChip,
                        active && { borderColor: Colors.cyan, backgroundColor: 'rgba(8,189,189,0.16)' },
                      ]}
                    >
                      <Text style={[styles.branchChipText, active && { color: Colors.cyan, fontWeight: '700' }]}>
                        {b}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
            <AnimatedButton
              title={saving ? 'Creating...' : 'Create Course'}
              variant="cyan"
              loading={saving}
              onPress={handleCreateCourse}
            />
          </View>
        </View>
      </Modal>

      {/* Add Module Modal */}
      <Modal
        visible={Boolean(modCourse)}
        transparent
        animationType="slide"
        onRequestClose={() => setModCourse(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Add Module</Text>
              <Pressable onPress={() => setModCourse(null)} hitSlop={10}>
                <X size={20} color={Colors.textMuted} />
              </Pressable>
            </View>
            <Text style={styles.desc}>Course: {modCourse?.title}</Text>
            <FormField
              label="Module Title"
              value={modTitle}
              onChangeText={setModTitle}
              placeholder="e.g., Module 01: Foundations"
            />
            <FormField
              label="Description (Optional)"
              value={modDesc}
              onChangeText={setModDesc}
              placeholder="Key learning objectives..."
            />
            <AnimatedButton
              title={modSaving ? 'Saving...' : 'Save Module'}
              variant="primary"
              loading={modSaving}
              onPress={handleAddModule}
            />
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
  },
  title: { color: Colors.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  sub: { color: Colors.textMuted, fontSize: 13 },
  scroll: { paddingHorizontal: 18, paddingTop: 6, paddingBottom: 112, gap: 14 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  courseTitle: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  desc: { color: Colors.textMuted, fontSize: 12, lineHeight: 18 },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  modBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(124,58,237,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.35)',
  },
  modBtnText: { color: Colors.primaryLight, fontSize: 12, fontWeight: '700' },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(16,185,129,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
  },
  uploadBtnText: { color: Colors.completed, fontSize: 12, fontWeight: '700' },
  openBtn: {
    flex: 0.9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(8,189,189,0.12)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  openBtnText: { color: Colors.cyan, fontSize: 12, fontWeight: '700' },
  branchLabel: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  branchChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bg,
  },
  branchChipText: { color: Colors.textSecondary, fontSize: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(4,6,18,0.8)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    padding: 20,
    gap: 14,
  },
  modalTitle: { color: Colors.text, fontSize: 18, fontWeight: '800' },
});
